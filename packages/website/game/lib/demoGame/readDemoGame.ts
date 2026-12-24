import { demoGameOf } from './demoGames';

import type { SavedLiveGame } from '@game/lib/gamePlay/readLiveGame';

/** The demo game as the browser holds it: the server keeps nothing to read. */
export function readDemoGame(gameId: string): SavedLiveGame | null {
  const game = demoGameOf(gameId);
  if (game === undefined) return null;
  return {
    gameState: game.gameState,
    nextDown: game.nextDown,
    plays: game.plays,
    week: [],
    nextSnap: game.nextSnap,
  };
}
