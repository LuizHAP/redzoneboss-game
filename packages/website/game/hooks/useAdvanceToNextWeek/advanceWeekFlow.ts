/**
 * Advance-week flow, started from HQ's week or from the game just played.
 *
 * Orchestrates: the week's games → simulate the others → advance the week. Each step lives in
 * its own co-located module so no file exceeds its STYLE_GUIDE.md limit.
 */

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { simulateRemainingGames } from './simulateRemainingGames';
import type { AdvanceWeekResult, AdvanceWeekStart } from './types';

export interface AdvanceWeekFlowParams {
  start: AdvanceWeekStart;
  /** Surfaces progress copy to the UI (drives the button label). */
  setMessage: (message: string) => void;
}

export async function runAdvanceWeekFlow({
  start,
  setMessage,
}: AdvanceWeekFlowParams): Promise<AdvanceWeekResult> {
  try {
    // A playoff round is decided by the advance itself, the same way whoever finishes it.
    const regularSeason = start.games.filter((game) => game.playoffRound === null);
    await simulateRemainingGames({ weekGames: regularSeason, setMessage });
    return await advanceSeasonWeek({ week: start.week, setMessage });
  } catch (error) {
    console.error('[LiveGame] Error in post-game flow:', error);
    return { ok: false, message: error instanceof Error ? error.message : 'Error advancing week' };
  }
}
