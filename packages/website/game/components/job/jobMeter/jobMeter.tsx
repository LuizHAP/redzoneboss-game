import type { JobMeterProps } from './types';

import { BAR_CLASS, TEXT_CLASS, deltaTone, meterTone, signed } from '@game/lib/job/jobTones';
import { cn } from '@game/lib/utils';

export function JobMeter({ label, value, delta, size, note }: JobMeterProps) {
  const large = size === 'large';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'text-xs uppercase tracking-wide text-muted-foreground',
            large ? 'font-bold' : 'font-semibold'
          )}
        >
          {label}
        </span>
        <span className={cn('text-xs font-semibold', TEXT_CLASS[deltaTone(delta)])}>
          {signed(delta)}
          {large && ' last game'}
        </span>
      </div>
      <div
        className={cn('font-display font-bold leading-tight', large ? 'mt-1 text-5xl' : 'text-3xl')}
      >
        {value}
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn('mt-1.5 overflow-hidden rounded-full bg-muted', large ? 'h-2' : 'h-1.5')}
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
