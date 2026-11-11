import { describe, expect, it } from 'vitest';

import { interest, type InterestInput } from './interest';

const base: InterestInput = {
  salary: 5_000_000,
  years: 3,
  askSalary: 5_000_000,
  askYears: 3,
  winPercentage: 0.5,
  startsAtPosition: false,
};

describe('interest', () => {
  it('rises with the salary and never falls', () => {
    let last = -1;
    for (let salary = 3_000_000; salary <= 8_000_000; salary += 250_000) {
      const { score } = interest({ ...base, salary });
      expect(score).toBeGreaterThanOrEqual(last);
      last = score;
    }
  });

  it('rises with a record, a starting spot and the years he asks for', () => {
    const start = interest(base).score;
    expect(interest({ ...base, winPercentage: 1 }).score).toBeGreaterThan(start);
    expect(interest({ ...base, startsAtPosition: true }).score).toBeGreaterThan(start);
    expect(interest({ ...base, years: 1 }).score).toBeLessThan(start);
  });

  it('refuses the ask with nothing else going for the team', () => {
    expect(interest(base).accepts).toBe(false);
  });

  it('accepts the ask when the team wins and the player would start', () => {
    expect(interest({ ...base, winPercentage: 0.8, startsAtPosition: true }).accepts).toBe(true);
  });

  it('accepts a salary well above the ask whatever the rest', () => {
    expect(interest({ ...base, salary: 7_000_000, winPercentage: 0.2 }).accepts).toBe(true);
  });

  it('gives the same answer to the same offer', () => {
    expect(interest(base)).toEqual(interest({ ...base }));
  });

  it('names the level', () => {
    expect(interest({ ...base, salary: 1 }).level).toBe('cold');
    expect(interest({ ...base, salary: 7_000_000 }).level).toBe('hot');
  });
});
