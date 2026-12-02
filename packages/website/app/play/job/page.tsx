import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { JobScreen } from '@game/screens/jobScreen/jobScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getJobPage } from '@game/server/data/job/getJobPage';
import { requireSoloPlayer } from '@game/server/session/requirePlayer';

export default async function JobPage() {
  const player = await requireSoloPlayer(gamePaths.job);
  const [hub, job] = await Promise.all([getHub(player), getJobPage(player)]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <JobScreen page={job} press={hub?.press ?? null} />
      </Suspense>
    </>
  );
}
