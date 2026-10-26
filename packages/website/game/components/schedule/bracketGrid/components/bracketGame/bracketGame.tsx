import type { BracketGameProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { cn } from '@game/lib/utils';
import type { TeamSummary } from '@game/server/data/league/types';

function SideRow({
  team,
  seed,
  score,
  faded,
  isUser,
}: {
  team: TeamSummary | null;
  seed: number | undefined;
  score: number | null;
  faded: boolean;
  isUser: boolean;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-2.5 py-1.5',
        faded && 'opacity-55',
        isUser && 'bg-primary/10'
      )}
    >
      <span className="w-4 text-right text-xs text-muted-foreground">{seed ?? ''}</span>
      {team && <TeamMark team={team} size="xs" className="h-[18px] w-[18px]" />}
      <span className="min-w-0 flex-1 truncate font-display text-sm font-semibold">
        {team?.abbreviation ?? ''}
      </span>
      {score !== null && (
        <span className="font-display text-base font-bold tabular-nums">{score}</span>
      )}
    </div>
  );
}

export function BracketGame({ slot, seeds, userTeamId }: BracketGameProps) {
  if (slot.kind === 'open') {
    return (
      <div className="rounded-lg border border-dashed p-2.5 text-xs text-muted-foreground">
        <p>{slot.label[0]}</p>
        <p className="mt-1">{slot.label[1]}</p>
      </div>
    );
  }
  if (slot.kind === 'bye') {
    return (
      <div className="overflow-hidden rounded-lg border">
        <SideRow
          team={slot.team}
          seed={1}
          score={null}
          faded={false}
          isUser={slot.team.id === userTeamId}
        />
        <p className="border-t px-2.5 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
          Bye
        </p>
      </div>
    );
  }

  const { game } = slot;
  const final = game.status === 'completed';
  const isUserGame = game.homeTeam.id === userTeamId || game.awayTeam.id === userTeamId;
  return (
    <div className={cn('overflow-hidden rounded-lg border', isUserGame && 'border-amber-500/70')}>
      <SideRow
        team={game.awayTeam}
        seed={seeds[game.awayTeam.id]}
        score={final ? game.awayScore : null}
        faded={final && game.awayScore < game.homeScore}
        isUser={game.awayTeam.id === userTeamId}
      />
      <SideRow
        team={game.homeTeam}
        seed={seeds[game.homeTeam.id]}
        score={final ? game.homeScore : null}
        faded={final && game.homeScore < game.awayScore}
        isUser={game.homeTeam.id === userTeamId}
      />
      <p className="truncate border-t px-2.5 py-1 text-[11px] uppercase tracking-wider text-muted-foreground">
        {final ? 'Final' : `${gameDateLabel(game.scheduledDate)} · ${game.stadium.name}`}
      </p>
    </div>
  );
}
