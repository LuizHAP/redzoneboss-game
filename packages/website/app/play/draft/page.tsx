import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { DraftScreen } from '@game/screens/draftScreen/draftScreen';
import { getDraftPage } from '@game/server/data/draft/getDraftPage';
import { getHub } from '@game/server/data/hub/getHub';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function DraftPage() {
  const player = await requireTeamPlayer(gamePaths.draft);
  const [hub, draft] = await Promise.all([getHub(player), getDraftPage(player)]);
  if (draft === null || hub?.draft == null) redirect(gamePaths.dashboard);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <DraftScreen page={draft} year={hub?.season?.year ?? new Date().getFullYear()} />
      </Suspense>
    </>
  );
}
