import type { MarketFilters } from '@endzone/shared/types/market';

import type { MarketTab } from '@/lib/analytics/eventProperties';

export interface MarketTabsProps {
  tab: MarketTab;
  filters: MarketFilters;
}
