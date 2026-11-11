import type { RankingMeBannerProps } from './types';

import { rankLabel } from '@game/lib/job/rankLabel';
import { rankingChangeSentence } from '@game/lib/ranking/rankingChange';

export function RankingMeBanner({ row }: RankingMeBannerProps) {
  return (
    <section
      aria-label="Your position"
      data-testid="ranking-me"
      className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-lg border border-primary bg-primary/10 px-4 py-3"
    >
      <span className="text-xs font-bold uppercase tracking-wider text-primary">You</span>
      <span className="font-display text-[22px] font-bold">
        {rankLabel(row.position)} · {row.points} pts
      </span>
      <span className="text-[13px] text-muted-foreground">{rankingChangeSentence(row.change)}</span>
    </section>
  );
}
