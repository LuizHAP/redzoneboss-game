import { describe, expect, it } from 'vitest';

import { displayedWeek } from './displayedWeek';

const done = (week: number) => ({ week, status: 'completed' as const });
const open = (week: number) => ({ week, status: 'scheduled' as const });

describe('displayedWeek', () => {
  it('is the first unfinished week of the regular season', () => {
    const season = { status: 'regular' as const, currentWeek: 3, totalWeeks: 17 };
    expect(displayedWeek([done(3), open(4), open(5)], season)).toBe(4);
  });

  it('stops at the last regular-season week once every game is over', () => {
    expect(displayedWeek([done(16)], { status: 'regular', currentWeek: 16, totalWeeks: 17 })).toBe(
      17
    );
    expect(displayedWeek([done(18)], { status: 'regular', currentWeek: 18, totalWeeks: 18 })).toBe(
      18
    );
  });

  it('is the week the season recorded during the playoffs, even when its round is over', () => {
    expect(
      displayedWeek([done(16), done(18)], { status: 'playoffs', currentWeek: 18, totalWeeks: 17 })
    ).toBe(18);
  });
});
