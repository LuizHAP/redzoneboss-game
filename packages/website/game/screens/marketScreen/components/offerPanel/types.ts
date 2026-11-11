import type { FreeAgentRow, MarketWindow } from '@endzone/shared/types/market';

export interface OfferTarget {
  agent: FreeAgentRow;
  space: number;
  payroll: number;
  cap: number;
  floor: number;
  window: MarketWindow;
}

export interface OfferPanelProps {
  target: OfferTarget | null;
  onClose: () => void;
}
