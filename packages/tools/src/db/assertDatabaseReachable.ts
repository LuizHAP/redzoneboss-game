import { sql } from 'drizzle-orm';

import type { Database } from './connection';

// postgres-js connects lazily, so without a query here a stopped local Supabase would only show up
// on the first request.
export async function assertDatabaseReachable(db: Database, url: string): Promise<void> {
  try {
    await db.execute(sql`select 1`);
  } catch (error) {
    throw new Error(
      `Cannot reach the database at ${new URL(url).host}. Start it with yarn db:start.`,
      { cause: error }
    );
  }
}
