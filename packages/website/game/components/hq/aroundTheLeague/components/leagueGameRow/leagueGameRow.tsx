import type { HubGame, HubGameSide } from '@endzone/shared/types/hub';

import type { LeagueGameRowProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { kickoffDayTime } from '@game/lib/career/kickoffLabel';
import { liveLabel } from '@game/lib/career/liveLabel';
import { cn } from '@game/lib/utils';

const STATUS_LABELS: Record<HubGame['status'], string> = {
  scheduled: 'Scheduled',
  in_progress: 'Live',
  completed: 'Final',
  postponed: 'Postponed',
};

function statusLabel(game: HubGame): string {
  if (game.status === 'in_progress' && game.live) return liveLabel(game.live);
  if (game.status === 'scheduled') return kickoffDayTime(game.kickoff);
  return STATUS_LABELS[game.status];
}

function SideLine({
  side,
  showScore,
  dimmed,
}: {
  side: HubGameSide;
  showScore: boolean;
  dimmed: boolean;
}) {
  return (
    <span className={cn('flex items-center gap-2', dimmed && 'text-muted-foreground')}>
      {side.seed !== null && (
        <span className="w-6 text-xs text-muted-foreground">#{side.seed}</span>
      )}
      <TeamMark team={side.team} size="xs" />
      <span className="flex-1 font-display text-sm font-semibold">{side.team.abbreviation}</span>
      {showScore && (
        <span className="font-display text-sm font-bold tabular-nums">{side.score}</span>
      )}
    </span>
  );
}

export function LeagueGameRow({ game, isOwnGame }: LeagueGameRowProps) {
  const isFinal = game.status === 'completed';
  const showScore = game.status !== 'scheduled';

  return (
    <li className={cn('flex items-center gap-4 border-b px-4 py-2', isOwnGame && 'bg-primary/10')}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <SideLine
          side={game.away}
          showScore={showScore}
          dimmed={isFinal && game.away.score < game.home.score}
        />
        <SideLine
          side={game.home}
          showScore={showScore}
          dimmed={isFinal && game.home.score < game.away.score}
        />
      </span>
      <span
        className={cn(
          'flex w-24 items-center justify-end gap-1.5 whitespace-nowrap text-right text-xs font-semibold uppercase',
          game.status === 'in_progress' ? 'text-primary' : 'text-muted-foreground'
        )}
      >
        {game.status === 'in_progress' && (
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
        )}
        {statusLabel(game)}
      </span>
    </li>
  );
}
