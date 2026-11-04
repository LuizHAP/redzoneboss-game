import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { initTestDatabase } from '@/tests/testDatabase';

// With RLS on and no policies, the Supabase data API (anon or user key) sees no rows and can
// write none. Only the game server, connected as the postgres role, reaches the tables.
describe('row level security', () => {
  it('is on for every game table', async () => {
    const db = await initTestDatabase({ seed: false });

    const result = await db.execute(sql`
      select c.relname as table_name, c.relrowsecurity as rls
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
      order by c.relname
    `);
    const tables = (result as unknown as { rows: { table_name: string; rls: boolean }[] }).rows;

    expect(tables.length).toBeGreaterThan(0);
    expect(tables.filter((table) => !table.rls).map((table) => table.table_name)).toEqual([]);
  });
});
