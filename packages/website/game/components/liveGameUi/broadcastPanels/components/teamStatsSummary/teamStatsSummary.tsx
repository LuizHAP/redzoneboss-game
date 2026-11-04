import { Fragment } from 'react';

import type { TeamStatsSummaryProps } from '../../types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';

const TOTALS = [
  ['TOTAL YARDS', 'totalYards'],
  ['PASSING', 'passingYards'],
  ['RUSHING', 'rushingYards'],
  ['TURNOVERS', 'turnovers'],
] as const;

/** The game's four totals, the away team on the left and the home team on the right. */
export function TeamStatsSummary({
  homeTeam,
  awayTeam,
  homeStats,
  awayStats,
}: TeamStatsSummaryProps) {
  return (
    <section
      aria-label="Team stats"
      className="overflow-hidden rounded-lg border border-broadcast-line bg-broadcast-raised"
    >
      <h3 className="m-0 border-b border-broadcast-line px-4 py-3 font-display text-sm font-normal tracking-[0.1em] text-broadcast-ink">
        TEAM STATS
      </h3>
      <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-x-2.5 gap-y-1.5 px-4 py-3 tabular-nums text-broadcast-ink">
        <TeamLabel team={awayTeam} textClassName="font-display text-[13px]" />
        <span />
        <TeamLabel
          team={homeTeam}
          className="justify-end"
          textClassName="text-right font-display text-[13px]"
        />
        {TOTALS.map(([label, key]) => (
          <Fragment key={key}>
            <span data-testid={`away-${key}`} className="text-[15px] font-semibold">
              {awayStats?.[key] ?? 0}
            </span>
            <span className="text-center text-xs font-semibold tracking-[0.08em] text-broadcast-muted">
              {label}
            </span>
            <span data-testid={`home-${key}`} className="text-right text-[15px] font-semibold">
              {homeStats?.[key] ?? 0}
            </span>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
