import type { CapCountersProps } from './types';

import { formatMoney } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

const LABEL =
  'font-display text-[13px] font-semibold uppercase tracking-wider text-muted-foreground';

export function CapCounters({ cap }: CapCountersProps) {
  const counters = [
    { label: 'Salary cap', value: formatMoney(cap.cap), hint: 'League rule', tone: '' },
    {
      label: 'Committed',
      value: formatMoney(cap.payroll),
      hint: 'Every salary on your roster',
      tone: '',
    },
    {
      label: 'Cap space',
      value: formatMoney(cap.space),
      hint: cap.space < 0 ? 'Over the cap' : 'Room to sign',
      tone: cap.space < 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400',
    },
    {
      label: 'Salary floor',
      value: formatMoney(cap.floor),
      hint:
        cap.belowFloorBy === null
          ? `${formatMoney(cap.payroll - cap.floor)} below your payroll`
          : `${formatMoney(cap.belowFloorBy)} short of the floor`,
      tone: '',
    },
  ];
  return (
    <section
      aria-label="Salary cap summary"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4"
    >
      {counters.map((counter) => (
        <div
          key={counter.label}
          className="flex flex-col gap-1 rounded-lg border bg-card px-4 py-3.5"
        >
          <span className={LABEL}>{counter.label}</span>
          <span
            className={cn(
              'font-display text-3xl font-bold leading-tight tabular-nums',
              counter.tone
            )}
          >
            {counter.value}
          </span>
          <span
            className={cn(
              'text-xs text-muted-foreground',
              counter.label === 'Salary floor' &&
                cap.belowFloorBy !== null &&
                'font-semibold text-amber-600 dark:text-amber-400'
            )}
          >
            {counter.hint}
          </span>
        </div>
      ))}
    </section>
  );
}
