import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { WatchRoundScreen } from '@game/screens/watchRoundScreen/watchRoundScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

// The round opens from the screen, through its action: a page read changes nothing.
export default async function WatchRoundPage() {
  const hub = await getHub(await requireTeamPlayer(gamePaths.watchRound));
  const choices = hub?.weekCard?.playoffChoices;
  if (hub?.season == null || choices?.watch !== true) redirect(gamePaths.dashboard);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <WatchRoundScreen
          week={hub.season.currentWeek}
          totalWeeks={hub.season.totalWeeks}
          simulateRest={choices.simulateRest}
        />
      </Suspense>
    </>
  );
}
