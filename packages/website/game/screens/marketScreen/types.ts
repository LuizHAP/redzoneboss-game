import type { MarketPage } from '@endzone/shared/types/market';
import type { TradesPage } from '@endzone/shared/types/trade';

import type { MarketTab } from '@/lib/analytics/eventProperties';

export interface MarketScreenProps {
  page: MarketPage;
  tab: MarketTab;
  /** Loaded only for the Trades tab */
  trades?: TradesPage | null;
  poolCount: number | null;
}
