import 'server-only';

import type { Database } from '@endzone/database/types';
import type { SQL } from 'drizzle-orm';

// PGlite answers db.execute with { rows }, postgres.js with the rows themselves.
export async function queryRows<Row>(db: Database, query: SQL): Promise<Row[]> {
  const result = await db.execute(query);
  return (result as unknown as { rows?: Row[] }).rows ?? (result as unknown as Row[]);
}

export function iso(value: Date | string): string {
  return new Date(value).toISOString();
}
