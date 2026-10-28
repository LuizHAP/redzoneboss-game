import 'server-only';

import { redirect } from 'next/navigation';

import { mayPlay } from './mayPlay';
import type { TeamPlayer, VerifiedPlayer } from './types';
import { verifyPlayer } from './verifyPlayer';

import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';

export async function requirePlayer(returnUrl: string): Promise<VerifiedPlayer> {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(loginWithReturnUrl(returnUrl));
  }
  if (!(await mayPlay(player))) {
    redirect(gamePaths.maintenance);
  }
  if (player.career?.fastForwarding === true) {
    redirect(gamePaths.updating);
  }
  return player;
}

export async function requireTeamPlayer(returnUrl: string): Promise<TeamPlayer> {
  const player = await requirePlayer(returnUrl);
  if (player.career === null) {
    redirect(gamePaths.franchise);
  }
  return { ...player, teamId: player.career.teamId, career: player.career };
}
