import 'server-only';

import type { Game } from '@endzone/database/schema/games';

import { ActionRefusal } from '../actionRefusal';
import { watchGuard } from './watchGuard';

import { findCareerGame } from '@game/server/career/findCareerGame';
import { isTeamGame } from '@game/server/liveGame/isTeamGame';
import type { TeamPlayer, VerifiedPlayer } from '@game/server/session/types';

/** A game a player may open from the round they watch: another two teams' game of that round. */
export async function watchGameGuard(
  player: VerifiedPlayer,
  gameId: string
): Promise<{ team: TeamPlayer; game: Game }> {
  const game = await findCareerGame(player, gameId);
  // Playoff weeks repeat every season: the game must be of the season being played.
  if (
    game === undefined ||
    game.playoffRound === null ||
    game.seasonId !== player.career?.seasonId ||
    isTeamGame(game, player.teamId)
  ) {
    throw new ActionRefusal('not_allowed', 'That game is not one to watch');
  }
  return { team: await watchGuard(player, game.week), game };
}
