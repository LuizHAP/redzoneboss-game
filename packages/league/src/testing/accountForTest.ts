import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

// Supabase's sign-up inserts into auth.users and a trigger creates the users row.
export async function accountForTest(db: Database, userId: string): Promise<string> {
  await db.execute(
    sql`insert into auth.users (id, email) values (${userId}, ${`${userId}@example.test`})`
  );
  return userId;
}
