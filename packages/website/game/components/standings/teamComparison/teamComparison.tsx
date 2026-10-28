import { ComparisonRows } from './components/comparisonRows/comparisonRows';
import { RecentMeetings } from './components/recentMeetings/recentMeetings';
import type { TeamComparisonProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

export function TeamComparison({
  team1,
  team2,
  headToHead,
  isLoading = false,
  picker,
}: TeamComparisonProps) {
  return (
    <div data-testid="team-comparison">
      <HqBlock title="Team comparison" meta="Head-to-head matchup analysis" bodyClassName="p-0">
        {picker}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : !team1 || !team2 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Select two teams to compare their statistics
          </p>
        ) : (
          <>
            <ComparisonRows stats1={team1.stats} stats2={team2.stats} />
            {headToHead && headToHead.games.length > 0 && (
              <RecentMeetings team1={team1} team2={team2} games={headToHead.games} />
            )}
          </>
        )}
      </HqBlock>
    </div>
  );
}
