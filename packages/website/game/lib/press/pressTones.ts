import type { PressTone } from '@endzone/shared/types/press';

export const TONE_PILL_CLASS: Record<PressTone, string> = {
  confident: 'bg-red-600/15 text-red-600 dark:text-red-400',
  humble: 'bg-blue-600/15 text-blue-600 dark:text-blue-300',
  demanding: 'bg-amber-700/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-400',
  evasive: 'bg-gray-500/15 text-gray-600 dark:text-neutral-300',
};
