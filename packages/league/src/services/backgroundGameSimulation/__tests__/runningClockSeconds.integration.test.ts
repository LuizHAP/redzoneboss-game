import { createGameModifiersGenerator } from '@endzone/engine/matchEngine/gameModifiersGenerator';
import { ovrModifierService } from '@endzone/engine/ovrModifiers/ovrModifiers';
import { createPlayGenerator } from '@endzone/engine/playGenerator/playGenerator';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { chooseBackgroundPlay } from '@endzone/league/services/backgroundGameSimulation/chooseBackgroundPlay';
import {
  PlayExecutionService,
  type PlayCall,
} from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import type { BackgroundGameWorker } from '@endzone/league/services/backgroundGameSimulation/types';
import { callTimeoutAfterPlay } from '@endzone/league/services/backgroundGameSimulation/workerTimeouts';
import { createWorker } from '@endzone/league/services/backgroundGameSimulation/workerUtils';
import { rosterFixture } from '@endzone/league/services/teamAggressiveness/rosterFixture';
import { describe, expect, it } from 'vitest';

const SAMPLE = 1500;
const MARGIN_SECONDS = 1.5;
const service = new PlayExecutionService({} as never);

function spot(homeScore: number, awayScore: number) {
  return {
    homeScore,
    awayScore,
    quarter: 4,
    timeRemaining: 600,
    down: 1,
    distance: 10,
    yardLine: 40,
    possession: 'home' as const,
  };
}

function meanRunningSeconds(situation: Partial<BackgroundGameWorker>): number {
  const worker = createWorker('clock', 'home', 'away', 'season', 1);
  worker.sharedHomeRoster = rosterFixture();
  worker.sharedAwayRoster = rosterFixture();
  let total = 0;
  let plays = 0;
  for (let seed = 1; seed <= SAMPLE; seed++) {
    Object.assign(worker, situation, { clockRunning: true, homeTimeouts: 3, awayTimeouts: 3 });
    worker.rng = new RandomGenerator(seed);
    worker.sharedPlayGen = createPlayGenerator(worker.rng, ovrModifierService);
    worker.sharedModifiers = createGameModifiersGenerator(worker.rng).generate();
    const call = chooseBackgroundPlay(worker);
    const result = service.executePlay(worker, call.type as PlayCall, call);
    callTimeoutAfterPlay(worker, result);
    if (worker.clockRunning === true) {
      total += result.timeElapsed;
      plays++;
    }
  }
  return total / plays;
}

describe('the seconds a play uses while the clock runs', () => {
  it('are more for a leader on conservative than for a tied team', () => {
    const leader = meanRunningSeconds(spot(20, 10));
    const tied = meanRunningSeconds(spot(15, 15));

    expect(leader).toBeGreaterThan(tied + MARGIN_SECONDS);
  });

  it('are fewer for a trailer on aggressive than for a tied team', () => {
    const trailer = meanRunningSeconds(spot(10, 20));
    const tied = meanRunningSeconds(spot(15, 15));

    expect(trailer).toBeLessThan(tied - MARGIN_SECONDS);
  });

  it('stay as they were with the level off', () => {
    const off = (home: number, away: number) =>
      meanRunningSeconds({ ...spot(home, away), aggressivenessOff: true });

    expect(Math.abs(off(20, 10) - off(10, 20))).toBeLessThan(MARGIN_SECONDS);
  });
});
