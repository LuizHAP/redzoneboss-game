import type { TradeInvalid } from '@endzone/shared/types/trade';

import type { TradeContext } from './tradeContext';
import { validateTrade } from '../../domains/trade/validateTrade/validateTrade';

export interface TradeRequest {
  teamId: string;
  give: string[];
  receive: string[];
}

// The window and the live games first, then the trade itself for both teams.
export function checkTrade(context: TradeContext, request: TradeRequest): TradeInvalid | null {
  if (context.window.state === 'closed') return { reason: 'window_closed' };
  if (context.live) return { reason: 'game_in_progress' };
  return validateTrade({
    coach: context.coach,
    otherTeamId: request.teamId,
    other: context.other,
    give: request.give,
    receive: request.receive,
    cap: context.cap,
  });
}
