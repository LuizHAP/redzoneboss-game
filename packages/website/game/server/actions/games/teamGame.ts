import 'server-only';

import { games, type Game } from '@endzone/database/schema/games';
import { eq } from 'drizzle-orm';

import { ActionRefusal } from '../actionRefusal';

import { getDatabase } from '@game/server/db/database';
import { isTeamGame } from '@game/server/liveGame/isTeamGame';
import type { VerifiedPlayer } from '@game/server/session/types';

// The live game's changes act only on a game of the signed-in player's team.
export async function teamGame(player: VerifiedPlayer, gameId: string): Promise<Game> {
  const [game] = await getDatabase().select().from(games).where(eq(games.id, gameId)).limit(1);
  if (game === undefined || !isTeamGame(game, player.teamId)) {
    throw new ActionRefusal('not_allowed', "That game is not your team's");
  }
  return game;
}
