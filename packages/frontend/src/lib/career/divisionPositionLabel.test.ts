import { describe, it, expect } from 'vitest';

import { divisionPositionLabel } from './divisionPositionLabel';

describe('divisionPositionLabel', () => {
  it.each([
    [1, '1st in NFC North'],
    [2, '2nd in NFC North'],
    [3, '3rd in NFC North'],
    [4, '4th in NFC North'],
  ])('labels position %i as "%s"', (position, label) => {
    expect(divisionPositionLabel(position, 'NFC', 'North')).toBe(label);
  });

  it('is null with no position', () => {
    expect(divisionPositionLabel(null, 'AFC', 'West')).toBeNull();
  });
});
