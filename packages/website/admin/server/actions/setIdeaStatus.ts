'use server';

import { IDEA_STATUSES } from '@endzone/shared/constants/ideas';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { setIdeaStatus as setIdeaStatusChange } from '@admin/server/ideas/ideaChanges';
import { getDatabase } from '@game/server/db/database';

const setIdeaStatusInput = z.object({ id: z.uuid(), status: z.enum(IDEA_STATUSES) });

const run = adminAction(setIdeaStatusInput, async (_admin, input) => {
  const outcome = await setIdeaStatusChange(getDatabase(), input);
  if (!outcome.ok) throw new AdminRefusal('not_allowed', adminIdeaMessages.refusals.status);
  return null;
});

export async function setIdeaStatus(
  input: z.input<typeof setIdeaStatusInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
