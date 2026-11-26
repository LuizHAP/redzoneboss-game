import { Circle, Play } from 'lucide-react';

import type { GameDayViewProps } from './types';
import { MatchupRow } from '../matchupRow/matchupRow';
import { StrengthBar } from '../strengthBar/strengthBar';

import { Button } from '@game/components/ui/button/button';
import { liveLabel } from '@game/lib/career/liveLabel';
import { cn } from '@game/lib/utils';

export function GameDayView({
  game,
  strength,
  divisionLabel,
  actionLabel,
  onOpenGame,
}: GameDayViewProps) {
  const Icon = actionLabel === 'Resume' ? Circle : Play;

  return (
    <div className="space-y-5 lg:space-y-3">
      <MatchupRow
        game={game}
        center={
          <>
            <span className="font-display text-3xl font-bold text-muted-foreground">@</span>
            <span className="text-xs font-semibold text-muted-foreground">
              {game.live ? liveLabel(game.live) : game.kickoff.time}
            </span>
          </>
        }
      />

      {game.matchup.stadium !== null && (
        <p className="text-center text-xs text-muted-foreground">{game.matchup.stadium}</p>
      )}

      {strength && (
        <StrengthBar
          left={{ team: game.away.team, value: strength.away }}
          right={{ team: game.home.team, value: strength.home }}
        />
      )}

      {(game.matchup.division !== null || divisionLabel !== null) && (
        <div
          className={cn(
            'contents lg:flex lg:flex-wrap lg:items-baseline lg:gap-x-1.5',
            divisionLabel !== null && 'lg:border-t lg:pt-3'
          )}
        >
          {game.matchup.division !== null && (
            <p className="text-xs font-semibold text-muted-foreground">
              {`In division · ${game.matchup.division}`}
            </p>
          )}
          {game.matchup.division !== null && divisionLabel !== null && (
            <span aria-hidden="true" className="hidden text-xs text-muted-foreground lg:inline">
              ·
            </span>
          )}
          {divisionLabel !== null && (
            <p className="border-t pt-3 text-xs font-semibold text-muted-foreground lg:border-t-0 lg:pt-0">
              {divisionLabel}
            </p>
          )}
        </div>
      )}

      <Button
        size="lg"
        className="h-14 w-full lg:h-12 font-display text-xl font-bold uppercase tracking-widest"
        onClick={() => onOpenGame(game.id)}
      >
        <Icon
          className={
            actionLabel === 'Resume' ? 'mr-1 h-3 w-3 fill-current' : 'mr-2 h-5 w-5 fill-current'
          }
          aria-hidden="true"
        />
        {actionLabel}
      </Button>
    </div>
  );
}
