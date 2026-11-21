import type { TradeWindow } from '@endzone/shared/types/trade';

import { TRADE_DEADLINE_WEEK } from '../tradeThresholds/tradeThresholds';

// The current week is the one being played: closing the deadline week moves it past the deadline.
export function tradeWindow(seasonStatus: string, currentWeek: number | null): TradeWindow {
  const deadlineWeek = TRADE_DEADLINE_WEEK;
  if (seasonStatus === 'playoffs') {
    return { state: 'closed', deadlineWeek, closesThisWeek: false, weeksLeft: null };
  }
  if (seasonStatus !== 'regular') {
    return { state: 'open', deadlineWeek, closesThisWeek: false, weeksLeft: null };
  }
  const week = Math.max(1, currentWeek ?? 1);
  const open = week <= deadlineWeek;
  return {
    state: open ? 'open' : 'closed',
    deadlineWeek,
    closesThisWeek: week === deadlineWeek,
    weeksLeft: open ? deadlineWeek - week + 1 : 0,
  };
}
