import type { PressTonePillProps } from './types';

import { TONE_LABELS } from '@game/lib/press/pressLabels';
import { TONE_PILL_CLASS } from '@game/lib/press/pressTones';
import { cn } from '@game/lib/utils';

export function PressTonePill({ tone }: PressTonePillProps) {
  return (
    <span
      className={cn(
        'inline-block w-fit rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
        TONE_PILL_CLASS[tone]
      )}
    >
      {TONE_LABELS[tone]}
    </span>
  );
}
