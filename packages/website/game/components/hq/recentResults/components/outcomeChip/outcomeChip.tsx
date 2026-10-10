import type { OutcomeChipProps } from './types';

import { cn } from '@game/lib/utils';

const OUTCOME_CLASSES = {
  W: 'bg-green-500/15 text-green-600 dark:text-green-400',
  L: 'bg-red-500/15 text-red-600 dark:text-red-400',
  T: 'bg-muted text-muted-foreground',
} as const;

export function OutcomeChip({ outcome, size = 'sm' }: OutcomeChipProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded font-display font-bold',
        size === 'sm' ? 'h-6 w-6 text-xs' : 'h-10 w-10 text-xl',
        OUTCOME_CLASSES[outcome]
      )}
    >
      {outcome}
    </span>
  );
}
