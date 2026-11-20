import { describe, expect, it } from 'vitest';

import { startsAtPosition } from './startsAtPosition';

describe('startsAtPosition', () => {
  it('starts when the team has fewer players than starter slots', () => {
    expect(startsAtPosition('WR', 60, [80, 70])).toBe(true);
  });

  it('starts only above the weakest starter', () => {
    expect(startsAtPosition('QB', 80, [79])).toBe(true);
    expect(startsAtPosition('QB', 79, [79])).toBe(false);
    expect(startsAtPosition('WR', 71, [90, 80, 70, 60])).toBe(true);
    expect(startsAtPosition('WR', 70, [90, 80, 70, 60])).toBe(false);
  });
});
