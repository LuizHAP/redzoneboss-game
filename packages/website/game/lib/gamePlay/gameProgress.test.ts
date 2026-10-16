import { describe, expect, it } from 'vitest';

import { gameProgress } from './gameProgress';

describe('gameProgress', () => {
  it("is the share of the game's regulation time played", () => {
    expect(gameProgress(1, 900, false)).toBe(0);
    expect(gameProgress(1, 450, false)).toBe(0.125);
    expect(gameProgress(3, 900, false)).toBe(0.5);
    expect(gameProgress(4, 155, false)).toBeCloseTo((2700 + 745) / 3600);
  });

  it('is full in overtime and once the game is over', () => {
    expect(gameProgress(5, 600, false)).toBe(1);
    expect(gameProgress(4, 30, true)).toBe(1);
  });
});
