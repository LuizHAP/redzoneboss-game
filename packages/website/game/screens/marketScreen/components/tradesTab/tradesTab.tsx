import { TradeBuilder } from './components/tradeBuilder/tradeBuilder';
import { TradeDeadlineStrip } from './components/tradeDeadlineStrip/tradeDeadlineStrip';
import { TradeProposalList } from './components/tradeProposalList/tradeProposalList';
import type { TradesTabProps } from './types';

export function TradesTab({ page }: TradesTabProps) {
  return (
    <div className="flex flex-col gap-4">
      <TradeDeadlineStrip window={page.window} />
      <TradeProposalList page={page} />
      {/* The partner changes with the address, so a new team starts an empty trade. */}
      <TradeBuilder key={page.partner.teamId} page={page} />
    </div>
  );
}
