import type { TradePlayerRow, TradeProposalView } from '@endzone/shared/types/trade';

import type { TradeProposalListProps } from './types';
import { useProposalAnswer } from './useProposalAnswer';

import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { OfferBanner } from '@game/screens/marketScreen/components/offerPanel/components/offerBanner/offerBanner';

const SIDE_LABEL = 'text-[11px] font-bold uppercase tracking-wider';

function PlayerLine({ player }: { player: TradePlayerRow }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <OvrChip rating={player.overall} />
      <strong>{player.name}</strong>
      <span className="text-muted-foreground">
        {player.position} · {player.age} · {formatMoney(player.salary)} ·{' '}
        {formatYears(player.contractYears)}
      </span>
    </span>
  );
}

function expiry(proposal: TradeProposalView, deadlineWeek: number): string {
  if (proposal.expiresAfterWeek === null) return '';
  return proposal.expiresAfterWeek >= deadlineWeek
    ? 'Expires at the deadline'
    : `Expires after week ${proposal.expiresAfterWeek}`;
}

export function TradeProposalList({ page }: TradeProposalListProps) {
  const { busy, banner, answer } = useProposalAnswer(page.coach.shortName, page.cap);
  const { proposals, window } = page;
  const open = window.state === 'open';
  const coachSpace = page.cap - page.coach.payroll;
  return (
    <section aria-labelledby="offers-title" className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2
          id="offers-title"
          className="font-display text-sm font-semibold uppercase tracking-wider"
        >
          Offers from other teams
        </h2>
        <span className="text-[13px] text-muted-foreground">
          {proposals.length > 0
            ? `${proposals.length} waiting · one player for one`
            : open
              ? 'None waiting. Other teams make offers after a week is played.'
              : 'None waiting: offers expired at the deadline.'}
        </span>
      </div>
      {banner !== null && (
        <div className="px-4 pt-3">
          <OfferBanner banner={banner} />
        </div>
      )}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(520px,100%),1fr))]">
        {proposals.map((proposal) => (
          <article
            key={proposal.proposalId}
            aria-label={`Offer from the ${proposal.team.name}`}
            className="flex flex-col gap-2.5 border-t px-4 py-3.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-display text-base font-semibold uppercase">
                {proposal.team.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {expiry(proposal, window.deadlineWeek)}
              </span>
            </div>
            <div className="grid grid-cols-[64px_1fr] items-center gap-x-2.5 gap-y-1.5 text-sm">
              <span className={`${SIDE_LABEL} text-green-700 dark:text-green-400`}>You get</span>
              <PlayerLine player={proposal.receive} />
              <span className={`${SIDE_LABEL} text-red-700 dark:text-red-400`}>You give</span>
              <PlayerLine player={proposal.give} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-muted-foreground">
                Your cap space {formatMoney(coachSpace)} →{' '}
                <strong className="text-foreground">{formatMoney(proposal.capSpaceAfter)}</strong>
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="min-h-11"
                  disabled={busy !== null}
                  onClick={() => void answer(proposal, 'decline')}
                >
                  Decline
                </Button>
                <Button
                  className="min-h-11"
                  disabled={busy !== null || !open}
                  onClick={() => void answer(proposal, 'accept')}
                >
                  Accept trade
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
