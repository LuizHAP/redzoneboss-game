import { NEWS_TYPES } from '@endzone/shared/types/news';
import type { NewsType } from '@endzone/shared/types/news';

import type { NewsViewSource } from '@/lib/analytics/eventProperties';

export const MAX_NEWS_PAGE = 50;

type Raw = string | string[] | undefined;

export interface NewsQuery {
  type: NewsType | null;
  page: number;
  source: NewsViewSource;
}

function first(value: Raw): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function readNewsQuery(params: Record<string, Raw>): NewsQuery {
  const type = first(params.type);
  const page = Number(first(params.page));
  return {
    type: NEWS_TYPES.find((known) => known === type) ?? null,
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_NEWS_PAGE) : 1,
    source: first(params.from) === 'central' ? 'central' : 'menu',
  };
}
