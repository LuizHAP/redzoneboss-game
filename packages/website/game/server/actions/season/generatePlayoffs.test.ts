import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { gte } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { generatePlayoffs } from './generatePlayoffs';

import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

async function leagueInSeason(): Promise<{ db: Database; seasonId: string }> {
  const db = await openServerTestDatabase();
  await teamPlayerForTest(db);
  const [season] = await db.select().from(seasons);
  return { db, seasonId: season!.id };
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
    });

    const result = await generatePlayoffs({ seasonId });

    expect(result).toEqual({ ok: true, data: { playoffGamesGenerated: 6 } });
    const { wildCard } = await getPlayoffBracket(seasonId);
    expect(wildCard).toHaveLength(6);
    expect(wildCard.every((game) => game.week === 18 && game.homeTeam.id === game.homeTeamId)).toBe(
      true
    );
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
