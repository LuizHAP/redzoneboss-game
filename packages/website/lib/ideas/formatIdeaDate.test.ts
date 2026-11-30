import { describe, expect, it } from 'vitest';

import { formatIdeaDate, formatIdeaDay } from './formatIdeaDate';

describe('formatIdeaDate', () => {
  it('gives DD/MM/AAAA', () => {
    expect(formatIdeaDate('2026-11-30T15:00:00.000Z')).toBe('30/11/2026');
  });

  it('shows the previous day for an instant at 01:30 UTC, in Sao Paulo', () => {
    expect(formatIdeaDate('2026-12-01T01:30:00.000Z')).toBe('30/11/2026');
  });
});

describe('formatIdeaDay', () => {
  it('gives DD/MM in Sao Paulo', () => {
    expect(formatIdeaDay('2026-12-01T01:30:00.000Z')).toBe('30/11');
  });
});
