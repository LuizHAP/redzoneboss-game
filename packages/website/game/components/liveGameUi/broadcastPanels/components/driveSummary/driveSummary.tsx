import type { DriveSummaryProps } from '../../types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { clockText } from '@game/lib/gamePlay/clockText';
import { useTeamMarkColor } from '@game/lib/teamColor/useTeamMarkColor';

/** The drive of the team with the ball: its plays, yards and time, under a bar in its color. */
export function DriveSummary({ team, drive }: DriveSummaryProps) {
  const markOf = useTeamMarkColor();
  const numbers = [
    ['PLAYS', drive.plays],
    ['YARDS', drive.yards],
    ['TIME', clockText(drive.seconds)],
  ] as const;

  return (
    <section
      aria-label="Drive"
      data-testid="drive-summary"
      className="rounded-lg border border-t-[3px] border-broadcast-line bg-broadcast-raised px-4 py-3.5"
      style={team ? { borderTopColor: markOf(team) } : undefined}
    >
      <h3 className="m-0 font-display text-sm font-normal tracking-[0.1em] text-broadcast-ink">
        {team ? (
          <span className="inline-flex items-center gap-1.5">
            <TeamLabel team={team} /> DRIVE
          </span>
        ) : (
          'DRIVE'
        )}
      </h3>
      <dl className="m-0 mt-2.5 grid grid-cols-3 gap-2">
        {numbers.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-semibold tracking-[0.08em] text-broadcast-muted">
              {label}
            </dt>
            <dd
              data-testid={`drive-${label.toLowerCase()}`}
              className="m-0 font-display text-[28px] font-semibold tabular-nums text-broadcast-ink"
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
