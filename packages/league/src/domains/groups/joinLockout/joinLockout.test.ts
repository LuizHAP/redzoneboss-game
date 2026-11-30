import { describe, expect, it } from 'vitest';

import { joinLockout } from './joinLockout';

const NOW = new Date('2026-11-29T12:00:00Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

describe('joinLockout', () => {
  it('is not locked with no attempts', () => {
    expect(joinLockout([], NOW)).toEqual({ locked: false });
  });

  it('is not locked with 4 attempts in the window', () => {
    expect(joinLockout([1, 2, 3, 4].map(minutesAgo), NOW)).toEqual({ locked: false });
  });

  it('locks at 5 attempts, for the minutes until the oldest turns 15 minutes old', () => {
    const attempts = [10, 3, 2, 1, 0].map(minutesAgo);

    expect(joinLockout(attempts, NOW)).toEqual({ locked: true, minutes: 5 });
  });

  it('counts a part of a minute as a whole one', () => {
    const oldest = new Date(NOW.getTime() - 10.5 * 60_000);

    expect(joinLockout([oldest, ...[3, 2, 1, 0].map(minutesAgo)], NOW)).toEqual({
      locked: true,
      minutes: 5,
    });
  });

  it('rounds the minutes up and never shows less than 1', () => {
    const almostOver = new Date(NOW.getTime() - 14 * 60_000 - 59_000);
    const together = [almostOver, ...[3, 2, 1, 0].map(minutesAgo)];

    expect(joinLockout(together, NOW)).toEqual({ locked: true, minutes: 1 });
    expect(joinLockout([minutesAgo(0), ...Array(4).fill(minutesAgo(0))], NOW)).toEqual({
      locked: true,
      minutes: 15,
    });
  });

  it('ends the lock when the oldest attempt is 15 minutes old', () => {
    const attempts = [15, 3, 2, 1, 0].map(minutesAgo);

    expect(joinLockout(attempts, NOW)).toEqual({ locked: false });
  });

  it('ignores attempts older than the window', () => {
    const attempts = [60, 40, 30, 20, 16, 1, 0].map(minutesAgo);

    expect(joinLockout(attempts, NOW)).toEqual({ locked: false });
  });
});
