import type { PlayerNewsProps } from './types';

import { NewsLogos } from '@game/components/news/newsLogos/newsLogos';
import { Card } from '@game/components/ui/card/card';
import { NEWS_TYPE_LABELS } from '@game/lib/news/newsTypeLabels';
import { weekLabel } from '@game/lib/news/weekLabel';

export function PlayerNews({ news }: PlayerNewsProps) {
  if (news.length === 0) return null;
  return (
    <section aria-labelledby="player-news" className="flex flex-col gap-2">
      <h2
        id="player-news"
        className="mt-2 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground"
      >
        In the news
      </h2>
      <ul className="flex flex-col gap-2">
        {news.map((item) => (
          <li key={item.id}>
            <Card className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 px-4 py-3.5">
              <NewsLogos teams={item.teams} />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {NEWS_TYPE_LABELS[item.type]}
                </span>
                <h3 className="text-lg font-semibold leading-tight">{item.title}</h3>
                <p className="text-sm leading-snug text-muted-foreground">{item.body}</p>
              </div>
              <span className="whitespace-nowrap pt-0.5 text-xs text-muted-foreground">
                {weekLabel(item.week)}
              </span>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
