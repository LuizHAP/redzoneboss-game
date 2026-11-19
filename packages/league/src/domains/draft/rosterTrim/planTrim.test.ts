import { describe, expect, it } from 'vitest';

import { planTrim, type TrimPlayer } from './planTrim';

const player = (id: string, over: Partial<TrimPlayer> = {}): TrimPlayer => ({
  playerId: id,
  squad: 'active',
  isStarter: false,
  overall: 60,
  ceiling: 60,
  ...over,
});

describe('planTrim', () => {
  const limits = { active: 3, practiceSquad: 1 };

  it('releases nobody within the limits', () => {
    expect(planTrim([player('a'), player('b'), player('c')], limits)).toEqual([]);
  });

  it('releases the lowest-value non-starters first, counting potential', () => {
    const roster = [
      player('low', { overall: 50 }),
      player('young', { overall: 50, ceiling: 80 }),
      player('mid', { overall: 62 }),
      player('top', { overall: 70 }),
    ];
    expect(planTrim(roster, limits)).toEqual(['low']);
  });

  it('never releases a starter, even below the limit it cannot reach', () => {
    const roster = ['a', 'b', 'c', 'd'].map((id) => player(id, { isStarter: true }));
    expect(planTrim(roster, limits)).toEqual([]);
  });

  it('trims the practice squad on its own limit', () => {
    const roster = [
      player('a', { squad: 'practice_squad', overall: 40 }),
      player('b', { squad: 'practice_squad', overall: 55 }),
    ];
    expect(planTrim(roster, limits)).toEqual(['a']);
  });
});
