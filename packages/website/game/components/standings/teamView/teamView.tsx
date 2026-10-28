import type { TeamViewProps } from './types';

import { TeamStatistics } from '@game/components/standings/teamStatistics/teamStatistics';

export function TeamView({ team, selectedGameId, isReading, onBack, onGameSelect }: TeamViewProps) {
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-9 items-center gap-1.5 self-start rounded text-sm font-semibold text-red-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-red-400"
      >
        ← Standings
      </button>
      <TeamStatistics
        team={team?.details?.team ?? null}
        seasonStats={team?.details?.seasonStats ?? null}
        aggregateStats={team?.details?.aggregateStats ?? null}
        games={team?.games ?? []}
        isLoading={team === undefined}
        plays={team?.plays ?? null}
        selectedGameId={selectedGameId}
        isLoadingPlays={isReading}
        onGameSelect={onGameSelect}
      />
    </div>
  );
}
