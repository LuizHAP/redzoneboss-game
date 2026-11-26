import type { DecisionTone } from '@game/lib/career/decisionRows/types';

export const TONE_DOT: Record<DecisionTone, string> = {
  bad: 'bg-red-600',
  mid: 'bg-amber-500',
};

export const ROW_CLASS =
  'flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-1.5 text-sm first:border-t-0';
