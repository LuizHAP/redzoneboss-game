import { describe, expect, it } from 'vitest';

import { periodLabel } from './periodLabel';

describe('periodLabel', () => {
  it('names the four quarters and overtime', () => {
    expect([1, 4, 5, 6].map(periodLabel)).toEqual(['Q1', 'Q4', 'OT', 'OT']);
  });
});
