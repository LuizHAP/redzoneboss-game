import { describe, expect, it } from 'vitest';

import { marketWindow } from './marketWindow';

describe('marketWindow', () => {
  it.each([
    ['completed', 'open'],
    ['upcoming', 'open'],
    ['preseason', 'open'],
    ['regular', 'in_season'],
    ['playoffs', 'closed'],
  ])('%s season gives a %s window', (status, expected) => {
    expect(marketWindow(status)).toBe(expected);
  });
});
