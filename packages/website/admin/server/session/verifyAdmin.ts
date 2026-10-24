import 'server-only';

import { admins } from '@endzone/database/schema/admins';
import { users } from '@endzone/database/schema/users';
import { eq } from 'drizzle-orm';
import { cache } from 'react';

import type { VerifiedAdmin } from './types';

import { getDatabase } from '@game/server/db/database';
import { readSessionUserId } from '@game/server/session/readSessionUserId';

export const verifyAdmin = cache(async (): Promise<VerifiedAdmin | null> => {
  const userId = await readSessionUserId();
  if (userId === null) {
    return null;
  }
  const [row] = await getDatabase()
    .select({ userId: admins.userId, email: users.email, name: users.displayName })
    .from(admins)
    .innerJoin(users, eq(users.id, admins.userId))
    .where(eq(admins.userId, userId))
    .limit(1);
  return row ?? null;
});
