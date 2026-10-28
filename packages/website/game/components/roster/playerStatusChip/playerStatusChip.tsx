import type { PlayerStatusChipProps } from './types';

import { statusLabel } from '@game/lib/roster/formatPlayer';
import { cn } from '@game/lib/utils';

const TONES: Partial<Record<PlayerStatusChipProps['status'], string>> = {
  active: 'bg-green-500/10 text-green-700 dark:text-green-400',
  injured_reserve: 'bg-red-500/10 text-red-700 dark:text-red-400',
  practice_squad: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
};

export function PlayerStatusChip({ status }: PlayerStatusChipProps) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold',
        TONES[status] ?? 'bg-muted text-muted-foreground'
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
