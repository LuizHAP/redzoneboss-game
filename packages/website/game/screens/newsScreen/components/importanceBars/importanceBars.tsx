import type { ImportanceBarsProps } from './types';

import { cn } from '@game/lib/utils';

export function ImportanceBars({ importance }: ImportanceBarsProps) {
  return (
    <span role="img" aria-label={`Importance ${importance} of 3`} className="inline-flex gap-[3px]">
      {[1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={cn('h-1 w-3.5 rounded-sm', bar <= importance ? 'bg-foreground' : 'bg-border')}
        />
      ))}
    </span>
  );
}
