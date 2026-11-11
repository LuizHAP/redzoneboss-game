import { describe, expect, it } from 'vitest';

import { nextWeekStart, weekStart } from './weekStart';

describe('weekStart', () => {
  it.each([
    ['2026-11-09T00:00:00Z', '2026-11-09T00:00:00.000Z'],
    ['2026-11-09T00:00:01Z', '2026-11-09T00:00:00.000Z'],
    ['2026-11-08T23:59:59Z', '2026-11-02T00:00:00.000Z'],
    ['2026-11-10T13:45:00Z', '2026-11-09T00:00:00.000Z'],
    ['2026-11-15T23:59:59Z', '2026-11-09T00:00:00.000Z'],
    ['2026-11-16T00:00:00Z', '2026-11-16T00:00:00.000Z'],
    ['2026-01-01T12:00:00Z', '2025-12-29T00:00:00.000Z'],
  ])('starts the week of %s on %s', (moment, start) => {
    expect(weekStart(new Date(moment)).toISOString()).toBe(start);
  });

  it('puts the next start seven days later', () => {
    expect(nextWeekStart(new Date('2026-11-10T13:45:00Z')).toISOString()).toBe(
      '2026-11-16T00:00:00.000Z'
    );
  });
});
