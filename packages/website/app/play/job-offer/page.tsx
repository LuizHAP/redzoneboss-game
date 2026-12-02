import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { JobOfferScreen } from '@game/screens/jobOfferScreen/jobOfferScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getEmployedOffer } from '@game/server/data/job/getEmployedOffer';
import { requireSoloPlayer } from '@game/server/session/requirePlayer';

export default async function JobOfferPage() {
  const player = await requireSoloPlayer(gamePaths.jobOffer);
  const [hub, offer] = await Promise.all([getHub(player), getEmployedOffer(player)]);
  if (offer === null) {
    redirect(gamePaths.dashboard);
  }
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <JobOfferScreen offer={offer} />
      </Suspense>
    </>
  );
}
