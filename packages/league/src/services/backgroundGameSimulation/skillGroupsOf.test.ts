import { describe, expect, it } from 'vitest';

import { skillGroupsOf } from './skillGroupsOf';

const player = (id: string, position: string, overallRating: number) => ({
  id,
  position,
  overallRating,
});

describe('skillGroupsOf', () => {
  const players = [
    player('qb1', 'QB', 70),
    player('qb2', 'QB', 82),
    player('rb1', 'RB', 60),
    player('fb1', 'FB', 66),
    ...[50, 51, 52, 53, 54, 55, 56].map((n) => player(`wr${n}`, 'WR', n)),
    player('te1', 'TE', 90),
    player('k1', 'K', 99),
  ];

  it('picks the best quarterback by overall', () => {
    expect(skillGroupsOf(players).qb).toBe('qb2');
  });

  it('keeps the first of two quarterbacks rated the same', () => {
    expect(skillGroupsOf([player('a', 'QB', 70), player('b', 'QB', 70)]).qb).toBe('a');
  });

  it('has no quarterback when the roster has none', () => {
    expect(skillGroupsOf([player('rb1', 'RB', 60)]).qb).toBeUndefined();
  });

  it('lists the top five backs and receivers by overall, tight ends among the receivers', () => {
    const groups = skillGroupsOf(players);

    expect(groups.rbs).toEqual(['fb1', 'rb1']);
    expect(groups.wrs).toEqual(['te1', 'wr56', 'wr55', 'wr54', 'wr53']);
  });
});
