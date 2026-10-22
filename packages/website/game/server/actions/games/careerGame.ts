import 'server-only';

import type { Game } from '@endzone/database/schema/games';

import { ActionRefusal } from '../actionRefusal';

import { findCareerGame } from '@game/server/career/findCareerGame';
import type { VerifiedPlayer } from '@game/server/session/types';

export async function careerGame(player: VerifiedPlayer, gameId: string): Promise<Game> {
  const game = await findCareerGame(player, gameId);
  if (game === undefined) {
    throw new ActionRefusal('not_allowed', 'That game is not in your career');
  }
  return game;
}
