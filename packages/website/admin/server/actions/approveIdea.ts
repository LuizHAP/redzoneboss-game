'use server';

import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { approveIdea as approveIdeaChange } from '@admin/server/ideas/ideaChanges';
import { getDatabase } from '@game/server/db/database';

const approveIdeaInput = z.object({ id: z.uuid() });

const run = adminAction(approveIdeaInput, async (admin, { id }) => {
  const outcome = await approveIdeaChange(getDatabase(), { id, adminId: admin.userId });
  if (!outcome.ok) throw new AdminRefusal('not_allowed', adminIdeaMessages.refusals.approve);
  return null;
});

export async function approveIdea(
  input: z.input<typeof approveIdeaInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
