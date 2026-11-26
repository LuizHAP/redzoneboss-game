import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { readMarketQuery } from '@game/lib/market/marketQuery';
import { gamePaths } from '@game/navigation/gamePaths';
import { MarketScreen } from '@game/screens/marketScreen/marketScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getMarketPage } from '@game/server/data/market/getMarketPage';
import { getTradesPage } from '@game/server/data/market/getTradesPage';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MarketPage({ searchParams }: { searchParams: SearchParams }) {
  const player = await requireTeamPlayer(gamePaths.market);
  const { tab, filters, partner } = readMarketQuery(await searchParams);
  const [hub, market, trades] = await Promise.all([
    getHub(player),
    getMarketPage(player, filters),
    tab === 'trades' ? getTradesPage(player, partner) : null,
  ]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <MarketScreen
          page={market}
          tab={tab}
          trades={trades}
          poolCount={hub?.market.freeAgentCount ?? null}
        />
      </Suspense>
    </>
  );
}
