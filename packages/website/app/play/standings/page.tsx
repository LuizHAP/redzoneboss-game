import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { loadStandingsSearchParams } from '@game/navigation/standingsSearchParams';
import { StandingsScreen } from '@game/screens/standingsScreen/standingsScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { readStandingsTab } from '@game/server/data/standings/readStandingsTab';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function StandingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const player = await requireTeamPlayer(gamePaths.standings);
  const search = await loadStandingsSearchParams(searchParams);
  const [hub, tab] = await Promise.all([getHub(player), readStandingsTab(player, search)]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <StandingsScreen {...tab} />
      </Suspense>
    </>
  );
}
