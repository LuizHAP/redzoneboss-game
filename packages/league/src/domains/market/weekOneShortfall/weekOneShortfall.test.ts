import { describe, expect, it } from 'vitest';

import { shortfallMessage, weekOneShortfall } from './weekOneShortfall';

const full = ['QB', 'K', 'P', ...Array.from({ length: 43 }, () => 'WR')];

describe('a roster ready for week 1', () => {
  it('needs nothing with a QB, a K, a P and 46 active players', () => {
    expect(weekOneShortfall(full)).toBeNull();
  });

  it('is short below 46 active players', () => {
    expect(weekOneShortfall(full.slice(0, 45))).toEqual({ missing: [], active: 45 });
  });

  it.each(['QB', 'K', 'P'])('is short without a %s', (position) => {
    const roster = [...full.filter((p) => p !== position), 'WR'];
    expect(weekOneShortfall(roster)).toEqual({ missing: [position], active: 46 });
  });

  it('says what is missing', () => {
    expect(shortfallMessage({ missing: ['K', 'P'], active: 30 })).toBe(
      'Your roster is not ready for week 1: it needs 46 active players (you have 30) and a K, a P. Sign free agents in the Market.'
    );
  });
});
