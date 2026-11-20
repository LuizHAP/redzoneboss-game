import type { NeedBadgeProps } from './types';

import { NEED_CLASS, needBadgeText } from '@game/lib/rosterNeeds/rosterNeeds';
import { cn } from '@game/lib/utils';

export function NeedBadge({ need }: NeedBadgeProps) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        NEED_CLASS[need.kind]
      )}
    >
      {needBadgeText(need)}
    </span>
  );
}
