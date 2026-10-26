import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { generateNflSchedule, weekOneDate } from './generateNflSchedule';
import { scheduleLeagueForTest } from '../../../testing/scheduleLeagueForTest';
import { validateSchedule } from '../validateSchedule/validateSchedule';

describe('generateNflSchedule', () => {
  it('builds a valid NFL season for 200 seeds in a row', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const input = scheduleLeagueForTest(2027 + (seed % 4));
      const games = generateNflSchedule(input, createRandomGenerator(seed));
      expect(() => validateSchedule(games, input.teams)).not.toThrow();
    }
  }, 120_000);

  it('gives the same seed the same schedule', () => {
    const input = scheduleLeagueForTest(2027);
    expect(generateNflSchedule(input, createRandomGenerator(5))).toEqual(
      generateNflSchedule(input, createRandomGenerator(5))
    );
  });

  it('opens on the Thursday after Labor Day, a week between rounds of games', () => {
    expect(weekOneDate(2027).toISOString().slice(0, 10)).toBe('2027-09-09');
    expect(weekOneDate(2026).toISOString().slice(0, 10)).toBe('2026-09-10');
    const games = generateNflSchedule(scheduleLeagueForTest(2027), createRandomGenerator(1));
    const weekTwo = games.find((g) => g.week === 2)!;
    expect(weekTwo.scheduledDate.slice(0, 10)).toBe('2027-09-16');
  });
});
