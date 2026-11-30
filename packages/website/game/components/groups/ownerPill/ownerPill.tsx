import type { OwnerPillProps } from './types';

import { cn } from '@game/lib/utils';

export function OwnerPill({ small = false }: OwnerPillProps) {
  return (
    <span
      className={cn(
        'inline-block rounded-full bg-amber-500/10 font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400',
        small ? 'ml-2 px-2 py-px text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      )}
    >
      Dono
    </span>
  );
}
