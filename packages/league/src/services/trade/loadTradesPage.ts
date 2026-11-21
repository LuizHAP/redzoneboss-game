import type { Database } from '@endzone/database/types';
import type { TradePartner, TradesPage, TradeTeamSide } from '@endzone/shared/types/trade';

import { readProposalViews, toPlayerRow } from './readProposalViews';
import { readTradeContext, type TradeContext } from './tradeContext';
import { payrollOf } from '../../domains/trade/capHit/capHit';
import { readTradeTeams } from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';

function toSide(team: TradePartner, side: NonNullable<TradeContext['other']>): TradeTeamSide {
  return {
    ...team,
    payrollMode: side.payrollMode,
    payroll: payrollOf(side.players, side.payrollMode),
    activeCount: side.players.filter((p) => p.status === 'active').length,
    practiceSquadCount: side.players.filter((p) => p.status === 'practice_squad').length,
    players: side.players
      .sort((a, b) => b.overall - a.overall || a.playerId.localeCompare(b.playerId))
      .map(toPlayerRow),
  };
}

export async function loadTradesPage(
  db: Database,
  scope: MarketScope,
  partnerTeamId: string | null
): Promise<TradesPage> {
  const teams = await readTradeTeams(db, scope.seasonId);
  const own = teams.find((team) => team.teamId === scope.teamId)!;
  const partners = teams.filter((team) => team.teamId !== scope.teamId);
  const partner = partners.find((team) => team.teamId === partnerTeamId) ?? partners[0]!;
  const context = await readTradeContext(db, scope, partner.teamId);
  return {
    window: context.window,
    cap: context.cap,
    coach: toSide(own, context.coach),
    partner: toSide(partner, context.other!),
    partners,
    proposals: await readProposalViews(db, scope, context, partners),
  };
}
