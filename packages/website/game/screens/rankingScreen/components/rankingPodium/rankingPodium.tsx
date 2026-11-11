import type { RankingPodiumProps } from './types';
import { RankingChange } from '../rankingChange/rankingChange';
import { RankingCoach } from '../rankingCoach/rankingCoach';

import { cn } from '@game/lib/utils';

const MEDALS = ['#d4af37', '#a3a3a3', '#b0703c'] as const;

export function RankingPodium({ rows, ownUserId }: RankingPodiumProps) {
  return (
    <ol aria-label="Podium" className="grid list-none gap-3 p-0 sm:grid-cols-3">
      {rows.slice(0, 3).map((row, index) => (
        <li
          key={row.userId}
          data-testid="podium-card"
          aria-current={row.userId === ownUserId ? 'true' : undefined}
          style={{ borderTopColor: MEDALS[index] }}
          className={cn(
            'flex flex-col gap-2 rounded-lg border border-t-4 bg-card p-4 text-card-foreground',
            row.userId === ownUserId && 'ring-2 ring-primary'
          )}
        >
          <div className="flex items-center justify-between">
            <span
              style={{ color: MEDALS[index] }}
              className="font-display text-[34px] font-bold leading-none"
            >
              {row.position}
            </span>
            <RankingChange change={row.change} className="text-[13px]" />
          </div>
          <RankingCoach row={row} logoClassName="h-9 w-9" nameClassName="text-lg leading-tight" />
          <div className="font-display text-[28px] font-bold leading-none">
            {row.points}{' '}
            <span className="text-[13px] font-semibold text-muted-foreground">pts</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
