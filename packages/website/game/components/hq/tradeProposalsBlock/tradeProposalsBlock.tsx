import type { TradeProposalsBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { marketAddress } from '@game/lib/market/marketAddress';

function deadlineText(weeksLeft: number | null, deadlineWeek: number): string {
  const base = `Trade deadline: end of week ${deadlineWeek}`;
  if (weeksLeft === null) return base;
  return `${base} · ${weeksLeft} ${weeksLeft === 1 ? 'week' : 'weeks'} left.`;
}

export function TradeProposalsBlock({ trades }: TradeProposalsBlockProps) {
  return (
    <HqBlock
      title="Trade offers"
      headerAction={
        <div className="flex items-center gap-3">
          <JobPill tone="mid">{trades.count} waiting</JobPill>
          <HqLink
            to={marketAddress('trades')}
            label="Open trades"
            feature="central.trade_proposals"
          />
        </div>
      }
      bodyClassName="p-0"
    >
      <ul className="m-0 list-none p-0">
        {trades.proposals.map((proposal) => (
          <li
            key={proposal.proposalId}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t px-4 py-3 text-sm first:border-t-0"
          >
            <span className="min-w-[90px] font-display text-[15px] font-semibold uppercase">
              {proposal.teamName}
            </span>
            <span>
              <span className="font-bold text-green-700 dark:text-green-400">Get</span>{' '}
              {proposal.receive.name} · {proposal.receive.position} · {proposal.receive.overall}
            </span>
            <span>
              <span className="font-bold text-red-700 dark:text-red-400">Give</span>{' '}
              {proposal.give.name} · {proposal.give.position} · {proposal.give.overall}
            </span>
            {proposal.expiresAfterWeek !== null && (
              <span className="ml-auto text-xs text-muted-foreground">
                Expires after week {proposal.expiresAfterWeek}
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="border-t px-4 py-3 text-[13px] text-muted-foreground">
        {deadlineText(trades.window.weeksLeft, trades.window.deadlineWeek)}
      </div>
    </HqBlock>
  );
}
