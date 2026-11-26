import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

export async function makeAdminForTest(db: Database, userId: string): Promise<void> {
  await db.execute(sql`insert into public.admins (user_id) values (${userId})`);
}
