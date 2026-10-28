import type { PlayerDetailsSectionsProps } from './types';

import { formatHeight } from '@game/lib/roster/formatPlayer';

const money = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
const years = (n: number) => `${n} year${n === 1 ? '' : 's'}`;

export function PlayerDetailsSections({ player }: PlayerDetailsSectionsProps) {
  const sections = [
    {
      title: 'Physical Attributes',
      rows: [
        ['Height', formatHeight(player.height)],
        ['Weight', `${player.weight} lbs`],
        ['Age', `${player.age} years`],
      ],
    },
    {
      title: 'Contract Details',
      rows: [
        ['Salary', money(player.salary)],
        ['Contract Length', years(player.contractYears)],
        ['Total Value', money(player.salary * player.contractYears)],
      ],
    },
    {
      title: 'Background',
      rows: [
        ['Experience', years(player.experience)],
        ['College', player.college],
      ],
    },
    {
      title: 'Roster Position',
      rows: [
        ['Starter', player.isStarter ? 'Yes' : 'No'],
        ['Depth Chart', `#${player.depthChartPosition}`],
      ],
    },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {sections.map((section) => (
        <div key={section.title} className="overflow-hidden rounded-lg border">
          <h3 className="border-b px-3.5 py-2.5 font-display text-[13px] font-semibold uppercase tracking-wider">
            {section.title}
          </h3>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 px-3.5 pb-2.5 pt-1.5 text-sm">
            {section.rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="truncate text-right font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
