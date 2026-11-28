import { describe, expect, it } from 'vitest';

import { marketImportance, marketRating } from './marketRating';

describe('the market rating', () => {
  it('adds 4 to a quarterback and leaves the others as they are', () => {
    expect(marketRating('QB', 80)).toBe(84);
    expect(marketRating('WR', 80)).toBe(80);
  });

  it.each([
    [87, 1],
    [88, 2],
    [91, 2],
    [92, 3],
  ] as const)('gives a rating of %i the importance %i', (rating, importance) => {
    expect(marketImportance(rating)).toBe(importance);
  });

  it('weighs a quarterback of 84 above a receiver of 84', () => {
    expect(marketImportance(marketRating('QB', 84))).toBe(2);
    expect(marketImportance(marketRating('WR', 84))).toBe(1);
  });
});
