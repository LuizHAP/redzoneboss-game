'use client';

import Link from 'next/link';

import type { NewsBlockItemProps } from './types';

import { NewsChip } from '@game/components/news/newsChip/newsChip';
import { NewsLogos } from '@game/components/news/newsLogos/newsLogos';
import { newsAddress } from '@game/lib/news/newsAddress';
import { NEWS_TYPE_LABELS } from '@game/lib/news/newsTypeLabels';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function NewsBlockItem({ item }: NewsBlockItemProps) {
  return (
    <li className="border-t first:border-t-0">
      <Link
        href={newsAddress({ from: 'central' })}
        onClick={() =>
          trackEvent('news_item_opened', { type: item.type, importance: item.importance })
        }
        className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 px-4 py-3 hover:bg-muted/40"
      >
        <NewsLogos teams={item.teams} />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {NEWS_TYPE_LABELS[item.type]}
            </span>
            {item.importance === 3 && <NewsChip kind="top" />}
            {item.yours && <NewsChip kind="yours" />}
            <span className="ml-auto whitespace-nowrap text-xs text-muted-foreground">
              Week {item.week}
            </span>
          </span>
          <span className="font-display text-base font-semibold leading-tight">{item.title}</span>
          <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">
            {item.body}
          </span>
        </span>
      </Link>
    </li>
  );
}
