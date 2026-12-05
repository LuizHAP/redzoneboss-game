import { callGameAction } from './callGameAction';
import type { ServerScore } from './scoreFromServer';
import type { FinishedGame as FinishedGameSummary } from './types';

import { noteGameFinished } from '@game/lib/analytics/playSession/playSessionStore';
import { askDemoFinish } from '@game/lib/demoGame/askDemoFinish';
import { isDemoGame } from '@game/lib/demoGame/demoGames';
import { finishGame } from '@game/server/actions/games/finishGame';

/** How a live game ended, as the server played it out. */
export interface FinishedGame extends ServerScore {
  quarter: number;
  isCompleted: boolean;
}

export type FinishResult =
  | {
      kind: 'finished';
      game: FinishedGame;
      nextSnap: number | null;
      boxScore: FinishedGameSummary['boxScore'];
    }
  | { kind: 'failed'; message: string };

/** Asks the server to play the rest of the live game, every play called there, in one request. */
export async function finishLiveGame(gameId: string): Promise<FinishResult> {
  try {
    const demo = isDemoGame(gameId);
    const result = await callGameAction<
      Awaited<ReturnType<typeof finishGame>> | Awaited<ReturnType<typeof askDemoFinish>>
    >(() => (demo ? askDemoFinish(gameId) : finishGame({ gameId })));
    if (result.ok) {
      if (result.data.finishedNow && !demo) noteGameFinished(gameId);
      return {
        kind: 'finished',
        game: result.data.gameState,
        nextSnap: result.data.nextSnap,
        boxScore: result.data.boxScore,
      };
    }
    return { kind: 'failed', message: result.message ?? `Finishing failed (${result.error})` };
  } catch (error) {
    console.error('[GamePlay] Finishing the live game failed:', error);
    return { kind: 'failed', message: 'Could not reach the server' };
  }
}
