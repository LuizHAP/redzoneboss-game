import { describe, expect, it } from 'vitest';

import { weekLabel } from './weekLabel';

describe('the week label', () => {
  it.each([
    [0, 'Offseason'],
    [1, 'Week 1'],
    [14, 'Week 14'],
  ])('reads week %i as %s', (week, label) => {
    expect(weekLabel(week)).toBe(label);
  });
});
