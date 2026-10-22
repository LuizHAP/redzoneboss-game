import type { Database } from '@endzone/database/types';
import { startCareer } from '@endzone/league/services/career/startCareer';
import { sql } from 'drizzle-orm';

// Supabase's sign-up inserts into auth.users, and the on_auth_user_created trigger creates the
// player's users row, as it does for a real account. A team starts the player's career with it.
export async function signUpForTest(
  db: Database,
  authUserId: string,
  teamId: string | null = null
): Promise<void> {
  await db.execute(
    sql`insert into auth.users (id, email) values (${authUserId}, ${`${authUserId}@example.test`})`
  );
  if (teamId !== null) {
    await startCareer(db, authUserId, teamId);
  }
}
