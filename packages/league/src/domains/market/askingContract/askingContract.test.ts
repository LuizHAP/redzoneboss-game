import { describe, expect, it } from 'vitest';

import { askingContract, type AskInput } from './askingContract';

const base: AskInput = {
  position: 'WR',
  overall: 80,
  age: 26,
  unsignedWeeks: 0,
  minimumSalary: 1_000_000,
};

describe('askingContract', () => {
  it('never asks less than the minimum', () => {
    expect(askingContract({ ...base, overall: 40 }).salary).toBe(1_000_000);
  });

  it('asks more for a better player', () => {
    expect(askingContract({ ...base, overall: 85 }).salary).toBeGreaterThan(
      askingContract(base).salary
    );
  });

  it('asks less of an older player, for fewer years', () => {
    const old = askingContract({ ...base, age: 33 });
    expect(old.salary).toBeLessThan(askingContract(base).salary);
    expect(old.years).toBeLessThan(askingContract(base).years);
  });

  it('prices a quarterback above a kicker of the same rating', () => {
    expect(askingContract({ ...base, position: 'QB' }).salary).toBeGreaterThan(
      askingContract({ ...base, position: 'K' }).salary
    );
  });

  it('falls with the weeks unsigned, down to half of the premium', () => {
    const fresh = askingContract(base).salary;
    const waited = askingContract({ ...base, unsignedWeeks: 4 }).salary;
    const long = askingContract({ ...base, unsignedWeeks: 40 }).salary;
    expect(waited).toBeLessThan(fresh);
    expect(long).toBeLessThan(waited);
    expect(long - 1_000_000).toBeCloseTo((fresh - 1_000_000) / 2, -4);
  });
});
