import { LEADER_CATEGORIES } from '@endzone/shared/types/playerPage';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useTransition } from 'react';

import { LeadersList } from './components/leadersList/leadersList';
import { STAT_CATEGORIES } from './statCategories';
import type { PlayerPerformanceProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { cn } from '@game/lib/utils';

export function PlayerPerformance({ leaders, isLoading = false }: PlayerPerformanceProps) {
  const [isPending, startTransition] = useTransition();
  const [categoryKey, setCategoryKey] = useQueryState(
    'subTab',
    parseAsStringLiteral(LEADER_CATEGORIES)
      .withDefault('passingYards')
      .withOptions({ shallow: false, startTransition })
  );
  const pressed =
    STAT_CATEGORIES.find((option) => option.key === categoryKey) ?? STAT_CATEGORIES[0]!;
  const shown = STAT_CATEGORIES.find((option) => option.key === leaders?.category) ?? pressed;

  if (isLoading || !leaders) {
    return (
      <div data-testid="player-performance">
        <HqBlock title="Stat leaders">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">No stat data available</p>
          )}
        </HqBlock>
      </div>
    );
  }

  return (
    <div data-testid="player-performance">
      <HqBlock title={`${shown.label} leaders`} meta="All players this season" bodyClassName="p-0">
        <div
          role="group"
          aria-label="Stat category"
          className="flex gap-1.5 overflow-x-auto border-b px-4 py-3"
        >
          {STAT_CATEGORIES.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={option.key === pressed.key}
              onClick={() => {
                void setCategoryKey(option.key);
              }}
              className={cn(
                'inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                option.key === pressed.key
                  ? 'bg-foreground text-background'
                  : 'border text-muted-foreground hover:text-foreground'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {leaders.rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No players found for this category
          </p>
        ) : (
          <LeadersList leaders={leaders} category={shown} isBusy={isPending} />
        )}
      </HqBlock>
    </div>
  );
}
