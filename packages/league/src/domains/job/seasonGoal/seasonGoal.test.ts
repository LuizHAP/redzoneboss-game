import { describe, expect, it } from 'vitest';

import { expectedWinRate, goalForRank } from './seasonGoal';

describe('goalForRank', () => {
  it.each([
    [1, 'contend'],
    [6, 'contend'],
    [7, 'playoffs'],
    [16, 'playoffs'],
    [17, 'above_500'],
    [26, 'above_500'],
    [27, 'rebuild'],
    [32, 'rebuild'],
  ])('gives rank %i the goal %s', (rank, goal) => {
    expect(goalForRank(rank)).toBe(goal);
  });

  it('gives every one of the 32 ranks a goal, the strongest never softer than the weakest', () => {
    const order = ['contend', 'playoffs', 'above_500', 'rebuild'];
    const goals = Array.from({ length: 32 }, (_, i) => order.indexOf(goalForRank(i + 1)));

    expect(goals.every((g) => g >= 0)).toBe(true);
    expect([...goals].sort((a, b) => a - b)).toEqual(goals);
  });
});

describe('expectedWinRate', () => {
  it('runs from about .72 at the top to about .28 at the bottom', () => {
    expect(expectedWinRate(1)).toBeGreaterThan(0.7);
    expect(expectedWinRate(1)).toBeLessThan(0.75);
    expect(expectedWinRate(32)).toBeGreaterThan(0.25);
    expect(expectedWinRate(32)).toBeLessThan(0.3);
  });

  it('falls with every place and a middle team sits near .500', () => {
    const rates = Array.from({ length: 32 }, (_, i) => expectedWinRate(i + 1));

    expect(rates.every((rate, i) => i === 0 || rate < rates[i - 1]!)).toBe(true);
    expect(expectedWinRate(16)).toBeGreaterThan(0.45);
    expect(expectedWinRate(16)).toBeLessThan(0.55);
  });
});
