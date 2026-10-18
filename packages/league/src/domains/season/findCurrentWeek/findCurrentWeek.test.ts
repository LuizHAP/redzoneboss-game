import { describe, it, expect } from 'vitest';

import { findCurrentWeek } from './findCurrentWeek';

describe('findCurrentWeek', () => {
  it('is the earliest week with a game that is not completed', () => {
    const games = [
      { week: 1, status: 'completed' as const },
      { week: 2, status: 'completed' as const },
      { week: 3, status: 'scheduled' as const },
      { week: 4, status: 'scheduled' as const },
    ];

    expect(findCurrentWeek(games)).toBe(3);
  });

  it.each(['scheduled', 'in_progress', 'postponed'] as const)(
    'counts a %s game as unfinished',
    (status) => {
      const games = [
        { week: 4, status: 'completed' as const },
        { week: 5, status },
        { week: 6, status: 'scheduled' as const },
      ];

      expect(findCurrentWeek(games)).toBe(5);
    }
  );

  it('is the last completed week + 1 when every game is completed', () => {
    const games = [
      { week: 15, status: 'completed' as const },
      { week: 16, status: 'completed' as const },
      { week: 14, status: 'completed' as const },
    ];

    expect(findCurrentWeek(games)).toBe(17);
  });

  it('is 1 with no games', () => {
    expect(findCurrentWeek([])).toBe(1);
  });

  it('does not depend on the input order', () => {
    const games = [
      { week: 9, status: 'scheduled' as const },
      { week: 7, status: 'in_progress' as const },
      { week: 6, status: 'completed' as const },
      { week: 8, status: 'scheduled' as const },
    ];

    expect(findCurrentWeek(games)).toBe(7);
  });
});
