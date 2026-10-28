import { describe, expect, it } from 'vitest';

import { readRecapWeek } from './readRecapWeek';

describe("the Central's recap week from the address", () => {
  it('reads a week number', () => {
    expect(readRecapWeek('7')).toBe(7);
  });

  it.each([undefined, '', 'x', '0', '-1', '7.5', ['7', '8']])('ignores %j', (value) => {
    expect(readRecapWeek(value)).toBeUndefined();
  });
});
