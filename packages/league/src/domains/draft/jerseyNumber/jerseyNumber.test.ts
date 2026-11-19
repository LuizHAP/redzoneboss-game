import { describe, expect, it } from 'vitest';

import { freeNumber } from './jerseyNumber';

describe('freeNumber', () => {
  it("takes the first free number of the position's range", () => {
    expect(freeNumber('QB', new Set())).toBe(1);
    expect(freeNumber('QB', new Set([1, 2]))).toBe(3);
    expect(freeNumber('DE', new Set([90]))).toBe(91);
  });

  it('moves to the next range when the first is full', () => {
    const full = new Set(Array.from({ length: 10 }, (_, i) => 10 + i));
    expect(freeNumber('WR', full)).toBe(80);
  });

  it('falls back to any free number when the position range is taken', () => {
    const taken = new Set(Array.from({ length: 20 }, (_, i) => 20 + i));
    expect(freeNumber('CB', taken)).toBe(1);
  });
});
