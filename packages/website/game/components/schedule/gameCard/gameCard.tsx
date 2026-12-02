import type { GameCardProps } from './types';

import { HumanChip } from '@game/components/standings/humanChip/humanChip';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { useHumanClubs } from '@game/hooks/useHumanClubs/useHumanClubs';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { scheduleGameStatus } from '@game/lib/schedule/scheduleGameStatus';
import type { ScheduleTeamView } from '@game/lib/schedule/types';
import { cn } from '@game/lib/utils';

function SideLine({
  team,
  score,
  showScore,
  dimmed,
}: {
  team: ScheduleTeamView;
  score: number;
  showScore: boolean;
  dimmed: boolean;
}) {
  const username = useHumanClubs()[team.id];
  return (
    <span className={cn('flex items-center gap-2', dimmed && 'text-muted-foreground')}>
      <TeamMark team={team} size="xs" className="h-[22px] w-[22px]" />
      <span className="flex-1 font-display text-[15px] font-semibold">{team.abbreviation}</span>
      {username !== undefined && <HumanChip username={username} />}
      {showScore && <span className="font-display text-base font-bold tabular-nums">{score}</span>}
    </span>
  );
}

export function GameCard({ game }: GameCardProps) {
  const { homeTeam, awayTeam, status, homeScore, awayScore } = game;
  if (!homeTeam || !awayTeam) return null;

  const isFinal = status === 'completed';
  const showScore = status !== 'scheduled';
  const place = [gameDateLabel(game.scheduledDate), game.stadium?.name].filter(Boolean).join(' · ');

  return (
    <li className="flex flex-col gap-1.5 border-b px-4 py-3 sm:border-r" data-testid="game-card">
      <SideLine
        team={awayTeam}
        score={awayScore}
        showScore={showScore}
        dimmed={isFinal && awayScore < homeScore}
      />
      <SideLine
        team={homeTeam}
        score={homeScore}
        showScore={showScore}
        dimmed={isFinal && homeScore < awayScore}
      />
      <span className="flex justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate">{place}</span>
        <span
          className={cn(
            'shrink-0 font-semibold uppercase',
            status === 'in_progress' && 'text-primary'
          )}
        >
          {scheduleGameStatus(game)}
        </span>
      </span>
    </li>
  );
}
