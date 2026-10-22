import 'server-only';

import type { Game } from '@endzone/database/schema/games';

import { ActionRefusal } from '../actionRefusal';

import { findCareerGame } from '@game/server/career/findCareerGame';
import { isTeamGame } from '@game/server/liveGame/isTeamGame';
import type { VerifiedPlayer } from '@game/server/session/types';

// The live game's changes act only on a game of the signed-in player's team, in their career.
export async function teamGame(player: VerifiedPlayer, gameId: string): Promise<Game> {
  const game = await findCareerGame(player, gameId);
  if (game === undefined || !isTeamGame(game, player.teamId)) {
    throw new ActionRefusal('not_allowed', "That game is not your team's");
  }
  return game;
}
