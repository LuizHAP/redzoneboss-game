import { useQueryState, parseAsString } from 'nuqs';

import { LeaderRow } from './components/leaderRow/leaderRow';
import { STAT_CATEGORIES } from './statCategories';
import type { PlayerPerformanceProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { useFranchise } from '@game/lib/franchise';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

export function PlayerPerformance({ leaders, isLoading = false }: PlayerPerformanceProps) {
  const { selectedFranchise } = useFranchise();
  const [categoryKey, setCategoryKey] = useQueryState(
    'subTab',
    parseAsString.withDefault('passingYards')
  );
  const category =
    STAT_CATEGORIES.find((option) => option.key === categoryKey) ?? STAT_CATEGORIES[0]!;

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

  const categoryLeaders = leaders[category.key] ?? [];
  const userPlayer = leaders.userTeamPlayer?.[category.key];
  const isOwn = (teamId: string) => selectedFranchise?.id === teamId;

  return (
    <div data-testid="player-performance">
      <HqBlock title={`${category.label} leaders`} meta="Top 10 this season" bodyClassName="p-0">
        <div
          role="group"
          aria-label="Stat category"
          className="flex gap-1.5 overflow-x-auto border-b px-4 py-3"
        >
          {STAT_CATEGORIES.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={option.key === category.key}
              onClick={() => {
                void setCategoryKey(option.key);
              }}
              className={cn(
                'inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                option.key === category.key
                  ? 'bg-foreground text-background'
                  : 'border text-muted-foreground hover:text-foreground'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {categoryLeaders.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No players found for this category
          </p>
        ) : (
          <ol className="-mt-px">
            {categoryLeaders.map((player, index) => (
              <LeaderRow
                key={player.playerId}
                player={player}
                rank={index + 1}
                category={category}
                isOwn={isOwn(player.teamId)}
                href={gamePaths.playerFromLeaders(player.playerId, category.key)}
              />
            ))}
          </ol>
        )}
        {categoryLeaders.length > 0 && userPlayer && (
          <div className="border-t-2 border-primary">
            <p className="px-4 pt-3 font-display text-[13px] font-semibold uppercase tracking-wider text-primary">
              Your player
            </p>
            <ol>
              <LeaderRow
                player={userPlayer}
                rank={userPlayer.rank ?? 0}
                category={category}
                isOwn
                href={gamePaths.playerFromLeaders(userPlayer.playerId, category.key)}
              />
            </ol>
          </div>
        )}
      </HqBlock>
    </div>
  );
}
