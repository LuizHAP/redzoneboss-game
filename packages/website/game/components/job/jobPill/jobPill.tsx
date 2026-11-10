import type { JobPillProps } from './types';

import { PILL_CLASS } from '@game/lib/job/jobTones';
import { cn } from '@game/lib/utils';

export function JobPill({ tone, children }: JobPillProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        PILL_CLASS[tone]
      )}
    >
      {children}
    </span>
  );
}
