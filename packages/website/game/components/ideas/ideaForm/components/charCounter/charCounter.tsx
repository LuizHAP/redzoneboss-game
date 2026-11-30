import type { CharCounterProps } from './types';

import { cn } from '@game/lib/utils';

import { counterText } from '@/lib/ideas/ideaMessages';

export function CharCounter({ length, max }: CharCounterProps) {
  return (
    <span
      className={cn(
        'whitespace-nowrap text-xs',
        length > max ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'
      )}
    >
      {counterText(length, max)}
    </span>
  );
}
