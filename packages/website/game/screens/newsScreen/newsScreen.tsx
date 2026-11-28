import Link from 'next/link';

import { NewsCard } from './components/newsCard/newsCard';
import { NewsFilters } from './components/newsFilters/newsFilters';
import { NewsViewTracker } from './components/newsViewTracker/newsViewTracker';
import type { NewsScreenProps } from './types';

import { groupNewsByWeek } from '@game/lib/news/groupNewsByWeek';
import { newsAddress } from '@game/lib/news/newsAddress';
import { weekLabel } from '@game/lib/news/weekLabel';
import { gamePaths } from '@game/navigation/gamePaths';

function emptyText(type: NonNullable<NewsScreenProps['news']>['type']): string {
  if (type === 'playoffs') {
    return 'No news of this type yet. Playoff news starts when the playoff picture is set.';
  }
  if (type === null) return 'No news yet. It starts after the first week is played.';
  return 'No news of this type yet.';
}

export function NewsScreen({ news, source }: NewsScreenProps) {
  const items = news?.items ?? [];
  const type = news?.type ?? null;
  const groups = groupNewsByWeek(items);

  return (
    <div className="page" data-testid="news-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <NewsViewTracker source={source} count={items.length} />
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <Link href={gamePaths.dashboard} className="text-[13px] font-semibold text-primary">
              ← HQ
            </Link>
            <h1 className="mt-1 font-display text-3xl font-bold uppercase tracking-wide">
              League news
            </h1>
          </div>
          <span className="text-[13px] text-muted-foreground">
            {items.length} {items.length === 1 ? 'story' : 'stories'} · newest first
          </span>
        </div>

        <NewsFilters current={type} />

        {groups.map((group) => (
          <section
            key={group.week}
            aria-label={weekLabel(group.week)}
            className="flex flex-col gap-2"
          >
            <h2 className="mt-2 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {weekLabel(group.week)}
            </h2>
            <ul className="flex flex-col gap-2">
              {group.items.map((item) => (
                <NewsCard key={item.id} item={item} />
              ))}
            </ul>
          </section>
        ))}

        {items.length === 0 && (
          <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            {emptyText(type)}
          </p>
        )}

        {news?.hasMore === true && (
          <div className="flex justify-center pt-2">
            <Link
              href={newsAddress({ type, page: news.page + 1 })}
              scroll={false}
              className="inline-flex min-h-11 items-center rounded-md border px-5 text-sm font-semibold hover:bg-muted/40"
            >
              Show more
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
