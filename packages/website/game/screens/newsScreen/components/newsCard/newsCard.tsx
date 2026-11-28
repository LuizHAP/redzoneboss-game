import type { NewsCardProps } from './types';
import { ImportanceBars } from '../importanceBars/importanceBars';
import { NewsTitle } from '../newsTitle/newsTitle';

import { NewsChip } from '@game/components/news/newsChip/newsChip';
import { NewsLogos } from '@game/components/news/newsLogos/newsLogos';
import { Card } from '@game/components/ui/card/card';
import { NEWS_TYPE_LABELS } from '@game/lib/news/newsTypeLabels';
import { weekLabel } from '@game/lib/news/weekLabel';

export function NewsCard({ item }: NewsCardProps) {
  return (
    <li>
      <Card className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 px-4 py-3.5">
        <NewsLogos teams={item.teams} />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {NEWS_TYPE_LABELS[item.type]}
            </span>
            {item.yours && <NewsChip kind="yours" />}
          </div>
          <h3 className="text-lg font-semibold leading-tight">
            <NewsTitle title={item.title} players={item.players} />
          </h3>
          <p className="text-sm leading-snug text-muted-foreground">{item.body}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5 pt-0.5">
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {weekLabel(item.week)}
          </span>
          <ImportanceBars importance={item.importance} />
        </div>
      </Card>
    </li>
  );
}
