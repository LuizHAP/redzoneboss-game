import { games } from '@endzone/database/schema/games';
import type { Database } from '@endzone/database/types';
import { and, eq, gte } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { generatePlayoffs } from './generatePlayoffs';

import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { makeAdminForTest } from '@game/server/testing/adminForTest';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

async function leagueInSeason(): Promise<{ db: Database; seasonId: string }> {
  const db = await openServerTestDatabase();
  const player = await teamPlayerForTest(db);
  await makeAdminForTest(db, player.userId);
  return { db, seasonId: player.career.seasonId };
}

describe("the schedule's Generate playoffs", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('schedules the wild card round the bracket then shows, in development', async () => {
    const { seasonId } = await leagueInSeason();
    expect(await getPlayoffBracket(seasonId)).toEqual({
      wildCard: [],
      divisional: [],
      conference: [],
      superBowl: [],
      seeds: {},
      byes: [],
    });

    const result = await generatePlayoffs({ seasonId });

    expect(result).toEqual({ ok: true, data: { playoffGamesGenerated: 6 } });
    const { wildCard, seeds, byes } = await getPlayoffBracket(seasonId);
    expect(wildCard).toHaveLength(6);
    expect(Object.keys(seeds)).toHaveLength(14);
    expect(byes.map((team) => team.conference).sort()).toEqual(['AFC', 'NFC']);
    expect(wildCard.every((game) => game.week === 18 && game.homeTeam.id === game.homeTeamId)).toBe(
      true
    );
  });

  it("is refused for another player's career, and schedules nothing there", async () => {
    const { db } = await leagueInSeason();
    const other = await careerForTest(db, 'team-cin');

    expect(await generatePlayoffs({ seasonId: other.seasonId })).toMatchObject({
      ok: false,
      error: 'not_allowed',
    });
    expect(
      await db
        .select()
        .from(games)
        .where(and(eq(games.seasonId, other.seasonId), gte(games.week, 18)))
    ).toEqual([]);
  });

  it('is refused for a player who is not an admin, and schedules nothing', async () => {
    const db = await openServerTestDatabase();
    const player = await teamPlayerForTest(db);

    expect(await generatePlayoffs({ seasonId: player.career.seasonId })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Generating the playoffs is a development tool',
    });
    expect(await db.select().from(games).where(gte(games.week, 18))).toEqual([]);
  });

  it('is refused in production, and schedules nothing', async () => {
    const { db, seasonId } = await leagueInSeason();
    vi.stubEnv('NODE_ENV', 'production');

    expect(await generatePlayoffs({ seasonId })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Generating the playoffs is a development tool',
    });
    expect(await db.select().from(games).where(gte(games.week, 18))).toEqual([]);
  });
});
