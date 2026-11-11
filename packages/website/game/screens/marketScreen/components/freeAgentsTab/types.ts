import type { MarketPage, FreeAgentRow } from '@endzone/shared/types/market';

export interface FreeAgentsTabProps {
  page: MarketPage;
  onOffer: (agent: FreeAgentRow) => void;
}
