import { LeaderRowLink } from '../leaderRow/leaderRowLink';
import type { LeaderRowProps } from '../leaderRow/types';

export function PinnedLeader({ entry, team, isOwn, href }: LeaderRowProps) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 shadow-[0_-8px_16px_-8px_rgba(0,0,0,0.18)] dark:shadow-[0_-8px_16px_-8px_rgba(0,0,0,0.6)]"
    >
      <LeaderRowLink
        entry={entry}
        team={team}
        isOwn={isOwn}
        href={href}
        tabIndex={-1}
        className="h-[62px] border-t-2 border-primary bg-[#fdeeee] hover:bg-[#fdeeee] dark:bg-[#1c0b0b] dark:hover:bg-[#1c0b0b] sm:h-[58px]"
      />
    </div>
  );
}
