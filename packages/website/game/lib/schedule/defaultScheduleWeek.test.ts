import { describe, expect, it } from 'vitest';

import { defaultScheduleWeek } from './defaultScheduleWeek';

describe('defaultScheduleWeek', () => {
  it('opens on the current week during the season', () => {
    expect(defaultScheduleWeek({ currentWeek: 9, totalWeeks: 17 })).toBe(9);
    expect(defaultScheduleWeek({ currentWeek: 21, totalWeeks: 17 })).toBe(21);
  });

  it('opens on the Super Bowl once the season is over', () => {
    expect(defaultScheduleWeek({ currentWeek: 22, totalWeeks: 17 })).toBe(21);
  });
});
