import 'server-only';

import { StaleSnapError } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/staleSnapError';

import { ActionRefusal } from '../actionRefusal';

const GAME_OVER = new Set(['Game is over', 'Game is already completed']);

// The pipeline answers a refused change with these errors; the screen acts on each.
export async function liveChange<Result>(change: () => Promise<Result>): Promise<Result> {
  try {
    return await change();
  } catch (error) {
    if (error instanceof StaleSnapError) {
      throw new ActionRefusal('stale_snap', error.message, error.currentSnap);
    }
    if (error instanceof Error && GAME_OVER.has(error.message)) {
      throw new ActionRefusal('game_over', error.message);
    }
    if (
      error instanceof Error &&
      (error.message === 'Game has already kicked off' ||
        error.message === 'Game has not kicked off')
    ) {
      throw new ActionRefusal('not_allowed', error.message);
    }
    throw error;
  }
}
