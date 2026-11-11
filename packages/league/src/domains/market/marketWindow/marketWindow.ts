import type { MarketWindow } from '@endzone/shared/types/market';

export function marketWindow(seasonStatus: string): MarketWindow {
  if (seasonStatus === 'playoffs') return 'closed';
  if (seasonStatus === 'regular') return 'in_season';
  return 'open';
}
