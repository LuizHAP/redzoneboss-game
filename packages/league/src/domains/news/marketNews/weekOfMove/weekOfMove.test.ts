import { describe, expect, it } from 'vitest';

import { weekOfMove } from './weekOfMove';

describe('the week of a move', () => {
  it.each([null, 0, 1])('counts week %s of the regular season as the offseason', (currentWeek) => {
    expect(weekOfMove({ status: 'regular', currentWeek })).toBe(0);
  });

  it('keeps a later week of the regular season', () => {
    expect(weekOfMove({ status: 'regular', currentWeek: 2 })).toBe(2);
    expect(weekOfMove({ status: 'regular', currentWeek: 17 })).toBe(17);
  });

  it('keeps a week of the playoffs and holds the week of a finished season', () => {
    expect(weekOfMove({ status: 'playoffs', currentWeek: 20 })).toBe(20);
    expect(weekOfMove({ status: 'completed', currentWeek: 22 })).toBe(22);
  });
});
