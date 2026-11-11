import type { HubRoster } from '@endzone/shared/types/hub';
import type { MarketBlock } from '@endzone/shared/types/market';

export interface MarketBlockProps {
  market: MarketBlock;
  roster: Pick<HubRoster, 'salaryCap' | 'salaryFloor'>;
}
