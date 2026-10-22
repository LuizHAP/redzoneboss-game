import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSeason } from './createSeason';
import { resetSeason } from './resetSeason';

import type { TeamPlayer } from '@game/server/session/types';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const BASE_SEASON = 'season-2026';

describe("the Central's development tools", () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const gamesOf = (seasonId: string) => db.select().from(games).where(eq(games.seasonId, seasonId));

  it("answer the career's own season, which it began with, and start no other", async () => {
    const seasonsBefore = await db.select().from(seasons);

    expect(await createSeason()).toEqual({ ok: true, data: { seasonId: player.career.seasonId } });
    expect(await db.select().from(seasons)).toEqual(seasonsBefore);
  });

  it("reset only the career's season, onto the league's schedule, in development", async () => {
    const other = await careerForTest(db, player.teamId);
    for (const seasonId of [player.career.seasonId, other.seasonId]) {
      await db
        .update(games)
        .set({ status: 'completed', homeScore: 21 })
        .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)));
    }
    const otherGames = await gamesOf(other.seasonId);

    const result = await resetSeason();

    expect(result).toMatchObject({
      ok: true,
      data: { seasonId: player.career.seasonId, gamesGenerated: 256 },
    });
    const own = await gamesOf(player.career.seasonId);
    expect(own).toHaveLength((await gamesOf(BASE_SEASON)).length);
    expect(own.filter((game) => game.status === 'completed')).toEqual([]);
    expect(await gamesOf(other.seasonId)).toEqual(otherGames);
  });

  it('are refused in production, and change nothing', async () => {
    const before = await gamesOf(player.career.seasonId);
    vi.stubEnv('NODE_ENV', 'production');

    expect(await createSeason()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Starting a season is a development tool',
    });
    expect(await resetSeason()).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Resetting the season is a development tool',
    });
    expect(await gamesOf(player.career.seasonId)).toEqual(before);
  });
});
