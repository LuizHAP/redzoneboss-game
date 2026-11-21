import { describe, expect, it } from 'vitest';

import { tradePlayer } from '../tradeTestPlayers';
import { playerValue, valueToTeam, type ValueInput } from './playerValue';

const base: ValueInput = {
  position: 'WR',
  overall: 80,
  age: 27,
  salary: 10_000_000,
  minimumSalary: 1_000_000,
  need: null,
  starts: true,
};

describe('playerValue', () => {
  it('grows with the square of the rating above the base', () => {
    const at70 = playerValue({ ...base, overall: 70 });
    const at90 = playerValue({ ...base, overall: 90, salary: 10_000_000 });
    expect(at90).toBeGreaterThan(at70 * 3);
    expect(playerValue({ ...base, overall: 50 })).toBe(0);
  });

  it('prices a QB above a kicker of the same rating', () => {
    expect(playerValue({ ...base, position: 'QB' })).toBeGreaterThan(
      playerValue({ ...base, position: 'K' }) * 4
    );
  });

  it('drops with age and rewards youth', () => {
    const prime = playerValue(base);
    expect(playerValue({ ...base, age: 32 })).toBeLessThan(prime);
    expect(playerValue({ ...base, age: 35 })).toBeLessThan(playerValue({ ...base, age: 32 }));
    expect(playerValue({ ...base, age: 24 })).toBeGreaterThan(prime);
  });

  it('values an underpaid contract above an overpaid one', () => {
    expect(playerValue({ ...base, salary: 1_000_000 })).toBeGreaterThan(
      playerValue({ ...base, salary: 30_000_000 })
    );
  });

  it('caps the contract effect', () => {
    expect(playerValue({ ...base, salary: 1_000_000_000 })).toBeCloseTo(
      playerValue({ ...base, salary: 2_000_000_000 })
    );
  });

  it('raises the value where the team needs a player and lowers it where he would not start', () => {
    const plain = playerValue(base);
    expect(playerValue({ ...base, need: 'week1' })).toBeCloseTo(plain * 1.4);
    expect(playerValue({ ...base, need: 'starter' })).toBeCloseTo(plain * 1.2);
    expect(playerValue({ ...base, starts: false })).toBeCloseTo(plain * 0.75);
  });
});

describe('valueToTeam', () => {
  it('judges a received player against the team before the trade', () => {
    const kicker = tradePlayer('k', { position: 'K', overall: 80 });
    const withoutKicker = [tradePlayer('a', { position: 'QB' })];
    const withBetterKicker = [tradePlayer('b', { position: 'K', overall: 90 })];
    expect(valueToTeam(kicker, withoutKicker, 1_000_000)).toBeGreaterThan(
      valueToTeam(kicker, withBetterKicker, 1_000_000)
    );
  });

  it('judges a given player against the team without him', () => {
    const kicker = tradePlayer('k', { position: 'K', overall: 80 });
    const alone = valueToTeam(kicker, [kicker], 1_000_000);
    const withBackup = valueToTeam(
      kicker,
      [kicker, tradePlayer('k2', { position: 'K', overall: 79 })],
      1_000_000
    );
    expect(alone).toBeGreaterThan(withBackup);
  });
});
