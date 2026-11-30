import type { IdeaRefusalCode } from '@endzone/shared/types/ideas';

import { ActionRefusal } from '../actionRefusal';

export function ideaRefusal(code: IdeaRefusalCode, message: string): ActionRefusal {
  return new ActionRefusal('not_allowed', message, undefined, code);
}
