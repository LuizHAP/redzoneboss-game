import type { NewsType } from '@endzone/shared/types/news';

import { gamePaths } from '@game/navigation/gamePaths';

interface NewsAddressOptions {
  type?: NewsType | null;
  page?: number;
  from?: 'central';
}

export function newsAddress({ type = null, page = 1, from }: NewsAddressOptions = {}): string {
  const params = new URLSearchParams();
  if (type !== null) params.set('type', type);
  if (page > 1) params.set('page', String(page));
  if (from !== undefined) params.set('from', from);
  const query = params.toString();
  return query === '' ? gamePaths.news : `${gamePaths.news}?${query}`;
}
