'use server';

import { IDEA_DECLINE_REASON_MAX } from '@endzone/shared/constants/ideas';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { declineIdea as declineIdeaChange } from '@admin/server/ideas/ideaChanges';
import { getDatabase } from '@game/server/db/database';

const declineIdeaInput = z.object({
  id: z.uuid(),
  reason: z
    .string()
    .trim()
    .min(1, adminIdeaMessages.declineMissing)
    .max(IDEA_DECLINE_REASON_MAX, adminIdeaMessages.declineMissing),
});

const run = adminAction(declineIdeaInput, async (admin, { id, reason }) => {
  const outcome = await declineIdeaChange(getDatabase(), { id, adminId: admin.userId, reason });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', adminIdeaMessages.refusals.decline);
  return null;
});

export async function declineIdea(
  input: z.input<typeof declineIdeaInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
