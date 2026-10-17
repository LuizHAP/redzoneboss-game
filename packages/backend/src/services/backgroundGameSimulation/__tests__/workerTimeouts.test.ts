import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { PlayOutcome } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import type { BackgroundGameWorker, PlayResult } from '../types';
import { callTimeoutAfterPlay } from '../workerTimeouts';

const worker = (state: Partial<BackgroundGameWorker>) =>
  ({
    rng: createRandomGenerator(3),
    possession: 'home',
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: 600,
    yardLine: 40,
    down: 1,
    homeTimeouts: 0,
    awayTimeouts: 0,
    ...state,
  }) as BackgroundGameWorker;

const run = (overrides: Partial<PlayOutcome> = {}): PlayResult => {
  const sharedOutcome: PlayOutcome = {
    playType: 'run',
    result: 'rush',
    yardsGained: 4,
    isFirstDown: false,
    isTurnover: false,
    isScoring: false,
    description: 'Runs for 4 yards',
    timeElapsed: 30,
    ...overrides,
  };
  return { yards: 4, result: 'rush', points: 0, description: '', timeElapsed: 30, sharedOutcome };
};

// Live and background games called every play with the clock stopped, so the play caller could
// not tell a running clock from one a change of possession had stopped.
describe('the clock at the next snap of a live or background game', () => {
  it('runs after a play in bounds and stops after an incompletion', () => {
    const game = worker({});
    callTimeoutAfterPlay(game, run());
    expect(game.clockRunning).toBe(true);
    callTimeoutAfterPlay(game, run({ playType: 'pass', result: 'incomplete', timeElapsed: 5 }));
    expect(game.clockRunning).toBe(false);
  });

  it('stops when a failed 4th down hands the ball over', () => {
    const game = worker({ down: 4 });
    callTimeoutAfterPlay(game, run());
    expect(game.clockRunning).toBe(false);
  });
});
