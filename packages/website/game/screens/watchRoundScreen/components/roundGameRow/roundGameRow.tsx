import type { HubTeamSummary } from '@endzone/shared/types/hub';
import { Circle } from 'lucide-react';
import Link from 'next/link';

import type { RoundGameRowProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { periodLabel } from '@game/lib/gamePlay/periodLabel';
import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

function clockOf({ status, quarter, timeRemaining }: RoundGameRowProps['game']): string {
  if (status === 'completed') return 'Final';
  if (status === 'scheduled') return 'Kickoff';
  return `${periodLabel(quarter)} ${timeRemaining}`;
}

function Side({
  team,
  score,
  hasBall,
  leads,
}: {
  team: HubTeamSummary;
  score: number;
  hasBall: boolean;
  leads: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <TeamMark team={team} size="sm" />
      <span className={cn('font-display text-base font-semibold', leads && 'font-bold')}>
        {team.abbreviation}
      </span>
      {hasBall && (
        <Circle
          className="h-2 w-2 fill-amber-500 text-amber-500"
          aria-label={`${team.abbreviation} has the ball`}
        />
      )}
      <span className="ml-auto font-display text-xl font-bold tabular-nums">{score}</span>
    </div>
  );
}

export function RoundGameRow({ game, justScored, onOpen }: RoundGameRowProps) {
  const done = game.status === 'completed';
  return (
    <Link
      href={gamePaths.watch(game.id)}
      onClick={(event) => {
        // A modified or middle click opens a new tab and leaves this round on screen, running.
        if (
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        onOpen();
      }}
      aria-label={`${game.away.abbreviation} at ${game.home.abbreviation}: watch the game`}
      data-testid={`round-game-${game.id}`}
      className={cn(
        'block space-y-1.5 rounded-lg border bg-card p-3 transition-colors duration-700 hover:border-foreground/30',
        justScored && 'border-amber-500 bg-amber-500/10'
      )}
    >
      <Side
        team={game.away}
        score={game.awayScore}
        hasBall={!done && game.possession === 'away'}
        leads={game.awayScore > game.homeScore}
      />
      <Side
        team={game.home}
        score={game.homeScore}
        hasBall={!done && game.possession === 'home'}
        leads={game.homeScore > game.awayScore}
      />
      <p className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground tabular-nums">
        {clockOf(game)}
      </p>
    </Link>
  );
}
