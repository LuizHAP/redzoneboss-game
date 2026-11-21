import type { TradeProposalView } from '@endzone/shared/types/trade';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { OfferBanner } from '@game/lib/market/offerOutcome';
import { invalidBanner } from '@game/lib/market/tradeOutcome';
import { answerTradeProposal } from '@game/server/actions/trades/answerTradeProposal';

export function useProposalAnswer(coachName: string, cap: number) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [banner, setBanner] = useState<OfferBanner | null>(null);

  const answer = async (proposal: TradeProposalView, choice: 'accept' | 'decline') => {
    setBusy(proposal.proposalId);
    const result = await answerTradeProposal({ proposalId: proposal.proposalId, answer: choice });
    setBusy(null);
    if (!result.ok) {
      setBanner({
        tone: 'bad',
        title: 'Answer not sent',
        text: result.message ?? 'Something went wrong. Try again.',
      });
      return;
    }
    const data = result.data;
    if (data.answer === 'accepted') {
      setBanner({
        tone: 'good',
        title: 'Trade done',
        text: `${proposal.receive.name} joins the ${coachName}; ${proposal.give.name} goes to the ${proposal.team.shortName}. Contracts stay as they are.`,
      });
    } else if (data.answer === 'declined') {
      setBanner(null);
    } else {
      setBanner(
        invalidBanner(data, {
          coach: coachName,
          partner: proposal.team.shortName,
          teams: { [proposal.team.teamId]: proposal.team.shortName },
          given: [proposal.give.name],
          received: [proposal.receive.name],
          cap,
        })
      );
    }
    router.refresh();
  };

  return { busy, banner, answer };
}
