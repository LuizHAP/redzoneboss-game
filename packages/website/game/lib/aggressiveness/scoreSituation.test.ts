import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { scoreSituation } from './scoreSituation';

const state = {
  score: { home: 21, away: 14 },
  clock: { quarter: 5 },
} as unknown as SimulationGameState;

describe('scoreSituation', () => {
  it("takes the coach's points minus the opponent's, on either side", () => {
    expect(scoreSituation(state, 'home')).toEqual({ quarter: 5, scoreDiff: 7 });
    expect(scoreSituation(state, 'away')).toEqual({ quarter: 5, scoreDiff: -7 });
  });

  it('has none for a spectator or before the game state is there', () => {
    expect(scoreSituation(state, null)).toBeNull();
    expect(scoreSituation(null, 'home')).toBeNull();
  });
});
