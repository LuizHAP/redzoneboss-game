import { RankingMeBanner } from './components/rankingMeBanner/rankingMeBanner';
import { RankingPodium } from './components/rankingPodium/rankingPodium';
import { RankingTable } from './components/rankingTable/rankingTable';
import { RankingTabs } from './components/rankingTabs/rankingTabs';
import { RankingViewTracker } from './components/rankingViewTracker/rankingViewTracker';
import type { RankingScreenProps } from './types';

import { rankingNote } from '@game/lib/ranking/rankingNote';

export function RankingScreen({ page, board, now }: RankingScreenProps) {
  const current = page.boards[board];
  const own = page.me?.[board] ?? null;
  const ownUserId = own?.userId ?? null;

  return (
    <div className="page" data-testid="ranking-page">
      <main className="page-content mx-auto flex w-full max-w-5xl flex-col gap-5">
        <RankingViewTracker board={board} signedIn={page.me !== null} />
        <div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide">Coach ranking</h1>
          <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">
            Every game earns points: a win is worth the most, and beating a stronger roster earns a
            bonus. Playoff games count double.
          </p>
        </div>

        <RankingTabs current={board} />
        <p className="text-[13px] text-muted-foreground">{rankingNote(current, new Date(now))}</p>

        {own !== null && <RankingMeBanner row={own} />}

        {current.rows.length === 0 ? (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            No coach has earned points yet. The ranking starts with the first game.
          </p>
        ) : (
          <>
            <RankingPodium rows={current.rows} ownUserId={ownUserId} />
            {current.rows.length > 3 && (
              <RankingTable rows={current.rows.slice(3)} ownUserId={ownUserId} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
