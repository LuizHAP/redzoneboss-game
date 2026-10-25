import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { updateUserSchema } from '@endzone/shared/schemas';
import { and, eq, ne } from 'drizzle-orm';

import { ActionRefusal } from '../actionRefusal';

// The users table caps a username at 20 characters (constraint username_length).
export const usernameField = updateUserSchema.shape.username
  .unwrap()
  .max(20, 'Username must be 20 characters or less');

export async function refuseTakenUsername(
  db: Database,
  username: string,
  userId: string
): Promise<void> {
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.username, username), ne(users.id, userId)))
    .limit(1);
  if (taken !== undefined) {
    throw new ActionRefusal('invalid_input', `Username '${username}' is already taken`);
  }
}
