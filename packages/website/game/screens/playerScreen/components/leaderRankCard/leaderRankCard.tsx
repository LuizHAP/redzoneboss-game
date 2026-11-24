import type { LeaderRankCardProps } from './types';

import { LEADER_LABELS } from '@game/lib/players/leaderLabels';
import { ordinal } from '@game/lib/players/ordinal';
import { cn } from '@game/lib/utils';

function tierOf(rank: number) {
  if (rank <= 10)
    return {
      badge: 'bg-green-600/15 text-green-700 dark:text-green-400',
      bar: 'bg-green-600 dark:bg-green-400',
    };
  if (rank <= 32)
    return {
      badge: 'bg-blue-600/15 text-blue-700 dark:text-blue-400',
      bar: 'bg-blue-600 dark:bg-blue-400',
    };
  return { badge: 'bg-muted text-muted-foreground', bar: 'bg-muted-foreground' };
}

export function LeaderRankCard({ rank }: LeaderRankCardProps) {
  const label = LEADER_LABELS[rank.category];
  const place = ordinal(rank.rank);
  const share = Math.max(2, Math.round((1 - (rank.rank - 1) / rank.ranked) * 100));
  const tier = tierOf(rank.rank);

  return (
    <li className="flex flex-col gap-2.5 rounded-lg border bg-card p-4" data-testid="leader-rank">
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-3xl font-bold leading-none tabular-nums">
          {rank.value.toLocaleString('en-US')}
        </span>
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 font-display text-[15px] font-bold',
            tier.badge
          )}
        >
          {place}
        </span>
      </div>
      <div
        role="img"
        aria-label={`${place} of ${rank.ranked} players with ${label.toLowerCase()}`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn('h-1.5', tier.bar)} style={{ width: `${share}%` }} />
      </div>
      <span className="text-xs text-muted-foreground">
        {place} of {rank.ranked} players · Leader: {rank.leader.name},{' '}
        {rank.leader.value.toLocaleString('en-US')}
      </span>
    </li>
  );
}
