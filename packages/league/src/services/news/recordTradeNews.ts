import type { Database } from '@endzone/database/types';

import { tradeNews } from '../../domains/news/marketNews/tradeNews/tradeNews';
import { weekOfMove } from '../../domains/news/marketNews/weekOfMove/weekOfMove';
import { loadTeamNames } from '../../repositories/news/loadNewsNames';
import { insertNews } from '../../repositories/news/newsRows';
import type { MarketScope } from '../market/marketContext';
import type { TradeContext, TradeNamedPlayer } from '../trade/tradeContext';

function toFacts(players: TradeNamedPlayer[]) {
  return players.map(({ playerId, name, position, overall }) => ({
    playerId,
    name,
    position,
    overall,
  }));
}

export async function recordTradeNews(
  tx: Database,
  scope: MarketScope,
  input: {
    tradeId: string;
    context: TradeContext;
    given: TradeNamedPlayer[];
    received: TradeNamedPlayer[];
  }
): Promise<void> {
  const { context } = input;
  const week = weekOfMove({ status: context.seasonStatus, currentWeek: context.week });
  const news = tradeNews({
    seasonId: scope.seasonId,
    week,
    tradeId: input.tradeId,
    coachTeamId: scope.teamId,
    otherTeamId: context.other!.teamId,
    coach: { teamId: scope.teamId, received: toFacts(input.received) },
    other: { teamId: context.other!.teamId, received: toFacts(input.given) },
    teams: await loadTeamNames(tx),
  });
  if (news) await insertNews(tx, scope.seasonId, week, [news]);
}
