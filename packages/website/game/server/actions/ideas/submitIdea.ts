'use server';

import { submitIdea as storeIdea } from '@endzone/league/services/ideas/submitIdea';
import {
  IDEA_DESCRIPTION_MAX,
  IDEA_DESCRIPTION_MIN,
  IDEA_TITLE_MAX,
  IDEA_TITLE_MIN,
} from '@endzone/shared/constants/ideas';
import { cleanIdeaText, ideaTextLength } from '@endzone/shared/utils/ideaText';
import { z } from 'zod';

import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';
import { ideaRefusal } from './ideaRefusal';
import type { SubmitIdeaData } from './types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getDatabase } from '@game/server/db/database';

import { limitReachedMessage, ideaMessages } from '@/lib/ideas/ideaMessages';

const submitIdeaInput = z.object({
  title: z
    .string()
    .transform(cleanIdeaText)
    .refine((text) => {
      const length = ideaTextLength(text);
      return length >= IDEA_TITLE_MIN && length <= IDEA_TITLE_MAX;
    }, ideaMessages.titleError),
  description: z
    .string()
    .transform(cleanIdeaText)
    .refine((text) => ideaTextLength(text) >= IDEA_DESCRIPTION_MIN, ideaMessages.descriptionError)
    .refine(
      (text) => ideaTextLength(text) <= IDEA_DESCRIPTION_MAX,
      ideaMessages.descriptionTooLong
    ),
  showUsername: z.boolean(),
});

const run = playerAction(
  submitIdeaInput,
  async (player, input): Promise<SubmitIdeaData> => {
    if (input.showUsername && !player.usernameChosen) {
      throw ideaRefusal('username_not_chosen', ideaMessages.usernameNotChosen);
    }
    const result = await storeIdea(getDatabase(), { userId: player.userId, ...input });
    if (result.status === 'refused') {
      throw ideaRefusal('limit_reached', limitReachedMessage(result.nextSlotAt));
    }
    captureServerEvent(player, 'idea_submitted', {
      anonymous: !input.showUsername,
      ideas_this_week: result.ideasThisWeek,
    });
    return { ideasThisWeek: result.ideasThisWeek };
  },
  { name: 'submitIdea', allowDismissed: true, allowBusy: true }
);

export async function submitIdea(
  input: z.input<typeof submitIdeaInput>
): Promise<ActionResult<SubmitIdeaData>> {
  return run(input);
}
