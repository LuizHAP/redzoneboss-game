import { MINIMUM_ACTIVE } from '@endzone/league/domains/market/marketThresholds/marketThresholds';
import { ROSTER_LIMITS } from '@endzone/shared/constants/app';

import type { TradeImpactTableProps } from './types';

import { formatMoney } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

const GRID = 'grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-2 px-3';

export function TradeImpactTable({ rows }: TradeImpactTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div
        className={cn(
          GRID,
          'bg-muted py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground'
        )}
      >
        <span>After the trade</span>
        <span className="text-right">Cap space</span>
        <span className="text-right">Payroll</span>
        <span className="text-right">Active</span>
      </div>
      {rows.map((row) => {
        const activeOff = row.active > ROSTER_LIMITS.ACTIVE_ROSTER || row.active < MINIMUM_ACTIVE;
        return (
          <div key={row.teamId} className={cn(GRID, 'border-t py-2 text-sm tabular-nums')}>
            <span className="font-semibold">{row.shortName}</span>
            <span
              className={cn(
                'text-right font-bold',
                row.space < 0
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-green-700 dark:text-green-400'
              )}
            >
              {formatMoney(row.space)}
            </span>
            <span className="text-right">{formatMoney(row.payroll)}</span>
            <span className={cn('text-right', activeOff && 'text-red-700 dark:text-red-400')}>
              {row.active} of {ROSTER_LIMITS.ACTIVE_ROSTER}
            </span>
          </div>
        );
      })}
    </div>
  );
}
