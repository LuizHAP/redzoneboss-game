import * as schema from '@endzone/database/schema/schema';
import { games, seasons, stadiums, teamStats, teams } from '@endzone/database/schema/schema';
import { count, getTableName, is, sql } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import type { Database } from '@/db/connection';
import { initTestDatabase } from '@/tests/testDatabase';

const schemaTables = Object.values(schema)
  .filter((value) => is(value, PgTable))
  .map((table) => getTableName(table))
  .sort();

async function rowCount(db: Database, table: PgTable): Promise<number> {
  return (await db.select({ rows: count() }).from(table))[0]!.rows;
}

describe('the test database', () => {
  it('starts empty for every caller, whatever the previous one wrote', async () => {
    const first = await initTestDatabase({ seed: false });
    await first.insert(stadiums).values({
      id: 'only-in-the-first',
      name: 'Test Stadium',
      city: 'Test City',
      state: 'TS',
      capacity: 1,
      surfaceType: 'grass',
      roofType: 'open',
    });

    const second = await initTestDatabase({ seed: false });

    expect(await second.select().from(stadiums)).toEqual([]);
  });

  it("has every table of the schema and the real project's newsletter, from the migrations alone", async () => {
    const db = await initTestDatabase({ seed: false });

    const result = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`
    );
    const rows = (result as unknown as { rows: { table_name: string }[] }).rows;

    expect(rows.map((row) => row.table_name)).toEqual(
      [...schemaTables, 'newsletter_signups', 'newsletter_signups_analytics'].sort()
    );
  });

  it('holds no season, game or standings row for a suite that brings its own data', async () => {
    const db = await initTestDatabase({ seed: false });

    expect(await rowCount(db, seasons)).toBe(0);
    expect(await rowCount(db, games)).toBe(0);
    expect(await rowCount(db, teamStats)).toBe(0);
  });

  it('keeps the teams but no season for a suite that asks only for the reference data', async () => {
    const db = await initTestDatabase({ seed: false, referenceData: true });

    expect(await rowCount(db, teams)).toBe(32);
    expect(await rowCount(db, seasons)).toBe(0);
    expect(await rowCount(db, games)).toBe(0);
    expect(await rowCount(db, teamStats)).toBe(0);
  });
});
