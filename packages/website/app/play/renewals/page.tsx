import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { RenewalsScreen } from '@game/screens/renewalsScreen/renewalsScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getRenewalsPage } from '@game/server/data/renewals/getRenewalsPage';
import { requireSoloPlayer } from '@game/server/session/requirePlayer';

export default async function RenewalsPage() {
  const player = await requireSoloPlayer(gamePaths.renewals);
  const [hub, page] = await Promise.all([getHub(player), getRenewalsPage(player)]);
  if (page === null) redirect(gamePaths.dashboard);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <RenewalsScreen page={page} />
      </Suspense>
    </>
  );
}
