import { winPercentage } from '@endzone/league/domains/standings/winPercentage';

import type { ComparisonRowsProps } from './types';
import type { ComparisonStats } from '../../types';

import { pctLabel } from '@game/lib/career/pctLabel';
import { recordLabel } from '@game/lib/career/recordLabel';
import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';
import { differentialLabel } from '@game/lib/standings/pointDifferential';
import { cn } from '@game/lib/utils';

const EMPTY: ComparisonStats = {
  wins: 0,
  losses: 0,
  ties: 0,
  pointsFor: 0,
  pointsAgainst: 0,
  divisionRank: null,
  conferenceRank: null,
};

interface Row {
  label: string;
  values: [string, string];
  scores: [number, number];
  higherIsBetter: boolean;
}

function rowsOf(a: ComparisonStats, b: ComparisonStats): Row[] {
  const pct = (s: ComparisonStats) => winPercentage(s.wins, s.losses, s.ties);
  const diff = (s: ComparisonStats) => s.pointsFor - s.pointsAgainst;
  const rank = (s: ComparisonStats) =>
    s.divisionRank === null ? '-' : `${s.divisionRank}${getOrdinalSuffix(s.divisionRank)}`;
  return [
    {
      label: 'Record',
      values: [recordLabel(a), recordLabel(b)],
      scores: [a.wins, b.wins],
      higherIsBetter: true,
    },
    {
      label: 'PCT',
      values: [pctLabel(pct(a)), pctLabel(pct(b))],
      scores: [pct(a), pct(b)],
      higherIsBetter: true,
    },
    {
      label: 'Points for',
      values: [String(a.pointsFor), String(b.pointsFor)],
      scores: [a.pointsFor, b.pointsFor],
      higherIsBetter: true,
    },
    {
      label: 'Points against',
      values: [String(a.pointsAgainst), String(b.pointsAgainst)],
      scores: [a.pointsAgainst, b.pointsAgainst],
      higherIsBetter: false,
    },
    {
      label: 'Point differential',
      values: [differentialLabel(diff(a)), differentialLabel(diff(b))],
      scores: [diff(a), diff(b)],
      higherIsBetter: true,
    },
    {
      label: 'Division position',
      values: [rank(a), rank(b)],
      scores: [a.divisionRank ?? 999, b.divisionRank ?? 999],
      higherIsBetter: false,
    },
  ];
}

function better({ scores: [a, b], higherIsBetter }: Row): 'a' | 'b' | null {
  if (a === b) return null;
  return a > b === higherIsBetter ? 'a' : 'b';
}

const VALUE = 'm-0 font-display text-lg font-bold tabular-nums';

export function ComparisonRows({ stats1, stats2 }: ComparisonRowsProps) {
  return (
    <dl className="m-0">
      {rowsOf(stats1 ?? EMPTY, stats2 ?? EMPTY).map((row) => {
        const winner = better(row);
        return (
          <div
            key={row.label}
            className="grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-4 border-t px-4 first:border-t-0"
          >
            <dd className={cn(VALUE, winner === 'a' ? 'text-foreground' : 'text-muted-foreground')}>
              {row.values[0]}
            </dd>
            <dt className="min-w-[120px] text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:min-w-[140px]">
              {row.label}
            </dt>
            <dd
              className={cn(
                VALUE,
                'text-right',
                winner === 'b' ? 'text-foreground' : 'text-muted-foreground'
              )}
            >
              {row.values[1]}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
