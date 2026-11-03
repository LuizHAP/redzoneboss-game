import { describe, it, expect } from 'vitest';

import { summarizeRoster } from './summarizeRoster';
import type { RosterPlayer } from './types';

function player(
  lastName: string,
  overallRating: number,
  salary = 1_000_000,
  position = 'WR'
): RosterPlayer {
  return {
    id: `id-${lastName}`,
    firstName: 'First',
    lastName,
    position,
    number: overallRating,
    overallRating,
    salary,
  };
}

describe('summarizeRoster', () => {
  it('counts every player and rounds the average overall', () => {
    const summary = summarizeRoster([player('A', 70), player('B', 71), player('C', 71)], 1, 1);

    expect(summary.count).toBe(3);
    expect(summary.averageOverall).toBe(71);
  });

  it('lists the three highest overall, ties broken by last name', () => {
    const summary = summarizeRoster(
      [player('Zane', 88), player('Hill', 92, 1, 'QB'), player('Adams', 88), player('Low', 60)],
      1,
      1
    );

    expect(summary.topPlayers).toEqual([
      {
        id: 'id-Hill',
        firstName: 'First',
        lastName: 'Hill',
        position: 'QB',
        number: 92,
        overall: 92,
      },
      expect.objectContaining({ lastName: 'Adams', overall: 88 }),
      expect.objectContaining({ lastName: 'Zane', overall: 88 }),
    ]);
  });

  it('sums the payroll and keeps it over the cap as it is', () => {
    const summary = summarizeRoster(
      [player('A', 70, 400_000_000), player('B', 70, 246_600_000)],
      255_400_000,
      229_900_000
    );

    expect(summary.payroll).toBe(646_600_000);
    expect(summary.salaryCap).toBe(255_400_000);
    expect(summary.salaryFloor).toBe(229_900_000);
  });

  it('gives zeros and no top players with no players', () => {
    expect(summarizeRoster([], 255_400_000, 229_900_000)).toEqual({
      count: 0,
      averageOverall: 0,
      topPlayers: [],
      payroll: 0,
      salaryCap: 255_400_000,
      salaryFloor: 229_900_000,
    });
  });
});
