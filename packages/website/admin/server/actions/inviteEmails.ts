'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult, InviteOutcome } from './types';

import { MAX_BATCH, reviewPastedEmails } from '@admin/lib/reviewPastedEmails';
import type { PastedEmailKind, PastedReview } from '@admin/lib/types';
import { readKnownInvites } from '@admin/server/data/readKnownInvites';
import { recordSendOutcomes } from '@admin/server/data/recordSendOutcomes';
import { storeInvites } from '@admin/server/data/storeInvites';
import { sendWelcomeEmails } from '@admin/server/email/sendWelcomeEmails';
import { getDatabase } from '@game/server/db/database';

const inviteEmailsInput = z.object({ text: z.string().max(20_000) });

function emailsOf(review: PastedReview, kind: PastedEmailKind): string[] {
  return review.emails.filter((pasted) => pasted.kind === kind).map(({ email }) => email);
}

const run = adminAction(inviteEmailsInput, async (admin, { text }): Promise<InviteOutcome> => {
  const db = getDatabase();
  // The database's list decides, not the one the screen reviewed against.
  const review = reviewPastedEmails(text, await readKnownInvites(db));
  if (review.tooMany) {
    throw new AdminRefusal('invalid_input', `Cole no máximo ${MAX_BATCH} emails por vez.`);
  }
  const fresh = emailsOf(review, 'new');
  const stored = await storeInvites(db, admin.userId, {
    fresh,
    revoked: emailsOf(review, 'revoked'),
  });
  const outcomes = await sendWelcomeEmails(stored.sends);
  await recordSendOutcomes(db, outcomes);

  const failedIds = new Set(outcomes.filter(({ error }) => error !== null).map(({ id }) => id));
  return {
    invited: stored.invited,
    restored: stored.restored,
    alreadyInvited: [
      ...emailsOf(review, 'invited'),
      ...fresh.filter((email) => !stored.invited.includes(email)),
    ],
    invalid: emailsOf(review, 'invalid'),
    failed: stored.sends.filter(({ id }) => failedIds.has(id)).map(({ email }) => email),
  };
});

export async function inviteEmails(
  input: z.input<typeof inviteEmailsInput>
): Promise<AdminActionResult<InviteOutcome>> {
  return run(input);
}
