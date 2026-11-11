import type { PayrollSectionProps } from './types';

import { formatMoney } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

export function PayrollSection({ cap }: PayrollSectionProps) {
  const used = cap.cap > 0 ? (cap.payroll / cap.cap) * 100 : 100;
  const floorAt = cap.cap > 0 ? Math.min(cap.floor / cap.cap, 1) * 100 : 0;
  const over = cap.space < 0;

  return (
    <section
      aria-labelledby="payroll-title"
      className="flex flex-col gap-3 rounded-lg border bg-card p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="payroll-title"
          className="font-display text-sm font-semibold uppercase tracking-wider"
        >
          Payroll
        </h2>
        <span className="text-[13px] text-muted-foreground">
          {used.toFixed(1)}% of the cap used ·{' '}
          {cap.belowFloorBy === null ? 'above the floor' : 'below the floor'}
        </span>
      </div>
      <div className="relative h-3.5 rounded-full bg-muted">
        <div
          className={cn('h-full rounded-full', over ? 'bg-red-500' : 'bg-primary')}
          style={{ width: `${Math.min(used, 100)}%` }}
        />
        <div
          className="absolute -bottom-1 -top-1 w-0.5 bg-foreground"
          style={{ left: `${floorAt}%` }}
        />
      </div>
      <div className="relative h-[18px] text-xs text-muted-foreground">
        <span className="absolute left-0">$0</span>
        <span
          className="absolute -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${floorAt}%` }}
        >
          Floor {formatMoney(cap.floor)}
        </span>
        <span className="absolute right-0">Cap {formatMoney(cap.cap)}</span>
      </div>
    </section>
  );
}
