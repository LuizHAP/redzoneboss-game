import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import type { SimulateRestOutcome } from './types';

import { advanceWeek } from '@game/server/actions/season/advanceWeek';

// The Super Bowl's week is at most four past the regular season's end.
const MAX_ROUNDS = 4;
const MOVED_ON = /already closed|Season is complete/;

export interface SimulateRestLoopParams {
  week: number;
  totalWeeks: number;
  setProgress: (progress: string) => void;
}

/** One advance per round, each naming the week it closes, until the Super Bowl ends the season. */
export async function simulateRestLoop({
  week,
  totalWeeks,
  setProgress,
}: SimulateRestLoopParams): Promise<SimulateRestOutcome> {
  let current = week;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const name = roundOfWeek(totalWeeks, current);
    setProgress(name === null ? 'Playing the playoffs...' : `Playing the ${ROUND_NAMES[name]}...`);
    const result = await advanceWeek({ week: current, via: 'simulate_rest' }).catch(
      (error: unknown) => {
        console.error('[SimulateRest] The advance did not reach the server:', error);
        return null;
      }
    );
    // The retry goes on from the round this call was closing, not from the first one.
    if (result === null) {
      return { kind: 'failed', week: current, message: 'The playoffs did not finish advancing.' };
    }
    if (!result.ok) {
      const message = result.message ?? 'The playoffs did not finish advancing.';
      return MOVED_ON.test(message)
        ? { kind: 'finished' }
        : { kind: 'failed', week: current, message };
    }
    if (result.data.transition === 'season_completed') return { kind: 'finished' };
    current = result.data.currentWeek;
  }
  return { kind: 'finished' };
}
