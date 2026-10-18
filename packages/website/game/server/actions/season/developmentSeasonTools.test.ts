import { games } from '@endzone/database/schema/games';
import { gameSettings } from '@endzone/database/schema/gameSettings';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createSeason } from './createSeason';
import { resetSeason } from './resetSeason';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

async function leagueWithoutSeason(): Promise<Database> {
  const db = await openServerTestDatabase({ seed: false, referenceData: true });
  await teamPlayerForTest(db);
  return db;
}

describe("the Central's development tools", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('start a season with its whole schedule, pinned as the current one, in development', async () => {
    const db = await leagueWithoutSeason();

    const result = await createSeason();

    const [season] = await db.select().from(seasons);
    expect(result).toEqual({ ok: true, data: { seasonId: season!.id } });
    expect(season).toMatchObject({ status: 'regular', currentWeek: 1 });
    expect((await db.select().from(gameSettings))[0]!.currentSeasonId).toBe(season!.id);
    expect((await db.select().from(games)).length).toBeGreaterThan(250);
  });

  it('reset the season to a fresh schedule in development', async () => {
    const db = await leagueWithoutSeason();
    await createSeason();
    const [played] = await db.select().from(games).limit(1);
    await db
      .update(games)
      .set({ status: 'completed', homeScore: 21 })
      .where(eq(games.id, played!.id));

    const result = await resetSeason();

    expect(result).toMatchObject({ ok: true });
    expect(await db.select().from(games).where(eq(games.status, 'completed'))).toEqual([]);
  });

  it('are refused in production, and change nothing', async () => {
    const db = await leagueWithoutSeason();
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
    expect(await db.select().from(seasons)).toEqual([]);
  });
});
