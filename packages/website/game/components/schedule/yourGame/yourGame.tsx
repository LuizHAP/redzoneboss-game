import type { YourGameProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { gameDateLabel } from '@game/lib/career/gameDateLabel';
import { scheduleGameStatus } from '@game/lib/schedule/scheduleGameStatus';
import type { ScheduleTeamView } from '@game/lib/schedule/types';
import { cn } from '@game/lib/utils';

const OUTCOME_CHIP = {
  W: 'bg-green-500/15 text-green-600 dark:text-green-400',
  L: 'bg-red-500/15 text-red-600 dark:text-red-400',
  T: 'bg-muted text-muted-foreground',
} as const;

function Side({
  team,
  where,
  dimmed,
  alignEnd = false,
}: {
  team: ScheduleTeamView;
  where: 'Home' | 'Away';
  dimmed: boolean;
  alignEnd?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3',
        alignEnd && 'items-end text-right sm:flex-row-reverse'
      )}
    >
      <TeamMark team={team} size="sm" className="h-12 w-12" />
      <div className="min-w-0">
        <p
          className={cn(
            'truncate font-display text-base font-bold uppercase sm:text-xl',
            dimmed && 'text-muted-foreground'
          )}
        >
          {team.name}
        </p>
        <p className="text-xs text-muted-foreground">{where}</p>
      </div>
    </div>
  );
}

export function YourGame({ game, teamId, weekLabel }: YourGameProps) {
  const { homeTeam, awayTeam, status, homeScore, awayScore } = game;
  if (!homeTeam || !awayTeam) return null;

  const isFinal = status === 'completed';
  const own = homeTeam.id === teamId ? homeScore : awayScore;
  const opponent = homeTeam.id === teamId ? awayScore : homeScore;
  const outcome = own > opponent ? 'W' : own < opponent ? 'L' : 'T';
  const meta = [gameDateLabel(game.scheduledDate), game.stadium?.name].filter(Boolean).join(' · ');

  return (
    <div data-testid="your-game">
      <HqBlock title={`Your game · ${weekLabel}`} meta={meta} bodyClassName="px-4 py-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
          <Side team={awayTeam} where="Away" dimmed={isFinal && awayScore < homeScore} />
          <div className="flex flex-col items-center gap-1">
            {status === 'scheduled' ? (
              <span className="font-display text-2xl font-bold text-muted-foreground">@</span>
            ) : (
              <span className="font-display text-3xl font-bold leading-none tabular-nums sm:text-[40px]">
                <span className={cn(isFinal && awayScore < homeScore && 'text-muted-foreground')}>
                  {awayScore}
                </span>
                <span className="px-1 text-2xl text-muted-foreground">–</span>
                <span className={cn(isFinal && homeScore < awayScore && 'text-muted-foreground')}>
                  {homeScore}
                </span>
              </span>
            )}
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide',
                isFinal
                  ? OUTCOME_CHIP[outcome]
                  : status === 'in_progress'
                    ? 'bg-primary/15 text-primary'
                    : 'bg-muted text-muted-foreground'
              )}
            >
              {isFinal ? `Final · ${outcome}` : scheduleGameStatus(game)}
            </span>
          </div>
          <Side team={homeTeam} where="Home" dimmed={isFinal && homeScore < awayScore} alignEnd />
        </div>
      </HqBlock>
    </div>
  );
}
