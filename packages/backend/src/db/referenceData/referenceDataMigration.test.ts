import { count } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import { games, players, plays, seasons, stadiums, teams, teamStats } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

describe('the migrations alone', () => {
  it('bring the reference data and none of the local test data', async () => {
    const db = await initTestDatabase({ seed: false, referenceData: true });
    const rows = async (table: PgTable) =>
      (await db.select({ rows: count() }).from(table))[0]!.rows;

    expect(await rows(stadiums)).toBe(32);
    expect(await rows(teams)).toBe(32);
    expect(await rows(players)).toBe(1792);

    expect(await rows(seasons)).toBe(0);
    expect(await rows(games)).toBe(0);
    expect(await rows(plays)).toBe(0);
    expect(await rows(teamStats)).toBe(0);
  });
});
