import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';
import { useEffect, useRef } from 'react';

import type { WeekSelectorProps } from './types';

import { Card } from '@game/components/ui/card/card';
import { cn } from '@game/lib/utils';

const ROUND_CHIPS = {
  wild_card: ['WC', 'Wild Card'],
  divisional: ['DIV', 'Divisional'],
  conference: ['CONF', 'Conference'],
  super_bowl: ['SB', 'Super Bowl'],
} as const;

export function WeekSelector({
  currentWeek,
  totalWeeks,
  regularWeeks,
  selectedWeek,
  onWeekChange,
}: WeekSelectorProps) {
  const chipsRef = useRef<HTMLDivElement>(null);
  const weeks = Array.from({ length: totalWeeks }, (_, index) => index + 1);

  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chip) return;
    row.scrollLeft = chip.offsetLeft - row.offsetLeft - (row.clientWidth - chip.clientWidth) / 2;
  }, [selectedWeek]);

  return (
    <Card className="flex flex-col gap-2.5 px-4 py-3" data-testid="week-selector">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider">Week</h3>
        {selectedWeek !== currentWeek && currentWeek > 0 ? (
          <button
            type="button"
            onClick={() => onWeekChange(currentWeek)}
            className="rounded text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Go to current week<span aria-hidden="true"> →</span>
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">Current week</span>
        )}
      </div>
      <div ref={chipsRef} className="flex gap-1.5 overflow-x-auto pb-0.5">
        {weeks.map((week) => {
          const round = roundOfWeek(regularWeeks, week);
          const selected = week === selectedWeek;
          return (
            <button
              key={week}
              type="button"
              aria-pressed={selected}
              title={round === null ? `Week ${week}` : ROUND_CHIPS[round][1]}
              onClick={() => onWeekChange(week)}
              className={cn(
                'inline-flex min-h-10 min-w-11 shrink-0 items-center justify-center rounded-md border px-2.5 font-display text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : week <= currentWeek
                    ? 'text-foreground hover:bg-muted'
                    : 'text-muted-foreground hover:bg-muted',
                !selected && week === currentWeek && 'border-primary'
              )}
            >
              {round === null ? week : ROUND_CHIPS[round][0]}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
