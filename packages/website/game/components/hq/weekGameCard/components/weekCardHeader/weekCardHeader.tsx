import type { WeekCardBadgeTone, WeekCardHeaderProps } from './types';

import { cn } from '@game/lib/utils';

const TONES: Record<WeekCardBadgeTone, string> = {
  primary: 'border-foreground/40 text-foreground',
  live: 'border-primary text-primary',
  muted: 'border-border text-muted-foreground',
  out: 'border-primary/60 text-primary',
};

export function WeekCardHeader({ title, subtitle, badge }: WeekCardHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-5 py-3">
      <div className="flex min-w-0 items-baseline gap-3">
        <h3 className="text-xl font-bold uppercase">{title}</h3>
        <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
      </div>
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 font-display text-xs font-semibold uppercase tracking-wider',
          TONES[badge.tone]
        )}
      >
        {badge.tone === 'live' && (
          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
        )}
        {badge.label}
      </span>
    </div>
  );
}
