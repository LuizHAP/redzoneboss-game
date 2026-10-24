import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { signUpForTest } from '@game/server/testing/signUpForTest';

// An account, signed up as signUpForTest does, that is also on the admin list.
export async function adminForTest(db: Database, authUserId: string): Promise<void> {
  await signUpForTest(db, authUserId);
  await db.execute(sql`insert into public.admins (user_id) values (${authUserId})`);
}
