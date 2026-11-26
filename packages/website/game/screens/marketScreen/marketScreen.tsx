'use client';

import type { FreeAgentRow } from '@endzone/shared/types/market';
import { useState } from 'react';

import { CapTab } from './components/capTab/capTab';
import { FreeAgentsTab } from './components/freeAgentsTab/freeAgentsTab';
import { MarketHeader } from './components/marketHeader/marketHeader';
import { MarketTabs } from './components/marketTabs/marketTabs';
import { MarketViewTracker } from './components/marketViewTracker/marketViewTracker';
import { OfferPanel } from './components/offerPanel/offerPanel';
import type { OfferTarget } from './components/offerPanel/types';
import { TradesTab } from './components/tradesTab/tradesTab';
import { WeekOneRosterBox } from './components/weekOneRosterBox/weekOneRosterBox';
import type { MarketScreenProps } from './types';

export function MarketScreen({ page, tab, trades, poolCount }: MarketScreenProps) {
  const [target, setTarget] = useState<OfferTarget | null>(null);
  const { cap, window, filters } = page;

  const openOffer = (agent: FreeAgentRow) =>
    setTarget({
      agent,
      space: cap.space,
      payroll: cap.payroll,
      cap: cap.cap,
      floor: cap.floor,
      window,
    });

  return (
    <div className="page" data-testid="market-page">
      <main className="page-content mx-auto flex w-full max-w-7xl flex-col gap-4">
        <MarketViewTracker tab={tab} />
        <MarketHeader window={window} />
        {page.weekOne !== null && (
          <WeekOneRosterBox weekOne={page.weekOne} needs={page.needs} filters={filters} />
        )}
        <MarketTabs tab={tab} filters={filters} />
        {tab === 'cap' && <CapTab cap={cap} />}
        {tab === 'free_agents' && (
          <FreeAgentsTab page={page} poolCount={poolCount} onOffer={openOffer} />
        )}
        {tab === 'trades' && trades != null && <TradesTab page={trades} />}
        <OfferPanel target={target} onClose={() => setTarget(null)} />
      </main>
    </div>
  );
}
