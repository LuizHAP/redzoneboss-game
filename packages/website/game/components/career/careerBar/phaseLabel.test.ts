import { describe, it, expect } from 'vitest';

import { phaseLabel } from './phaseLabel';

describe('phaseLabel', () => {
  it.each([
    ['regular', 'Regular Season'],
    ['playoffs', 'Playoffs'],
    ['upcoming', 'Upcoming'],
    ['preseason', 'Preseason'],
    ['completed', 'Completed'],
  ] as const)('labels %s as "%s"', (status, label) => {
    expect(phaseLabel(status)).toBe(label);
  });
});
