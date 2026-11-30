'use server';

import { IDEA_TITLE_MAX, IDEA_TITLE_MIN } from '@endzone/shared/constants/ideas';
import { cleanIdeaText, ideaTextLength } from '@endzone/shared/utils/ideaText';
import { z } from 'zod';

import { adminAction } from './adminAction';
import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { editIdeaTitle as editIdeaTitleChange } from '@admin/server/ideas/ideaChanges';
import { getDatabase } from '@game/server/db/database';

const editIdeaTitleInput = z.object({
  id: z.uuid(),
  title: z
    .string()
    .transform(cleanIdeaText)
    .refine((title) => {
      const length = ideaTextLength(title);
      return length >= IDEA_TITLE_MIN && length <= IDEA_TITLE_MAX;
    }, adminIdeaMessages.titleInvalid),
});

const run = adminAction(editIdeaTitleInput, async (_admin, input) => {
  const outcome = await editIdeaTitleChange(getDatabase(), input);
  if (!outcome.ok) throw new AdminRefusal('not_allowed', adminIdeaMessages.refusals.missing);
  return null;
});

export async function editIdeaTitle(
  input: z.input<typeof editIdeaTitleInput>
): Promise<AdminActionResult<null>> {
  return run(input);
}
