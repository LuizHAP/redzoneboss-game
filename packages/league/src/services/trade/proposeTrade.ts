import type { Database } from '@endzone/database/types';
import type { TradeResult } from '@endzone/shared/types/trade';

import { applyTrade } from './applyTrade';
import { checkTrade, type TradeRequest } from './checkTrade';
import { readTradeContext } from './tradeContext';
import { answerFor } from '../../domains/trade/tradeAnswer/tradeAnswer';
import { lockCareer } from '../../repositories/market/marketRows';
import type { MarketScope } from '../market/marketContext';

export async function proposeTrade(
  db: Database,
  scope: MarketScope,
  request: TradeRequest
): Promise<TradeResult> {
  return db.transaction(async (tx) => {
    await lockCareer(tx, scope.careerId);
    const context = await readTradeContext(tx, scope, request.teamId);
    const invalid = checkTrade(context, request);
    if (invalid !== null) return { accepted: false, ...invalid };
    const other = context.other!;
    const answer = answerFor(
      other.players,
      context.coach.players.filter((p) => request.give.includes(p.playerId)),
      other.players.filter((p) => request.receive.includes(p.playerId)),
      context.minimumSalary
    );
    if (!answer.accepts) return { accepted: false, reason: 'refused', gap: answer.gap };
    await applyTrade(tx, scope, context, { give: request.give, receive: request.receive });
    return { accepted: true };
  });
}
