import { GameHistory } from './components/gameHistory/gameHistory';
import { StatBlock } from './components/statBlock/statBlock';
import { TeamHeader } from './components/teamHeader/teamHeader';
import { teamStatBlocks } from './teamStatBlocks';
import type { TeamStatisticsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

export function TeamStatistics({
  team,
  seasonStats,
  aggregateStats,
  games = [],
  isLoading = false,
  plays = null,
  selectedGameId = null,
  isLoadingPlays = false,
  onGameSelect,
}: TeamStatisticsProps) {
  if (isLoading || !team) {
    return (
      <div data-testid="team-statistics">
        <HqBlock title="Team statistics">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              Select a team to view statistics
            </p>
          )}
        </HqBlock>
      </div>
    );
  }

  const season = seasonStats?.[0] ?? null;

  return (
    <div data-testid="team-statistics" className="flex flex-col gap-4">
      <TeamHeader team={team} season={season} gamesPlayed={aggregateStats?.gamesPlayed ?? 0} />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
        {teamStatBlocks(season, aggregateStats).map((block) => (
          <StatBlock key={block.title} {...block} />
        ))}
      </div>
      {games.length > 0 && (
        <GameHistory
          team={team}
          games={games}
          plays={plays}
          selectedGameId={selectedGameId}
          isLoadingPlays={isLoadingPlays}
          onGameSelect={onGameSelect}
        />
      )}
    </div>
  );
}
