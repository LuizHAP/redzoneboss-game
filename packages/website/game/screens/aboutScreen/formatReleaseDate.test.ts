import { describe, expect, it } from 'vitest';

import { formatReleaseDate } from './formatReleaseDate';

describe('formatReleaseDate', () => {
  it('writes the UTC date', () => {
    expect(formatReleaseDate('2026-11-25T23:59:59Z')).toBe('Nov 25, 2026');
    expect(formatReleaseDate('2026-01-01T00:00:00Z')).toBe('Jan 1, 2026');
  });
});
