import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

// Every group write takes the account's row first, so the limits are counted after the lock.
export async function lockGroupAccount(tx: Database, userId: string): Promise<void> {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
}
