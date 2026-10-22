import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export default async function GameEntryPage(): Promise<never> {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(gamePaths.login);
  }
  redirect(player.career === null ? gamePaths.franchise : gamePaths.dashboard);
}
