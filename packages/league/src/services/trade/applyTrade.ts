import type { Database } from '@endzone/database/types';

import type { NamedTradeSide, TradeContext } from './tradeContext';
import { refillStarters } from '../../domains/trade/refillStarters/refillStarters';
import { rosterAfterTrade } from '../../domains/trade/rosterAfterTrade/rosterAfterTrade';
import {
  insertTrade,
  movePlayers,
  readPendingTrades,
  setStarters,
  setTradeStatus,
} from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';
import { recordTradeNews } from '../news/recordTradeNews';

export interface TradeDeal {
  give: string[];
  receive: string[];
  /** The AI proposal being accepted; a coach's trade is saved as a new row */
  proposalId?: string;
}

function pick(side: NamedTradeSide, ids: string[]) {
  return side.players.filter((player) => ids.includes(player.playerId));
}

// Moves the players with their contracts, refills both starting lineups, records the trade and
// drops every waiting proposal that named a moved player. Runs inside the caller's transaction.
export async function applyTrade(
  tx: Database,
  scope: MarketScope,
  context: TradeContext,
  deal: TradeDeal
): Promise<void> {
  const other = context.other!;
  const given = pick(context.coach, deal.give);
  const received = pick(other, deal.receive);
  const coachAfter = rosterAfterTrade(context.coach.players, deal.give, received);
  const otherAfter = rosterAfterTrade(other.players, deal.receive, given);
  await movePlayers(tx, scope.careerId, [
    ...coachAfter.placements.map((p) => ({ ...p, teamId: scope.teamId })),
    ...otherAfter.placements.map((p) => ({ ...p, teamId: other.teamId })),
  ]);
  await setStarters(tx, scope.careerId, [
    ...refillStarters(
      coachAfter.players,
      given.filter((p) => p.isStarter),
      deal.receive
    ),
    ...refillStarters(
      otherAfter.players,
      received.filter((p) => p.isStarter),
      deal.give
    ),
  ]);
  let tradeId = deal.proposalId;
  if (tradeId !== undefined) {
    await setTradeStatus(tx, [tradeId], 'accepted');
  } else {
    tradeId = await insertTrade(tx, {
      careerId: scope.careerId,
      seasonId: scope.seasonId,
      week: context.week,
      teamId: other.teamId,
      proposedBy: 'coach',
      status: 'accepted',
      expiresAfterWeek: null,
      players: [
        ...deal.give.map((playerId) => ({ playerId, fromTeamId: scope.teamId })),
        ...deal.receive.map((playerId) => ({ playerId, fromTeamId: other.teamId })),
      ],
    });
  }
  await recordTradeNews(tx, scope, { tradeId, context, given, received });
  const moved = [...deal.give, ...deal.receive];
  const stale = (await readPendingTrades(tx, scope.careerId)).filter(
    (trade) => trade.id !== deal.proposalId && trade.players.some((p) => moved.includes(p.playerId))
  );
  await setTradeStatus(
    tx,
    stale.map((trade) => trade.id),
    'expired'
  );
}
