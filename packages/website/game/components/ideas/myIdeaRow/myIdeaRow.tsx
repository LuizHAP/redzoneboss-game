import type { MyIdeaRowProps } from './types';

import { IdeaStatusBadge } from '@game/components/ideas/ideaStatusBadge/ideaStatusBadge';
import { cn } from '@game/lib/utils';

import { formatIdeaDate } from '@/lib/ideas/formatIdeaDate';
import { declinedLine, ideaMessages, ownMeta, votesLabel } from '@/lib/ideas/ideaMessages';

const PILL =
  'inline-block whitespace-nowrap rounded-full px-[9px] py-px text-[11px] font-bold uppercase tracking-wide';
const STATES = {
  pending: {
    label: ideaMessages.pending,
    tone: 'bg-amber-600/10 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400',
  },
  declined: {
    label: ideaMessages.declined,
    tone: 'bg-red-600/10 text-red-700 dark:bg-red-400/15 dark:text-red-400',
  },
  approved: {
    label: ideaMessages.onBoard,
    tone: 'bg-green-600/10 text-green-700 dark:bg-green-400/15 dark:text-green-400',
  },
} as const;

export function MyIdeaRow({ idea, username }: MyIdeaRowProps) {
  const state = STATES[idea.moderation];

  return (
    <li className="border-t px-4 py-3.5 first:border-t-0 sm:px-5 sm:py-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(PILL, state.tone)}>{state.label}</span>
        {idea.moderation === 'approved' && <IdeaStatusBadge status={idea.status} />}
        {idea.votes !== null && (
          <span className="text-[13px] font-bold">{votesLabel(idea.votes)}</span>
        )}
      </div>
      <h2 className="mt-2 break-words font-display text-lg font-semibold leading-tight tracking-wide">
        {idea.title}
      </h2>
      <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-[1.45]">
        {idea.description}
      </p>
      {idea.declineReason !== null && (
        <p className="mt-2.5 break-words rounded-lg border border-red-600 bg-red-600/10 px-3 py-2.5 text-sm leading-snug">
          {declinedLine(idea.declineReason)}
        </p>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        {ownMeta(formatIdeaDate(idea.createdAt), idea.showUsername ? username : null)}
      </p>
    </li>
  );
}
