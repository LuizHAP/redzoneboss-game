import { describe, expect, it } from 'vitest';

import { tradePlayer } from '../tradeTestPlayers';
import { capHit, payrollOf } from './capHit';

describe('capHit', () => {
  it('counts the salary this season', () => {
    expect(capHit(tradePlayer('a', { contractYears: 1, salary: 3 }), 'current')).toBe(3);
  });

  it('counts an ending contract next season only through its renewal', () => {
    expect(capHit(tradePlayer('a', { contractYears: 1, salary: 3 }), 'next_season')).toBe(0);
    expect(
      capHit(tradePlayer('a', { contractYears: 1, salary: 3, renewalSalary: 5 }), 'next_season')
    ).toBe(5);
    expect(capHit(tradePlayer('a', { contractYears: 2, salary: 3 }), 'next_season')).toBe(3);
  });

  it('sums a payroll', () => {
    expect(
      payrollOf([tradePlayer('a', { salary: 2 }), tradePlayer('b', { salary: 3 })], 'current')
    ).toBe(5);
  });
});
