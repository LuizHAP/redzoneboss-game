import type { Database } from '@endzone/database/types';
import type { TradePartner, TradePlayerRow, TradeProposalView } from '@endzone/shared/types/trade';

import type { TradeContext, TradeNamedPlayer } from './tradeContext';
import { capHit, payrollOf } from '../../domains/trade/capHit/capHit';
import { readTeamPlayers } from '../../repositories/market/marketRows';
import { readPendingTrades } from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';

export function toPlayerRow(player: TradeNamedPlayer): TradePlayerRow {
  return {
    playerId: player.playerId,
    name: player.name,
    position: player.position,
    overall: player.overall,
    age: player.age,
    salary: player.salary,
    contractYears: player.contractYears,
    status: player.status,
    renewalSalary: player.renewalSalary,
  };
}

// The AI's waiting proposals with both players; one whose players left their teams is hidden,
// and the next trade or week close expires it.
export async function readProposalViews(
  db: Database,
  scope: MarketScope,
  context: Pick<TradeContext, 'coach' | 'cap'>,
  partners: TradePartner[]
): Promise<TradeProposalView[]> {
  const pending = await readPendingTrades(db, scope.careerId);
  const views: TradeProposalView[] = [];
  const payroll = payrollOf(context.coach.players, context.coach.payrollMode);
  for (const trade of pending) {
    const team = partners.find((partner) => partner.teamId === trade.teamId);
    const theirs = trade.players.find((p) => p.fromTeamId === trade.teamId);
    const ours = trade.players.find((p) => p.fromTeamId === scope.teamId);
    if (team === undefined || theirs === undefined || ours === undefined) continue;
    const roster = await readTeamPlayers(db, scope.careerId, trade.teamId);
    const receive = roster.find((p) => p.playerId === theirs.playerId);
    const give = context.coach.players.find((p) => p.playerId === ours.playerId);
    if (receive === undefined || give === undefined) continue;
    const incoming = { ...receive, renewalSalary: null };
    const after =
      payroll -
      capHit(give, context.coach.payrollMode) +
      capHit(incoming, context.coach.payrollMode);
    views.push({
      proposalId: trade.id,
      team,
      receive: toPlayerRow(incoming),
      give: toPlayerRow(give),
      capSpaceAfter: context.cap - after,
      expiresAfterWeek: trade.expiresAfterWeek,
    });
  }
  return views;
}
