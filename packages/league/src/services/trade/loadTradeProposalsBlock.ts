import type { Database } from '@endzone/database/types';
import type { TradeProposalsBlock } from '@endzone/shared/types/trade';

import { readProposalViews } from './readProposalViews';
import { readTradeContext } from './tradeContext';
import { readPendingTrades, readTradeTeams } from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';

export async function loadTradeProposalsBlock(
  db: Database,
  scope: MarketScope
): Promise<TradeProposalsBlock | null> {
  if ((await readPendingTrades(db, scope.careerId)).length === 0) return null;
  const [teams, context] = await Promise.all([
    readTradeTeams(db, scope.seasonId),
    readTradeContext(db, scope, scope.teamId),
  ]);
  if (context.window.state === 'closed') return null;
  const views = await readProposalViews(db, scope, context, teams);
  if (views.length === 0) return null;
  return {
    count: views.length,
    window: context.window,
    proposals: views.map(({ proposalId, team, receive, give, expiresAfterWeek }) => ({
      proposalId,
      teamName: team.name,
      receive: { name: receive.name, position: receive.position, overall: receive.overall },
      give: { name: give.name, position: give.position, overall: give.overall },
      expiresAfterWeek,
    })),
  };
}
