import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { CLASS_SIZE, POSITION_COUNTS, RANGE_WIDTH } from './constants';
import { generateDraftClass } from './generateDraftClass';
import type { ClassContext } from './types';

function context(): ClassContext {
  return {
    bodyOf: () => ({ height: 74, weight: 230 }),
    colleges: ['Iowa', 'Utah', 'Ohio State'],
    takenNames: new Set<string>(),
    ceilingOf: ({ overallRating }) => overallRating + 20,
  };
}

const build = (seed: number) => generateDraftClass(context(), createRandomGenerator(seed));

describe('generateDraftClass', () => {
  it('makes the same class for the same seed', () => {
    expect(build(7)).toEqual(build(7));
  });

  it('makes a different class for another seed', () => {
    expect(build(7)).not.toEqual(build(8));
  });

  it('holds the named size and position counts', () => {
    const prospects = build(3);
    expect(prospects).toHaveLength(CLASS_SIZE);
    expect(CLASS_SIZE).toBeGreaterThanOrEqual(250);
    expect(CLASS_SIZE).toBeLessThanOrEqual(300);
    for (const [position, count] of Object.entries(POSITION_COUNTS)) {
      expect(prospects.filter((p) => p.position === position)).toHaveLength(count);
    }
  });

  it('keeps ages from 21 to 23 and the real rating inside a range of fixed width', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const p of build(seed)) {
        expect(p.age).toBeGreaterThanOrEqual(21);
        expect(p.age).toBeLessThanOrEqual(23);
        expect(p.rangeHigh - p.rangeLow).toBe(RANGE_WIDTH);
        expect(p.overallRating).toBeGreaterThanOrEqual(p.rangeLow);
        expect(p.overallRating).toBeLessThanOrEqual(p.rangeHigh);
      }
    }
  });

  it('never repeats a name and skips the names the career already has', () => {
    const taken = new Set(['isaiah thomas']);
    const prospects = generateDraftClass(
      { ...context(), takenNames: taken },
      createRandomGenerator(9)
    );
    const names = prospects.map((p) => `${p.firstName} ${p.lastName}`.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    expect(names).not.toContain('isaiah thomas');
  });

  it('ranks the board from 1 without gaps, best value first', () => {
    const prospects = build(11);
    expect(prospects.map((p) => p.rank)).toEqual(prospects.map((_, index) => index + 1));
    const kicker = prospects.find((p) => p.position === 'K')!;
    expect(kicker.rank).toBeGreaterThan(CLASS_SIZE / 4);
  });

  it('averages a rating near the league rookies over a large sample', () => {
    const ratings = [1, 2, 3, 4, 5, 6].flatMap((seed) => build(seed).map((p) => p.overallRating));
    const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    expect(mean).toBeGreaterThan(56);
    expect(mean).toBeLessThan(60);
    expect(Math.max(...ratings)).toBeLessThanOrEqual(78);
    expect(Math.min(...ratings)).toBeGreaterThanOrEqual(45);
  });

  it('spreads the potential grades over the class instead of giving everyone the top one', () => {
    const grades = build(21).map((p) => p.potential);
    const share = (grade: string) => grades.filter((g) => g === grade).length / grades.length;
    expect(share('A+')).toBeGreaterThan(0.03);
    expect(share('A+')).toBeLessThan(0.08);
    expect(share('B')).toBeGreaterThan(0.2);
    expect(share('D')).toBeGreaterThan(0.07);
  });
});
