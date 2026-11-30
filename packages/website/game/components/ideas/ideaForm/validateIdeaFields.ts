import {
  IDEA_DESCRIPTION_MAX,
  IDEA_DESCRIPTION_MIN,
  IDEA_TITLE_MAX,
  IDEA_TITLE_MIN,
} from '@endzone/shared/constants/ideas';
import { cleanIdeaText, ideaTextLength } from '@endzone/shared/utils/ideaText';

import type { IdeaFormErrors } from './types';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function validateIdeaFields(title: string, description: string): IdeaFormErrors {
  const titleLength = ideaTextLength(cleanIdeaText(title));
  const descriptionLength = ideaTextLength(cleanIdeaText(description));
  return {
    title:
      titleLength < IDEA_TITLE_MIN || titleLength > IDEA_TITLE_MAX ? ideaMessages.titleError : null,
    description:
      descriptionLength > IDEA_DESCRIPTION_MAX
        ? ideaMessages.descriptionTooLong
        : descriptionLength < IDEA_DESCRIPTION_MIN
          ? ideaMessages.descriptionError
          : null,
  };
}
