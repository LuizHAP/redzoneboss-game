import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { MaintenanceScreen } from '@game/screens/maintenanceScreen/maintenanceScreen';
import { mayPlay } from '@game/server/session/mayPlay';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

import { isGameOpen } from '@/lib/gameAvailability';

export default async function MaintenancePage() {
  const player = await verifyPlayer();
  if (player === null ? await isGameOpen() : await mayPlay(player)) {
    redirect(gamePaths.entry);
  }
  return <MaintenanceScreen signedIn={player !== null} />;
}
