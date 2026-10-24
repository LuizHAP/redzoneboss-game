'use server';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import { and, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { recordSendOutcomes } from '@admin/server/data/recordSendOutcomes';
import { sendWelcomeEmails } from '@admin/server/email/sendWelcomeEmails';
import { getDatabase } from '@game/server/db/database';

const resendWelcomeInput = z.object({ email: z.string().trim().toLowerCase() });

const run = adminAction(resendWelcomeInput, async (admin, { email }) => {
  const db = getDatabase();
  const [active] = await db
    .select({ email: gameInvites.email })
    .from(gameInvites)
    .where(and(eq(gameInvites.email, email), isNull(gameInvites.revokedAt)));
  if (active === undefined) {
    throw new AdminRefusal('not_allowed', 'Este convite não está ativo.');
  }
  const sends = await db
    .insert(welcomeEmails)
    .values({ inviteEmail: email, sentBy: admin.userId })
    .returning({ id: welcomeEmails.id, email: welcomeEmails.inviteEmail });
  const outcomes = await sendWelcomeEmails(sends);
  await recordSendOutcomes(db, outcomes);
  return { status: outcomes[0]?.error === null ? ('sent' as const) : ('failed' as const) };
});

export async function resendWelcome(
  input: z.input<typeof resendWelcomeInput>
): Promise<AdminActionResult<{ status: 'sent' | 'failed' }>> {
  return run(input);
}
