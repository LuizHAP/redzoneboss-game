import type { MarketFilters } from '@endzone/shared/types/market';

import { gamePaths } from '@game/navigation/gamePaths';

import type { MarketTab } from '@/lib/analytics/eventProperties';

export function marketAddress(
  tab: MarketTab,
  filters?: MarketFilters,
  partner?: string | null
): string {
  const params = new URLSearchParams();
  if (tab !== 'cap') params.set('tab', tab);
  if (tab === 'free_agents' && filters !== undefined) {
    if (filters.position !== null) params.set('position', filters.position);
    if (filters.minOverall > 0) params.set('minOverall', String(filters.minOverall));
    if (filters.maxAge !== null) params.set('maxAge', String(filters.maxAge));
    if (filters.view === 'recommended') params.set('view', 'recommended');
  }
  if (tab === 'trades' && partner != null) params.set('team', partner);
  const query = params.toString();
  return query === '' ? gamePaths.market : `${gamePaths.market}?${query}`;
}
