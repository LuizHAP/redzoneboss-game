import { redirect } from 'next/navigation';

import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { CareerUpdatingScreen } from '@game/screens/careerUpdatingScreen/careerUpdatingScreen';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export default async function CareerUpdatingPage() {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(loginWithReturnUrl(gamePaths.dashboard));
  }
  if (player.career?.fastForwarding !== true) {
    redirect(gamePaths.dashboard);
  }
  return <CareerUpdatingScreen />;
}
