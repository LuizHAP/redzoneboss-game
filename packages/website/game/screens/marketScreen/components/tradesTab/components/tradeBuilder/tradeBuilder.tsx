import { useRouter } from 'next/navigation';

import type { TradeBuilderProps } from './types';
import { useTradeBuilder } from '../../useTradeBuilder';
import { RosterChecklist } from '../rosterChecklist/rosterChecklist';
import { TradeImpactTable } from '../tradeImpactTable/tradeImpactTable';

import { Button } from '@game/components/ui/button/button';
import { marketAddress } from '@game/lib/market/marketAddress';
import { OfferBanner } from '@game/screens/marketScreen/components/offerPanel/components/offerBanner/offerBanner';

const SELECT =
  'min-h-11 min-w-[240px] rounded-md border border-input bg-background px-2.5 text-sm text-foreground';

export function TradeBuilder({ page }: TradeBuilderProps) {
  const router = useRouter();
  const trade = useTradeBuilder(page);
  const { coach, partner } = page;
  const summary = trade.preview.empty
    ? 'Pick at least one player on each side.'
    : `You give ${trade.give.length}, you get ${trade.receive.length}. The ${partner.shortName} answer at once.`;

  return (
    <section aria-labelledby="build-title" className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b px-4 py-3">
        <h2
          id="build-title"
          className="font-display text-sm font-semibold uppercase tracking-wider"
        >
          Propose a trade
        </h2>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
          Trade with
          <select
            className={SELECT}
            value={partner.teamId}
            onChange={(event) =>
              router.push(marketAddress('trades', undefined, event.target.value), {
                scroll: false,
              })
            }
          >
            {page.partners.map((team) => (
              <option key={team.teamId} value={team.teamId}>
                {team.name} · {team.record}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))]">
        <RosterChecklist
          title={`You give · ${coach.name}`}
          tone="give"
          players={coach.players}
          selected={trade.give}
          onToggle={trade.toggleGive}
          idPrefix="give"
        />
        <RosterChecklist
          title={`You get · ${partner.name}`}
          tone="get"
          players={partner.players}
          selected={trade.receive}
          onToggle={trade.toggleReceive}
          idPrefix="get"
        />
      </div>
      <div className="flex flex-col gap-3.5 border-t p-4">
        <TradeImpactTable rows={[trade.preview.coach, trade.preview.partner]} />
        {trade.banner !== null && <OfferBanner banner={trade.banner} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] text-muted-foreground">{summary}</span>
          <div className="flex gap-2">
            <Button variant="outline" className="min-h-11" onClick={trade.clear}>
              Clear
            </Button>
            <Button
              className="min-h-11"
              disabled={!trade.canSend}
              onClick={() => void trade.send()}
            >
              {trade.sending ? 'Sending…' : 'Send trade'}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
