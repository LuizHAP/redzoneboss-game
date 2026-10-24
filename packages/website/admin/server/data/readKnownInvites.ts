import 'server-only';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import type { Database } from '@endzone/database/types';

import type { KnownInvites } from '@admin/lib/types';

export async function readKnownInvites(db: Database): Promise<KnownInvites> {
  const rows = await db
    .select({ email: gameInvites.email, revokedAt: gameInvites.revokedAt })
    .from(gameInvites);
  return new Map(
    rows.map(({ email, revokedAt }) => [email, revokedAt === null ? 'active' : 'revoked'])
  );
}
