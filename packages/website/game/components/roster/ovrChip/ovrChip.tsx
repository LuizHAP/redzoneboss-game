import type { OvrChipProps } from './types';

import { cn } from '@game/lib/utils';

const BANDS: Array<[number, string]> = [
  [90, 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400'],
  [80, 'bg-green-500/15 text-green-700 dark:text-green-400'],
  [70, 'bg-blue-500/15 text-blue-700 dark:text-blue-400'],
  [60, 'bg-orange-500/15 text-orange-700 dark:text-orange-400'],
  [0, 'bg-red-500/15 text-red-700 dark:text-red-400'],
];

export function ovrBandClass(rating: number): string {
  return (BANDS.find(([min]) => rating >= min) ?? BANDS[BANDS.length - 1]!)[1];
}

export function OvrChip({ rating, size = 'sm' }: OvrChipProps) {
  return (
    <span
      aria-label={`OVR ${rating}`}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded font-display font-bold tabular-nums',
        size === 'sm' ? 'h-6 min-w-[2.125rem] px-1.5 text-sm' : 'h-11 min-w-14 px-2 text-[28px]',
        ovrBandClass(rating)
      )}
    >
      {rating}
    </span>
  );
}
