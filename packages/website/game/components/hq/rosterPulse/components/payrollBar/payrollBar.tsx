import type { PayrollBarProps } from './types';

import { cn } from '@game/lib/utils';

// One decimal: the app's formatSalary prints two, and other screens rely on it.
function millions(dollars: number): string {
  return `$${(dollars / 1_000_000).toFixed(1)}M`;
}

export function PayrollBar({ payroll, salaryCap }: PayrollBarProps) {
  const isOver = payroll > salaryCap;
  const share = salaryCap > 0 ? Math.min(payroll / salaryCap, 1) * 100 : 100;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Payroll
        </span>
        <span className="text-xs">
          <span className="font-semibold">{millions(payroll)}</span>{' '}
          <span className="text-muted-foreground">{`/ ${millions(salaryCap)} cap`}</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div
          className={cn('h-full rounded-full', isOver ? 'bg-red-500' : 'bg-primary')}
          style={{ width: `${share}%` }}
        />
      </div>
      <p
        className={cn(
          'text-xs',
          isOver ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
        )}
      >
        {isOver
          ? `${millions(payroll - salaryCap)} over the cap`
          : `${millions(salaryCap - payroll)} cap space`}
      </p>
    </div>
  );
}
