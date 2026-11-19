import type { DraftNeed } from '@endzone/shared/types/draft';

export function needLabel(need: DraftNeed): string {
  if (need.missingStarters > 0) {
    return `${need.missingStarters} starter${need.missingStarters > 1 ? 's' : ''} short`;
  }
  if (need.oldStarters > 0) {
    return `${need.oldStarters} starter${need.oldStarters > 1 ? 's' : ''} over 32`;
  }
  return 'Backup short';
}
