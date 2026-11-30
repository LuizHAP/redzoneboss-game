import type { IdeaRowProps } from './types';

import { IdeaStatusBadge } from '@game/components/ideas/ideaStatusBadge/ideaStatusBadge';
import { VoteButton } from '@game/components/ideas/voteButton/voteButton';

import { formatIdeaDate } from '@/lib/ideas/formatIdeaDate';
import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function IdeaRow({ idea }: IdeaRowProps) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 border-t px-4 py-3.5 first:border-t-0 sm:gap-x-4 sm:px-5 sm:py-4">
      <VoteButton
        ideaId={idea.id}
        voted={idea.voted}
        votes={idea.votes}
        closed={idea.status === 'done'}
      />
      <div className="col-start-2 row-start-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-words font-display text-lg font-semibold leading-tight tracking-wide">
            {idea.title}
          </h2>
          <IdeaStatusBadge status={idea.status} />
        </div>
        <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-[1.45]">
          {idea.description}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          {idea.author ?? ideaMessages.anonymous} · {formatIdeaDate(idea.createdAt)}
        </p>
      </div>
    </li>
  );
}
