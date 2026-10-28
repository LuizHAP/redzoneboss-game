import { GameRecordFilters } from './components/gameRecordFilters/gameRecordFilters';
import { GameRecordRow } from './components/gameRecordRow/gameRecordRow';
import type { GameRecordsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { Button } from '@game/components/ui/button/button';

export function GameRecords({
  games,
  isLoading = false,
  pagination,
  onPageChange,
  onStatusFilter,
  onWeekFilter,
  statusFilter = 'all',
  weekFilter,
  totalWeeks = null,
  onGameClick,
}: GameRecordsProps) {
  return (
    <div data-testid="game-records">
      <HqBlock
        title="Game records"
        meta={`${games.length} ${games.length === 1 ? 'game' : 'games'}`}
        bodyClassName="p-0"
      >
        <GameRecordFilters
          statusFilter={statusFilter}
          weekFilter={weekFilter}
          totalWeeks={totalWeeks}
          onStatusFilter={onStatusFilter}
          onWeekFilter={onWeekFilter}
        />
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : games.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No games found matching the criteria
          </p>
        ) : (
          <>
            <ul className="-mt-px">
              {games.map((game) => (
                <GameRecordRow key={game.gameId} game={game} onGameClick={onGameClick} />
              ))}
            </ul>
            {pagination && onPageChange && (
              <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-[13px] text-muted-foreground">
                <span>
                  Showing {pagination.offset + 1} - {pagination.offset + games.length}
                </span>
                <span className="flex gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(Math.max(0, pagination.offset - pagination.limit))}
                    disabled={pagination.offset === 0}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPageChange(pagination.offset + pagination.limit)}
                    disabled={games.length < pagination.limit}
                  >
                    Next
                  </Button>
                </span>
              </div>
            )}
          </>
        )}
      </HqBlock>
    </div>
  );
}
