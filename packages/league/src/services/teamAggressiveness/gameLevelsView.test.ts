import { describe, expect, it } from 'vitest';

import { gameLevelsView } from './gameLevelsView';
import { rosterFixture } from './rosterFixture';
import { createWorker } from '../backgroundGameSimulation/workerUtils';

function worker() {
  const w = createWorker('game-1', 'home-team', 'away-team', 'season-2026', 1);
  Object.assign(w, {
    homeScore: 0,
    awayScore: 10,
    quarter: 4,
    timeRemaining: 240,
    sharedHomeRoster: rosterFixture(),
    sharedAwayRoster: rosterFixture(),
  });
  return w;
}

describe('gameLevelsView', () => {
  it('marks fixed only the side the coach fixed', () => {
    const w = worker();
    w.coachLevels = { home: 'conservative' };
    expect(gameLevelsView(w)).toEqual({
      home: { level: 'conservative', fixed: true },
      away: { level: 'conservative', fixed: false },
    });
  });

  it('shows the automatic level of both sides with nothing fixed', () => {
    expect(gameLevelsView(worker())).toEqual({
      home: { level: 'aggressive', fixed: false },
      away: { level: 'conservative', fixed: false },
    });
  });

  it('is balanced when the worker has no rosters and the game is tied', () => {
    const bare = createWorker('game-2', 'home-team', 'away-team', 'season-2026', 1);
    expect(gameLevelsView(bare)).toEqual({
      home: { level: 'balanced', fixed: false },
      away: { level: 'balanced', fixed: false },
    });
  });
});
