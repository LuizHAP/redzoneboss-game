import type { RosterSummaryProps } from './types';

import { Card } from '@game/components/ui/card/card';

export function RosterSummary({ counts }: RosterSummaryProps) {
  const tiles = [
    { label: 'Active', value: counts.active, hint: `of ${counts.maxActive} allowed` },
    { label: 'Inactive', value: counts.inactive, hint: 'on the roster, not playing' },
    { label: 'Injured Reserve', value: counts.injuredReserve, hint: 'out with injuries' },
    {
      label: 'Practice Squad',
      value: counts.practiceSquad,
      hint: `of ${counts.maxPracticeSquad} allowed`,
    },
  ];
  return (
    <section
      aria-label="Roster summary"
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      data-tutorial-target="roster-overview"
    >
      {tiles.map((tile) => (
        <Card key={tile.label} className="flex flex-col gap-1 px-4 py-3.5">
          <span className="font-display text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">
            {tile.label}
          </span>
          <span className="font-display text-3xl font-bold leading-tight tabular-nums">
            {tile.value}
          </span>
          <span className="text-xs text-muted-foreground">{tile.hint}</span>
        </Card>
      ))}
    </section>
  );
}
