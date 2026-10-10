import { ResultRow } from './components/resultRow/resultRow';
import type { RecentResultsProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';

export function RecentResults({ games, teamId }: RecentResultsProps) {
  return (
    <HqBlock title="Recent results" meta="Last 5" bodyClassName="p-0">
      {games.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">No games played yet</p>
      ) : (
        <ul>
          {games.map((game) => (
            <ResultRow key={game.id} game={game} teamId={teamId} />
          ))}
        </ul>
      )}
    </HqBlock>
  );
}
