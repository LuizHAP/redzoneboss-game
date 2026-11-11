import { RANKING_BOARDS, type RankingBoardKind } from '@endzone/shared/types/ranking';
import Link from 'next/link';

import type { RankingTabsProps } from './types';

import { rankingAddress } from '@game/lib/ranking/rankingAddress';
import { cn } from '@game/lib/utils';

const LABELS: Record<RankingBoardKind, string> = {
  week: 'This week',
  season: 'Best season',
  career: 'Career',
};

export function RankingTabs({ current }: RankingTabsProps) {
  return (
    <nav aria-label="Ranking boards" className="flex flex-wrap gap-2">
      {RANKING_BOARDS.map((board) => {
        const selected = board === current;
        return (
          <Link
            key={board}
            href={rankingAddress(board)}
            aria-current={selected ? 'page' : undefined}
            className={cn(
              'inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-bold',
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
