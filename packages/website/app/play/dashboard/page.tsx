import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { DashboardScreen } from '@game/screens/dashboardScreen/dashboardScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function DashboardPage() {
  const hub = await getHub(await requireTeamPlayer(gamePaths.dashboard));
  const bracket =
    hub?.season?.status === 'completed' ? await getPlayoffBracket(hub.season.id) : null;
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <DashboardScreen bracket={bracket} />
      </Suspense>
    </>
  );
}
