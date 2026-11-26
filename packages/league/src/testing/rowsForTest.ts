import type { Database } from '@endzone/database/types';
import type { SQL } from 'drizzle-orm';

// The test database (PGlite) answers a raw query with its rows under `rows`.
export async function rowsForTest<Row>(db: Database, query: SQL): Promise<Row[]> {
  const result = (await db.execute(query)) as unknown as { rows: Row[] };
  return result.rows;
}
