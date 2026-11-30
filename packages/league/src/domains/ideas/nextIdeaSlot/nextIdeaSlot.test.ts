import { describe, expect, it } from 'vitest';

import { nextIdeaSlot } from './nextIdeaSlot';

const DAY = 24 * 60 * 60 * 1000;

describe('nextIdeaSlot', () => {
  it('is null while a slot is free', () => {
    expect(nextIdeaSlot([])).toBeNull();
    expect(nextIdeaSlot(['2026-12-01T10:00:00.000Z', '2026-12-02T10:00:00.000Z'])).toBeNull();
  });

  it('opens 7 days after the oldest of three ideas', () => {
    const dates = [
      '2026-12-01T10:00:00.000Z',
      '2026-12-02T10:00:00.000Z',
      '2026-12-04T10:00:00.000Z',
    ];

    expect(nextIdeaSlot(dates)).toBe(
      new Date(new Date(dates[0]!).getTime() + 7 * DAY).toISOString()
    );
  });

  it('counts back from the newest: four ideas open at the second plus 7 days', () => {
    const dates = [
      '2026-12-01T10:00:00.000Z',
      '2026-12-02T10:00:00.000Z',
      '2026-12-03T10:00:00.000Z',
      '2026-12-04T10:00:00.000Z',
    ];

    expect(nextIdeaSlot(dates)).toBe('2026-12-09T10:00:00.000Z');
  });
});
