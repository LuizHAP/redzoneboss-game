import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { retirementChance } from './retirementChance';

// The real league's ages (2,536 players, 2026 rosters), one year older after the offseason.
const BUCKETS: ReadonlyArray<readonly [number, number, number]> = [
  [22, 30, 2168],
  [31, 32, 201],
  [33, 34, 108],
  [35, 36, 27],
  [37, 38, 18],
  [39, 41, 14],
];
const POSITIONS = [
  'QB',
  'RB',
  'WR',
  'TE',
  'LT',
  'DE',
  'DT',
  'OLB',
  'CB',
  'FS',
  'SS',
  'K',
  'P',
  'LS',
];

function league(seed: number) {
  const random = createRandomGenerator(seed);
  return BUCKETS.flatMap(([from, to, count]) =>
    Array.from({ length: count }, () => ({
      age: random.nextInt(from, to),
      rating: random.nextInt(45, 92),
      position: random.pick(POSITIONS),
    }))
  );
}

function retirees(seed: number) {
  const random = createRandomGenerator(seed * 31);
  return league(seed).filter((player) => random.next() < retirementChance(player));
}

const median = (values: number[]) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

describe('retirement over five offseasons of the league', () => {
  const seasons = [1, 2, 3, 4, 5].map(retirees);

  it('retires nobody under 30, but specialists only from 34', () => {
    for (const out of seasons) {
      expect(out.every((p) => p.age >= 30)).toBe(true);
      expect(
        out.filter((p) => ['K', 'P', 'LS'].includes(p.position)).every((p) => p.age >= 34)
      ).toBe(true);
    }
  });

  it('retires most players between 30 and 36, with a median in the early thirties', () => {
    const ages = seasons.flat().map((p) => p.age);
    expect(median(ages)).toBeGreaterThanOrEqual(31);
    expect(median(ages)).toBeLessThanOrEqual(36);
  });

  it('turns over between 2% and 8% of the league a year', () => {
    for (const out of seasons) {
      expect(out.length / 2536).toBeGreaterThan(0.02);
      expect(out.length / 2536).toBeLessThan(0.08);
    }
  });

  it('grows with age and sends low-rated veterans first', () => {
    const chance = (age: number, rating = 75) => retirementChance({ age, rating, position: 'WR' });
    expect([29, 30, 32, 34, 36, 38].map((age) => chance(age))).toEqual([
      0, 0.05, 0.12, 0.25, 0.45, 0.7,
    ]);
    expect(chance(33, 60)).toBeGreaterThan(chance(33, 75));
    expect(chance(33, 90)).toBeLessThan(chance(33, 75));
    expect(chance(40, 50)).toBeLessThanOrEqual(0.95);
  });
});
