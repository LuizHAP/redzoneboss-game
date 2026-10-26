import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { generateRookie } from './generateRookie';
import type { RetiringPlayer, RookieContext } from './types';
import { ROOKIE_NAMES } from '../rookieNames/rookieFullNames';

const kicker: RetiringPlayer = {
  playerId: 'k-1',
  position: 'K',
  teamId: 'team-gb',
  status: 'active',
  number: 2,
  isStarter: true,
  depthChartPosition: 1,
};

function context(taken = new Set<string>()): RookieContext {
  return {
    bodyOf: () => ({ height: 72, weight: 200 }),
    colleges: ['Iowa', 'Utah'],
    takenNames: taken,
    salary: 795_000,
  };
}

describe('generateRookie', () => {
  it("takes the retiree's position, team, number, starter flag and depth slot", () => {
    const rookie = generateRookie(kicker, context(), createRandomGenerator(1));

    expect(rookie).toMatchObject({
      position: 'K',
      teamId: 'team-gb',
      number: 2,
      isStarter: true,
      depthChartPosition: 1,
      experience: 0,
      salary: 795_000,
      contractYears: 4,
    });
    expect(rookie.age).toBeGreaterThanOrEqual(21);
    expect(rookie.age).toBeLessThanOrEqual(23);
    expect(['Iowa', 'Utah']).toContain(rookie.college);
  });

  it('rates rookies between 45 and 75, around 58 on average', () => {
    const random = createRandomGenerator(9);
    const ratings = Array.from(
      { length: 2000 },
      () => generateRookie(kicker, context(), random).overallRating
    );

    expect(Math.min(...ratings)).toBeGreaterThanOrEqual(45);
    expect(Math.max(...ratings)).toBeLessThanOrEqual(75);
    const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    expect(mean).toBeGreaterThan(55);
    expect(mean).toBeLessThan(61);
  });

  it('never repeats a name the career already has', () => {
    const random = createRandomGenerator(3);
    const taken = new Set<string>();
    const names = Array.from({ length: 500 }, () => {
      const rookie = generateRookie(kicker, context(taken), random);
      return `${rookie.firstName} ${rookie.lastName}`;
    });

    expect(new Set(names).size).toBe(500);
  });

  // Two rookies of a career that had used every name could both be named "<name> II".
  it('keeps names unique once the career has used every checked name, and every "II" one', () => {
    const taken = new Set(
      ROOKIE_NAMES.flatMap((name) => [name.toLowerCase(), `${name} ii`.toLowerCase()])
    );
    const random = createRandomGenerator(5);
    const names = Array.from({ length: 3 }, () => {
      const rookie = generateRookie(kicker, context(taken), random);
      return `${rookie.firstName} ${rookie.lastName}`;
    });

    expect(new Set(names).size).toBe(3);
    for (const name of names) expect(name).toMatch(/ III$/);
  });

  it('names rookies only from the names checked against real athletes', () => {
    const random = createRandomGenerator(4);
    const checked = new Set(ROOKIE_NAMES);
    for (let i = 0; i < 300; i++) {
      const rookie = generateRookie(kicker, context(), random);
      expect(checked.has(`${rookie.firstName} ${rookie.lastName}`)).toBe(true);
    }
  });
});
