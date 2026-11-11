import type { RankingChangeProps } from './types';

import { rankingChange } from '@game/lib/ranking/rankingChange';
import { cn } from '@game/lib/utils';

const TONE_CLASSES = {
  up: 'text-green-700 dark:text-green-400',
  down: 'text-red-700 dark:text-red-400',
  flat: 'text-muted-foreground',
} as const;

export function RankingChange({ change, className }: RankingChangeProps) {
  const view = rankingChange(change);
  return (
    <span className={cn('whitespace-nowrap font-semibold', TONE_CLASSES[view.tone], className)}>
      <span aria-hidden="true">{view.label}</span>
      <span className="sr-only">{view.spoken}</span>
    </span>
  );
}
