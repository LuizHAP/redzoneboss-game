import { RANKING_BOARDS, type RankingBoardKind } from '@endzone/shared/types/ranking';
import Link from 'next/link';

import type { GroupBoardTabsProps } from './types';

import { cn } from '@game/lib/utils';
import { gamePaths } from '@game/navigation/gamePaths';

const LABELS: Record<RankingBoardKind, string> = {
  week: 'Semana',
  season: 'Melhor temporada',
  career: 'Carreira',
};

export function GroupBoardTabs({ groupId, current }: GroupBoardTabsProps) {
  return (
    <nav aria-label="Ranking do grupo" className="flex flex-wrap gap-2">
      {RANKING_BOARDS.map((board) => {
        const selected = board === current;
        return (
          <Link
            key={board}
            href={gamePaths.group(groupId, board)}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold',
              selected ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted/40'
            )}
          >
            {LABELS[board]}
          </Link>
        );
      })}
    </nav>
  );
}
