import 'server-only';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { and, inArray, isNotNull } from 'drizzle-orm';

import type { StoredInvites } from './types';

/**
 * Stores the new emails and restores the revoked ones, each with a welcome email to send. An email
 * another admin stored first is not returned, so only one confirmation emails it.
 */
export async function storeInvites(
  db: Database,
  adminId: string,
  emails: { fresh: string[]; revoked: string[] }
): Promise<StoredInvites> {
  return db.transaction(async (tx) => {
    const invited =
      emails.fresh.length === 0
        ? []
        : await tx
            .insert(gameInvites)
            .values(emails.fresh.map((email) => ({ email, invitedBy: adminId })))
            .onConflictDoNothing()
            .returning({ email: gameInvites.email });
    const restored =
      emails.revoked.length === 0
        ? []
        : await tx
            .update(gameInvites)
            .set({ revokedAt: null, invitedBy: adminId })
            .where(
              and(inArray(gameInvites.email, emails.revoked), isNotNull(gameInvites.revokedAt))
            )
            .returning({ email: gameInvites.email });
    const toSend = [...invited, ...restored].map(({ email }) => email);
    const sends =
      toSend.length === 0
        ? []
        : await tx
            .insert(welcomeEmails)
            .values(toSend.map((email) => ({ inviteEmail: email, sentBy: adminId })))
            .returning({ id: welcomeEmails.id, email: welcomeEmails.inviteEmail });
    return {
      invited: invited.map(({ email }) => email),
      restored: restored.map(({ email }) => email),
      sends,
    };
  });
}
