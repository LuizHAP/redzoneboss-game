import type { WeekPlayedViewProps } from './types';
import { MatchupRow } from '../matchupRow/matchupRow';
import { ResultLine } from '../resultLine/resultLine';

import { cn } from '@game/lib/utils';

export function WeekPlayedView({ game, teamId, record }: WeekPlayedViewProps) {
  const { away, home } = game;

  return (
    <div className="space-y-5">
      <MatchupRow
        game={game}
        center={
          <>
            <span className="flex items-center gap-1.5 font-display text-3xl font-bold tabular-nums sm:gap-2 sm:text-5xl">
              <span className={cn(away.score < home.score && 'text-muted-foreground')}>
                {away.score}
              </span>
              <span className="text-2xl text-muted-foreground" aria-hidden="true">
                –
              </span>
              <span className={cn(home.score < away.score && 'text-muted-foreground')}>
                {home.score}
              </span>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Final
            </span>
          </>
        }
      />
      <ResultLine game={game} teamId={teamId} record={record} />
    </div>
  );
}
