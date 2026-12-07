import { useState } from 'react';

import type { LeadersListProps } from './types';
import { LeaderRow } from '../leaderRow/leaderRow';
import { PinnedLeader } from '../pinnedLeader/pinnedLeader';

import { useLeaderBarHeight } from '@game/hooks/useLeaderBarHeight/useLeaderBarHeight';
import { useRowOutOfView } from '@game/hooks/useRowOutOfView/useRowOutOfView';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

export function LeadersList({ leaders, category, isBusy = false }: LeadersListProps) {
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [ownRow, setOwnRow] = useState<HTMLElement | null>(null);
  const barHeight = useLeaderBarHeight();
  const outOfView = useRowOutOfView(scroller, ownRow, barHeight);
  const own = leaders.rows.find((row) => row.playerId === leaders.ownPlayerId) ?? null;
  const teamOf = (teamId: string | null) =>
    teamId === null ? null : (leaders.teams[teamId] ?? null);
  const hrefOf = (playerId: string) => gamePaths.playerFromLeaders(playerId, category.key);

  return (
    <div className="relative">
      <div
        key={leaders.category}
        ref={setScroller}
        role="region"
        aria-label={`${category.label} leaders, all players`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the keyboard must reach a scroll box
        tabIndex={0}
        aria-busy={isBusy}
        className={cn(
          'h-[420px] overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:h-[504px]',
          isBusy && 'opacity-60'
        )}
      >
        <ol className="-mt-px">
          {leaders.rows.map((entry) => {
            const isOwn = entry.playerId === leaders.ownPlayerId;
            return (
              <LeaderRow
                key={entry.playerId}
                entry={entry}
                team={teamOf(entry.teamId)}
                category={category}
                isOwn={isOwn}
                href={hrefOf(entry.playerId)}
                rowRef={isOwn ? setOwnRow : undefined}
              />
            );
          })}
        </ol>
        <div aria-hidden="true" className="h-[62px] sm:h-[58px]" />
      </div>
      {own !== null && outOfView === true && (
        <PinnedLeader
          entry={own}
          team={teamOf(own.teamId)}
          category={category}
          isOwn
          href={hrefOf(own.playerId)}
        />
      )}
    </div>
  );
}
