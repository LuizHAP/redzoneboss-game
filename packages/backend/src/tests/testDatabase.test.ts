import { getTableName, is, sql } from 'drizzle-orm';
import { PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';

import { initTestDatabase } from './testDatabase';

import * as schema from '@/db/schema/schema';
import { stadiums } from '@/db/schema/schema';

const schemaTables = Object.values(schema)
  .filter((value) => is(value, PgTable))
  .map((table) => getTableName(table))
  .sort();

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
});
