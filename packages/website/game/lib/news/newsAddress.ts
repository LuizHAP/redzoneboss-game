import type { NewsType } from '@endzone/shared/types/news';

import { gamePaths } from '@game/navigation/gamePaths';

interface NewsAddressOptions {
  type?: NewsType | null;
  page?: number;
}

export function newsAddress({ type = null, page = 1 }: NewsAddressOptions = {}): string {
  const params = new URLSearchParams();
  if (type !== null) params.set('type', type);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query === '' ? gamePaths.news : `${gamePaths.news}?${query}`;
}
