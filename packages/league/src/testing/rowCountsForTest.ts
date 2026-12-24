import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

type Rows<Row> = { rows: Row[] };

// How many rows each public table holds, to prove a change wrote none.
export async function rowCountsForTest(db: Database): Promise<Record<string, number>> {
  const tables = (await db.execute(
    sql`select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`
  )) as unknown as Rows<{ table_name: string }>;
  const counts: Record<string, number> = {};
  for (const { table_name } of tables.rows) {
    const result = (await db.execute(
      sql.raw(`select count(*) as n from "public"."${table_name}"`)
    )) as unknown as Rows<{ n: string }>;
    counts[table_name] = Number(result.rows[0]!.n);
  }
  return counts;
}
