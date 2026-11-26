import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { rowsForTest } from './rowsForTest';

export async function countRowsForTest(db: Database): Promise<Record<string, number>> {
  const tables = await rowsForTest<{ table_name: string }>(
    db,
    sql`select table_name from information_schema.tables
        where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`
  );
  const counts: Record<string, number> = {};
  for (const { table_name: name } of tables) {
    const [result] = await rowsForTest<{ total: number }>(
      db,
      sql`select count(*)::int as total from ${sql.identifier(name)}`
    );
    counts[name] = result!.total;
  }
  return counts;
}
