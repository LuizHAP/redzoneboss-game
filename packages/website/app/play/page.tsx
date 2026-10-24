import { redirect } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { mayPlay } from '@game/server/session/mayPlay';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export default async function GameEntryPage(): Promise<never> {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(gamePaths.login);
  }
  if (!(await mayPlay(player))) {
    redirect(gamePaths.maintenance);
  }
  redirect(player.career === null ? gamePaths.franchise : gamePaths.dashboard);
}
