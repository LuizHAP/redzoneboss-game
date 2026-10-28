import type { GameRecordRowProps } from './types';
import type { RecordGame, RecordTeam } from '../../types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { cn } from '@game/lib/utils';

const STATUS: Record<RecordGame['status'], [string, string]> = {
  completed: ['Final', 'bg-muted text-muted-foreground'],
  in_progress: ['Live', 'bg-primary/15 text-primary'],
  scheduled: ['Scheduled', 'bg-muted text-muted-foreground'],
  postponed: ['Postponed', 'bg-amber-500/15 text-amber-700 dark:text-amber-400'],
};

function Side({ team, score, dimmed }: { team: RecordTeam; score: number; dimmed: boolean }) {
  return (
    <span className={cn('flex items-center gap-2', dimmed && 'text-muted-foreground')}>
      <TeamMark team={team} size="xs" className="h-[22px] w-[22px]" />
      <span>{team.abbreviation}</span>
      <span className="tabular-nums">{score}</span>
    </span>
  );
}

export function GameRecordRow({ game, onGameClick }: GameRecordRowProps) {
  const isFinal = game.status === 'completed';
  const [label, chipClass] = STATUS[game.status];
  const content = (
    <>
      <span className="flex w-24 shrink-0 flex-col text-xs text-muted-foreground">
        <span>Week {game.week}</span>
        <span>{gameDateLabel(game.scheduledDate)}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 font-display font-semibold">
        <Side
          team={game.awayTeam}
          score={game.awayScore}
          dimmed={isFinal && game.awayScore < game.homeScore}
        />
        <span className="text-muted-foreground">@</span>
        <Side
          team={game.homeTeam}
          score={game.homeScore}
          dimmed={isFinal && game.homeScore < game.awayScore}
        />
      </span>
      <span
        className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase', chipClass)}
      >
        {game.status === 'in_progress' ? `Q${game.quarter} ${game.timeRemaining ?? ''}` : label}
      </span>
    </>
  );
  const rowClass = 'flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left';

  return (
    <li className="border-t">
      {onGameClick ? (
        <button
          type="button"
          onClick={() => onGameClick(game.gameId)}
          className={cn(
            rowClass,
            'hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
          )}
        >
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </li>
  );
}
