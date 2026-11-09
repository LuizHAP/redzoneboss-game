'use client';

import { NEWS_TYPES } from '@endzone/shared/types/news';
import type { NewsType } from '@endzone/shared/types/news';
import Link from 'next/link';

import type { NewsFiltersProps } from './types';

import { newsAddress } from '@game/lib/news/newsAddress';
import { NEWS_FILTER_LABELS } from '@game/lib/news/newsTypeLabels';
import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

const CHIPS: Array<{ type: NewsType | null; label: string }> = [
  { type: null, label: 'All' },
  ...NEWS_TYPES.map((type) => ({ type, label: NEWS_FILTER_LABELS[type] })),
];

export function NewsFilters({ current }: NewsFiltersProps) {
  return (
    <nav aria-label="News type" className="flex flex-wrap gap-2">
      {CHIPS.map(({ type, label }) => {
        const pressed = type === current;
        return (
          <Link
            key={label}
            href={newsAddress({ type })}
            aria-current={pressed ? 'page' : undefined}
            onClick={() => trackEvent('news_filtered', { type: type ?? 'all' })}
            className={cn(
              'inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold',
              pressed ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted/40'
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
