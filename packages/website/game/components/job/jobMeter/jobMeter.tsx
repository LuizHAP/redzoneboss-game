import type { JobMeterProps } from './types';

import { BAR_CLASS, TEXT_CLASS, deltaTone, meterTone, signed } from '@game/lib/job/jobTones';
import { cn } from '@game/lib/utils';

export function JobMeter({ label, value, delta, note }: JobMeterProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span className={cn('text-xs font-semibold', TEXT_CLASS[deltaTone(delta)])}>
          {signed(delta)}
          {' last game'}
        </span>
      </div>
      <div className="mt-1 font-display text-5xl font-bold leading-tight">{value}</div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn('h-full rounded-full', BAR_CLASS[meterTone(value)])}
          style={{ width: `${value}%` }}
        />
      </div>
      {note !== undefined && (
        <p className="mt-2.5 text-[13px] leading-snug text-muted-foreground">{note}</p>
      )}
    </div>
  );
}
