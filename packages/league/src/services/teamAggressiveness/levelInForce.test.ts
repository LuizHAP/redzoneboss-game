import { describe, expect, it } from 'vitest';

import { levelInForce } from './levelInForce';
import { rosterFixture } from './rosterFixture';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

function workerTrailingLate() {
  const worker = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 1);
  Object.assign(worker, {
    homeScore: 0,
    awayScore: 10,
    quarter: 4,
    timeRemaining: 240,
    possession: 'home',
    sharedHomeRoster: rosterFixture(),
    sharedAwayRoster: rosterFixture(),
  });
  return worker;
}

describe('levelInForce', () => {
  it('follows the score when the coach set nothing', () => {
    const worker = workerTrailingLate();
    expect(levelInForce(worker, 'home')).toBe('aggressive');
    expect(levelInForce(worker, 'away')).toBe('conservative');
  });

  it("the coach's fixed level beats the automatic one even when the score would change it", () => {
    const worker = workerTrailingLate();
    worker.coachLevels = { home: 'conservative' };
    expect(levelInForce(worker, 'home')).toBe('conservative');
  });

  it("the opponent's side stays automatic when the player's is fixed", () => {
    const worker = workerTrailingLate();
    worker.coachLevels = { home: 'balanced' };
    expect(levelInForce(worker, 'away')).toBe('conservative');
  });

  it('an empty choice map follows the score', () => {
    const worker = workerTrailingLate();
    worker.coachLevels = {};
    expect(levelInForce(worker, 'home')).toBe('aggressive');
  });

  it('a level is read from the side of the team, not from the possession', () => {
    const worker = workerTrailingLate();
    worker.possession = 'away';
    expect(levelInForce(worker, 'home')).toBe('aggressive');
  });
});
