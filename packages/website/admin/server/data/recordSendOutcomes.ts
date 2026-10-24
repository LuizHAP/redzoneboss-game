import 'server-only';

import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { and, eq, sql } from 'drizzle-orm';

import type { SendOutcome } from '@admin/server/email/types';

/** Writes what the email service answered on each welcome email still marked as sending. */
export async function recordSendOutcomes(db: Database, outcomes: SendOutcome[]): Promise<void> {
  for (const { id, providerId, error } of outcomes) {
    await db
      .update(welcomeEmails)
      .set({
        providerId,
        status: error === null ? 'sent' : 'failed',
        error,
        statusAt: sql`now()`,
      })
      .where(and(eq(welcomeEmails.id, id), eq(welcomeEmails.status, 'sending')));
  }
}
