import { describe, expect, it } from 'vitest';

import { prospectValue } from './prospectValue';

const base = { position: 'WR', rangeLow: 60, rangeHigh: 68, potential: 'B' as const };

describe('prospectValue', () => {
  it('uses the midpoint of the range and the potential, never a real rating', () => {
    expect(prospectValue(base)).toBe(64 + 1);
  });

  it('values a better potential higher at the same range', () => {
    expect(prospectValue({ ...base, potential: 'A+' })).toBeGreaterThan(prospectValue(base));
  });

  it('values a kicker below a receiver with the same range', () => {
    expect(prospectValue({ ...base, position: 'K' })).toBeLessThan(prospectValue(base));
  });
});
