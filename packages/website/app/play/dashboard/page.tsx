import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { DashboardScreen } from '@game/screens/dashboardScreen/dashboardScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function DashboardPage() {
  const hub = await getHub(await requireTeamPlayer(gamePaths.dashboard));
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <DashboardScreen />
      </Suspense>
    </>
  );
}
