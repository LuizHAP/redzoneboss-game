import 'server-only';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import type { Database } from '@endzone/database/types';
import { count, isNull } from 'drizzle-orm';

export async function countActiveInvites(db: Database): Promise<number> {
  const [row] = await db
    .select({ invites: count() })
    .from(gameInvites)
    .where(isNull(gameInvites.revokedAt));
  return row?.invites ?? 0;
}
