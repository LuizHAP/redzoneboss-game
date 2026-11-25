import Link from 'next/link';

import { LeaderRankCard } from './components/leaderRankCard/leaderRankCard';
import { PlayerHeader } from './components/playerHeader/playerHeader';
import { PlayerNews } from './components/playerNews/playerNews';
import { PlayerViewTracker } from './components/playerViewTracker/playerViewTracker';
import { StatBlockCard } from './components/statBlockCard/statBlockCard';
import type { PlayerScreenProps } from './types';

import { statBlocksOf, statHeadlineOf } from '@game/lib/players/playerStatBlocks';
import { gamePaths } from '@game/navigation/gamePaths';

export function PlayerScreen({ page, origin }: PlayerScreenProps) {
  const { player, team, stats, ranks, news, seasonYear } = page;
  const headline = stats ? statHeadlineOf(player.position, stats) : [];
  const blocks = stats ? statBlocksOf(player.position, stats) : [];

  return (
    <div className="page" data-testid="player-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <PlayerViewTracker source={origin.source} position={player.position} />
        <Link
          href={origin.backLink.href}
          className="inline-flex min-h-9 items-center self-start text-sm font-semibold text-primary"
        >
          {origin.backLink.label}
        </Link>
        <PlayerHeader player={player} team={team} headline={headline} />

        {stats === null && (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            No stats this season yet.
          </p>
        )}

        {ranks.length > 0 && (
          <section aria-labelledby="league-rank" className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="league-rank"
                className="mt-2 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground"
              >
                League rank · {seasonYear} Regular Season
              </h2>
              <Link
                href={gamePaths.standingsLeaders}
                className="text-[13px] font-semibold text-primary"
              >
                All league leaders →
              </Link>
            </div>
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-3">
              {ranks.map((rank) => (
                <LeaderRankCard key={rank.category} rank={rank} />
              ))}
            </ul>
          </section>
        )}

        {blocks.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4">
            {blocks.map((block) => (
              <StatBlockCard key={block.title} block={block} />
            ))}
          </div>
        )}

        <PlayerNews news={news} />
      </main>
    </div>
  );
}
