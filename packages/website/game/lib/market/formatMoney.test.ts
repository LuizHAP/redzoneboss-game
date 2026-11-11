import { describe, expect, it } from 'vitest';

import { formatMoney, formatYears } from './formatMoney';

describe('the market money format', () => {
  it.each([
    [9_400_000, '$9.40M'],
    [250_000, '$0.25M'],
    [0, '$0.00M'],
    [-1_900_000, '-$1.90M'],
  ])('writes %i as %s', (dollars, text) => {
    expect(formatMoney(dollars)).toBe(text);
  });

  it('writes one year in the singular', () => {
    expect(formatYears(1)).toBe('1 yr');
    expect(formatYears(3)).toBe('3 yrs');
  });
});
