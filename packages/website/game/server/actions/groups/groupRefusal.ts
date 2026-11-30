import type { GroupRefusalCode } from '@endzone/shared/types/groups';

import { ActionRefusal } from '../actionRefusal';

import { groupRefusalMessage } from '@/lib/groups/groupMessages';

export function groupRefusal(code: GroupRefusalCode, minutes?: number): ActionRefusal {
  return new ActionRefusal('not_allowed', groupRefusalMessage(code, minutes), undefined, code);
}
