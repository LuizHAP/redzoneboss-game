import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { readMarketQuery } from '@game/lib/market/marketQuery';
import { gamePaths } from '@game/navigation/gamePaths';
import { MarketScreen } from '@game/screens/marketScreen/marketScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getMarketPage } from '@game/server/data/market/getMarketPage';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MarketPage({ searchParams }: { searchParams: SearchParams }) {
  const player = await requireTeamPlayer(gamePaths.market);
  const { tab, filters } = readMarketQuery(await searchParams);
  const [hub, market] = await Promise.all([getHub(player), getMarketPage(player, filters)]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <MarketScreen page={market} tab={tab} />
      </Suspense>
    </>
  );
}
