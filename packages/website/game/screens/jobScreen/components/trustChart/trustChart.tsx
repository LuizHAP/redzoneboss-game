import type { TrustChartProps } from './types';

import { METER_LABELS } from '@game/lib/job/jobLabels';

const WIDTH = 520;
const LEFT = 40;
const RIGHT = 500;
const TOP = 15;
const BOTTOM = 165;
const GRID = [100, 75, 50, 25, 0];

const SERIES = [
  { meter: 'owner', stroke: 'stroke-primary', dot: 'bg-primary' },
  { meter: 'fans', stroke: 'stroke-foreground', dot: 'bg-foreground' },
  { meter: 'lockerRoom', stroke: 'stroke-muted-foreground', dot: 'bg-muted-foreground' },
] as const;

function yOf(value: number): number {
  return BOTTOM - (value / 100) * (BOTTOM - TOP);
}

export function TrustChart({ history }: TrustChartProps) {
  const xOf = (index: number) =>
    history.length === 1
      ? (LEFT + RIGHT) / 2
      : LEFT + (index * (RIGHT - LEFT)) / (history.length - 1);

  return (
    <section aria-label="Trust by game" className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider">Trust by game</h2>
      {history.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          The chart starts after the first game of your team.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${WIDTH} 190`}
            width="100%"
            role="img"
            aria-label={`Owner, fans and locker room trust in each of the last ${history.length} games`}
            className="mt-2.5 block"
          >
            {GRID.map((value) => (
              <g key={value}>
                <line
                  x1={LEFT - 10}
                  x2={RIGHT + 10}
                  y1={yOf(value)}
                  y2={yOf(value)}
                  className="stroke-border"
                  strokeWidth={1}
                />
                <text x={0} y={yOf(value) + 4} fontSize={11} className="fill-muted-foreground">
                  {value}
                </text>
              </g>
            ))}
            {SERIES.map(({ meter, stroke }) => (
              <g key={meter} data-series={meter}>
                <polyline
                  points={history.map((row, i) => `${xOf(i)},${yOf(row.trust[meter])}`).join(' ')}
                  fill="none"
                  className={stroke}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {history.length === 1 && (
                  <circle
                    cx={xOf(0)}
                    cy={yOf(history[0]!.trust[meter])}
                    r={3}
                    className={stroke}
                    strokeWidth={3}
                  />
                )}
              </g>
            ))}
            {history.map((row, i) => (
              <text
                key={row.week}
                x={xOf(i)}
                y={186}
                fontSize={11}
                textAnchor="middle"
                className="fill-muted-foreground"
              >
                W{row.week}
              </text>
            ))}
          </svg>
          <ul className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
            {SERIES.map(({ meter, dot }) => (
              <li key={meter} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${dot}`} />
                {METER_LABELS[meter]}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
