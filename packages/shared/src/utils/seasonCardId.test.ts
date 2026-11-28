import { describe, expect, it } from 'vitest';

import { isSeasonCardId } from './seasonCardId';

describe('season card id', () => {
  it('accepts 22 base64url characters', () => {
    expect(isSeasonCardId('k3Vx9_aB-0zQwErTyUiq2L')).toBe(true);
  });

  it.each([
    ['21 characters', 'k3Vx9_aB-0zQwErTyUiq2'],
    ['23 characters', 'k3Vx9_aB-0zQwErTyUiq2Lw'],
    ['a plus sign', 'k3Vx9+aB-0zQwErTyUiq2L'],
    ['a slash', 'k3Vx9/aB-0zQwErTyUiq2L'],
    ['padding', 'k3Vx9_aB-0zQwErTyUiq2='],
    ['a space', 'k3Vx9_aB-0zQwErTyUiq2 '],
    ['an empty string', ''],
  ])('refuses %s', (_label, value) => {
    expect(isSeasonCardId(value)).toBe(false);
  });
});
