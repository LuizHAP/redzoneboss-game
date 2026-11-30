import type { IdeaQuotaNoticeProps } from './types';

import { limitReachedMessage } from '@/lib/ideas/ideaMessages';

export function IdeaQuotaNotice({ nextSlotAt }: IdeaQuotaNoticeProps) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-amber-600 bg-amber-600/10 px-3.5 py-3 text-sm leading-snug dark:border-amber-400 dark:bg-amber-400/10"
    >
      {limitReachedMessage(nextSlotAt)}
    </p>
  );
}
