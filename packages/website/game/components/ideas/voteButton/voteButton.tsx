'use client';

import type { VoteButtonProps } from './types';

import { useIdeaVote } from '@game/hooks/useIdeaVote/useIdeaVote';
import { cn } from '@game/lib/utils';

import { ideaMessages, voteButtonName } from '@/lib/ideas/ideaMessages';

export function VoteButton({ ideaId, voted, votes, closed }: VoteButtonProps) {
  const vote = useIdeaVote({ ideaId, voted, votes });
  const label = closed ? ideaMessages.closed : vote.voted ? ideaMessages.voted : ideaMessages.vote;

  return (
    <>
      <button
        type="button"
        aria-pressed={closed ? undefined : vote.voted}
        aria-disabled={closed || vote.pending ? true : undefined}
        aria-label={voteButtonName(label, vote.votes)}
        onClick={closed ? undefined : () => void vote.toggle()}
        className={cn(
          'row-span-2 flex min-h-14 w-[60px] shrink-0 flex-col items-center justify-center gap-0.5 self-start rounded-lg border px-1 py-1.5 sm:w-[68px]',
          closed && 'cursor-not-allowed border-dashed bg-muted text-muted-foreground',
          !closed && !vote.voted && 'border-border bg-transparent hover:bg-accent/10',
          !closed && vote.voted && 'border-primary bg-primary text-primary-foreground'
        )}
      >
        <span className="font-display text-xl font-bold leading-none">{vote.votes}</span>
        <span className="text-[11px] font-bold uppercase tracking-wide">{label}</span>
      </button>
      {vote.message !== null && (
        <p
          role="alert"
          className="col-start-2 row-start-2 mt-2.5 rounded-lg border border-red-600 bg-red-600/10 px-3.5 py-3 text-sm leading-snug"
        >
          {vote.message}
        </p>
      )}
    </>
  );
}
