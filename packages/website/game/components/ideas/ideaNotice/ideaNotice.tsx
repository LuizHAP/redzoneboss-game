import { Info } from 'lucide-react';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function IdeaNotice() {
  return (
    <p
      role="note"
      className="flex items-start gap-2.5 rounded-lg border border-amber-600 bg-amber-600/10 px-3.5 py-3 text-sm font-semibold leading-snug dark:border-amber-400 dark:bg-amber-400/10"
    >
      <Info aria-hidden="true" className="mt-px h-[18px] w-[18px] shrink-0" />
      <span>{ideaMessages.notice}</span>
    </p>
  );
}
