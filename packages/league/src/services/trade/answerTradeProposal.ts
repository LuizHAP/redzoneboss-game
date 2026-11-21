import type { Database } from '@endzone/database/types';
import type { ProposalAnswerResult } from '@endzone/shared/types/trade';

import { applyTrade } from './applyTrade';
import { checkTrade } from './checkTrade';
import { readTradeContext } from './tradeContext';
import { lockCareer } from '../../repositories/market/marketRows';
import { readTradeById, setTradeStatus } from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';

// The AI already agreed, so accepting runs the checks again but not the value.
export async function answerTradeProposal(
  db: Database,
  scope: MarketScope,
  proposalId: string,
  answer: 'accept' | 'decline'
): Promise<ProposalAnswerResult> {
  return db.transaction(async (tx) => {
    await lockCareer(tx, scope.careerId);
    const proposal = await readTradeById(tx, scope.careerId, proposalId);
    if (proposal === null) return { answer: 'invalid', reason: 'not_pending' };
    if (answer === 'decline') {
      await setTradeStatus(tx, [proposal.id], 'declined');
      return { answer: 'declined' };
    }
    const request = {
      teamId: proposal.teamId,
      give: proposal.players.filter((p) => p.fromTeamId === scope.teamId).map((p) => p.playerId),
      receive: proposal.players
        .filter((p) => p.fromTeamId === proposal.teamId)
        .map((p) => p.playerId),
    };
    const context = await readTradeContext(tx, scope, proposal.teamId);
    const invalid = checkTrade(context, request);
    if (invalid !== null) {
      await setTradeStatus(tx, [proposal.id], 'declined');
      return { answer: 'invalid', ...invalid };
    }
    await applyTrade(tx, scope, context, { ...request, proposalId: proposal.id });
    return { answer: 'accepted' };
  });
}
