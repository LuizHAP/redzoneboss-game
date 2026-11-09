import type { NewsChipProps } from './types';

import { cn } from '@game/lib/utils';

const CHIPS = {
  yours: { label: 'Your team', className: 'bg-primary/15 text-primary' },
  top: { label: 'Top story', className: 'bg-foreground text-background' },
} as const;

export function NewsChip({ kind }: NewsChipProps) {
  const { label, className } = CHIPS[kind];
  return (
    <span
      className={cn(
        'inline-block rounded-full px-2 py-px text-[11px] font-bold uppercase tracking-wide',
        className
      )}
    >
      {label}
    </span>
  );
}
