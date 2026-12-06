import type { ScoreboardTeamProps } from '../../types';
import { AggressivenessChip } from '../aggressivenessChip/aggressivenessChip';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { boxInk } from '@game/lib/teamColor/boxInk';
import { cn } from '@game/lib/utils';

const TIMEOUTS = 3;

/**
 * One team's side of the scoreboard: its box, nickname and timeouts over a wash of its color, the
 * ball beside the team that has it, the score toward the middle.
 */
export function ScoreboardTeam({
  team,
  score,
  timeouts,
  hasBall,
  side,
  level,
}: ScoreboardTeamProps) {
  const right = side === 'right';
  const ink = boxInk(team.primaryColor, team.secondaryColor);
  const ball = (
    <span
      data-testid="possession-ball"
      aria-label={`${team.abbreviation} has the ball`}
      className="h-2 w-3 flex-none rounded-full border-[1.5px] border-white bg-[#8b4a23]"
    />
  );

  return (
    <div
      data-testid={`scoreboard-${side}`}
      className={cn(
        'flex min-w-0 items-center gap-2 border-b-[3px] px-3 py-3 min-[560px]:gap-3 min-[560px]:px-4',
        right && 'flex-row-reverse',
        hasBall ? 'border-broadcast-amber' : 'border-transparent',
        right
          ? '[background:linear-gradient(270deg,color-mix(in_srgb,var(--team)_18%,transparent)_0%,transparent_85%)] dark:[background:linear-gradient(270deg,var(--team)_0%,var(--bc-raised)_85%)]'
          : '[background:linear-gradient(90deg,color-mix(in_srgb,var(--team)_18%,transparent)_0%,transparent_85%)] dark:[background:linear-gradient(90deg,var(--team)_0%,var(--bc-raised)_85%)]'
      )}
      style={{ ['--team' as string]: team.primaryColor }}
    >
      {team.logoUrl !== undefined && team.logoUrl !== '' ? (
        <TeamMark team={team} className="size-10 flex-none min-[560px]:size-12" />
      ) : (
        <div
          data-testid="team-box"
          className="flex size-10 flex-none items-center justify-center rounded-lg border-2 font-display text-base font-bold min-[560px]:size-12"
          style={{
            backgroundColor: team.primaryColor,
            borderColor: team.secondaryColor,
            color: ink,
          }}
        >
          {team.abbreviation}
        </div>
      )}
      <div className={cn('min-w-0 flex-1', right && 'text-right')}>
        <div className="hidden truncate font-display text-xl font-semibold leading-tight tracking-wide text-broadcast-ink dark:text-white min-[560px]:block">
          {team.name.toUpperCase()}
        </div>
        {level !== undefined && (
          <span className={cn('mt-1 hidden min-[560px]:flex', right && 'justify-end')}>
            <AggressivenessChip
              side={right ? 'home' : 'away'}
              level={level.level}
              fixed={level.fixed}
            />
          </span>
        )}
        <div className={cn('mt-1 flex items-center gap-1.5', right && 'justify-end')}>
          {right && hasBall && ball}
          <span className="hidden items-center gap-1.5 min-[560px]:flex">
            {Array.from({ length: TIMEOUTS }, (_, i) => (
              <span
                key={i}
                data-testid="timeout-mark"
                data-used={i >= timeouts}
                className={cn(
                  'h-1 w-3.5 flex-none rounded-sm',
                  i < timeouts ? 'bg-broadcast-amber' : 'bg-broadcast-line'
                )}
              />
            ))}
          </span>
          {!right && hasBall && ball}
        </div>
      </div>
      <div
        data-testid="team-score"
        className="font-display text-[32px] font-semibold leading-none tabular-nums text-broadcast-ink min-[560px]:text-[44px]"
      >
        {score}
      </div>
    </div>
  );
}
