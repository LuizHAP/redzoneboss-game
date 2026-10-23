import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

// signUpForTest's accounts sign up with this email.
export async function inviteForTest(db: Database, authUserId: string): Promise<void> {
  await db.execute(
    sql`insert into public.game_invites (email) values (${`${authUserId}@example.test`})`
  );
}
