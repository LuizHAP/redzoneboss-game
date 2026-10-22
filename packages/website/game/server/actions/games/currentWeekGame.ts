import 'server-only';

import type { Game } from '@endzone/database/schema/games';
import { readCurrentWeek } from '@endzone/league/services/season/readCurrentWeek';

import { ActionRefusal } from '../actionRefusal';
import { teamGame } from './teamGame';

import { getDatabase } from '@game/server/db/database';
import type { VerifiedPlayer } from '@game/server/session/types';

// A later week's game would be played ahead of the season. A finished game goes on to the
// pipeline, which answers it as over.
export async function currentWeekGame(player: VerifiedPlayer, gameId: string): Promise<Game> {
  const game = await teamGame(player, gameId);
  if (game.status === 'completed') {
    return game;
  }
  if (game.week !== (await readCurrentWeek(getDatabase(), game.seasonId))) {
    throw new ActionRefusal('not_allowed', "That game is not this week's");
  }
  return game;
}
