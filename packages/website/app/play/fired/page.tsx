import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { FiredScreen } from '@game/screens/firedScreen/firedScreen';
import { getDismissal } from '@game/server/data/job/getDismissal';
import { requireDismissedPlayer } from '@game/server/session/requirePlayer';

export default async function FiredPage() {
  const player = await requireDismissedPlayer(gamePaths.fired);
  const dismissal = await getDismissal(player);
  if (dismissal === null) {
    redirect(gamePaths.dashboard);
  }
  return <FiredScreen dismissal={dismissal} />;
}
