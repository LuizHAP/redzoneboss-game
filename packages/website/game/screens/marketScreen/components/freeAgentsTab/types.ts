import type { MarketPage, FreeAgentRow } from '@endzone/shared/types/market';

export interface FreeAgentsTabProps {
  page: MarketPage;
  poolCount: number | null;
  onOffer: (agent: FreeAgentRow) => void;
}
