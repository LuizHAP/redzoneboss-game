import type { MarketPage } from '@endzone/shared/types/market';

import type { MarketTab } from '@/lib/analytics/eventProperties';

export interface MarketScreenProps {
  page: MarketPage;
  tab: MarketTab;
}
