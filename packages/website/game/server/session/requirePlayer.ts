import 'server-only';

import { redirect } from 'next/navigation';
import { after } from 'next/server';

import { mayPlay } from './mayPlay';
import type { TeamPlayer, VerifiedPlayer } from './types';
import { verifyPlayer } from './verifyPlayer';

import { gamePaths, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { healOverdueLeagueWeek } from '@game/server/league/healOverdueLeagueWeek';

// For pages that work for every signed-in account: no career, a dismissed coach and a career an
// admin is fast-forwarding all pass.
export async function requireSessionPlayer(returnUrl: string): Promise<VerifiedPlayer> {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(loginWithReturnUrl(returnUrl));
  }
  if (!(await mayPlay(player))) {
    redirect(gamePaths.maintenance);
  }
  return player;
}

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
  const league = player.career?.league;
  if (league?.deadlineAt != null && Date.parse(league.deadlineAt) <= Date.now()) {
    after(() => healOverdueLeagueWeek(league));
  }
  return player;
}

export async function requireTeamPlayer(returnUrl: string): Promise<TeamPlayer> {
  const player = await requirePlayer(returnUrl);
  if (player.career === null) {
    redirect(gamePaths.franchise);
  }
  if (player.career.dismissed === true) {
    redirect(gamePaths.fired);
  }
  return { ...player, teamId: player.career.teamId, career: player.career };
}

export async function requireDismissedPlayer(returnUrl: string): Promise<TeamPlayer> {
  const player = await requirePlayer(returnUrl);
  if (player.career === null) {
    redirect(gamePaths.franchise);
  }
  if (player.career.dismissed !== true) {
    redirect(gamePaths.dashboard);
  }
  return { ...player, teamId: player.career.teamId, career: player.career };
}

export async function requireSoloPlayer(returnUrl: string): Promise<TeamPlayer> {
  const player = await requireTeamPlayer(returnUrl);
  if (player.career.league !== undefined) {
    redirect(gamePaths.dashboard);
  }
  return player;
}
