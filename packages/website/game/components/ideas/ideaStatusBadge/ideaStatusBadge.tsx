import type { IdeaStatus } from '@endzone/shared/types/ideas';

import type { IdeaStatusBadgeProps } from './types';

import { cn } from '@game/lib/utils';

import { ideaStatusLabels } from '@/lib/ideas/ideaMessages';

const TONES: Record<IdeaStatus, string> = {
  voting: 'bg-muted text-muted-foreground',
  planned: 'bg-blue-600/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-400',
  in_progress: 'bg-amber-600/10 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400',
  done: 'bg-green-600/10 text-green-700 dark:bg-green-400/15 dark:text-green-400',
};

export function IdeaStatusBadge({ status }: IdeaStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-full px-[9px] py-px text-[11px] font-bold uppercase tracking-wide',
        TONES[status]
      )}
    >
      {ideaStatusLabels[status]}
    </span>
  );
}
