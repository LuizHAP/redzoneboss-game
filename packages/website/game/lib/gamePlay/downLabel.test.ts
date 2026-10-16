import { describe, expect, it } from 'vitest';

import { downLabel } from './downLabel';

describe('downLabel', () => {
  it('writes the down and the distance as a broadcast does', () => {
    expect(downLabel(1, 10, 35)).toBe('1ST & 10');
    expect(downLabel(2, 1, 37)).toBe('2ND & 1');
    expect(downLabel(3, 7, 50)).toBe('3RD & 7');
    expect(downLabel(4, 2, 70)).toBe('4TH & 2');
  });

  it('says goal when the first down is the goal line', () => {
    expect(downLabel(1, 8, 100)).toBe('1ST & GOAL');
  });
});
