import { describe, expect, it } from 'vitest';

import { clampTrust, goalPosition, jobScore, jobStatus } from './jobStatus';

describe('jobScore', () => {
  it('weighs the owner twice as much as the fans or the locker room', () => {
    expect(jobScore({ owner: 100, fans: 0, lockerRoom: 0 })).toBe(50);
    expect(jobScore({ owner: 0, fans: 100, lockerRoom: 0 })).toBe(25);
    expect(jobScore({ owner: 0, fans: 0, lockerRoom: 100 })).toBe(25);
    expect(jobScore({ owner: 60, fans: 60, lockerRoom: 60 })).toBe(60);
  });
});

describe('jobStatus', () => {
  it.each([
    [100, 'secure'],
    [70, 'secure'],
    [69, 'stable'],
    [50, 'stable'],
    [49, 'pressure'],
    [35, 'pressure'],
    [34, 'hot_seat'],
    [0, 'hot_seat'],
  ])('reads a score of %i as %s', (score, status) => {
    expect(jobStatus(score)).toBe(status);
  });
});

describe('goalPosition', () => {
  it('is ahead from one win over what was expected and behind from one under', () => {
    expect(goalPosition(6, 4.3)).toBe('ahead');
    expect(goalPosition(4, 4.3)).toBe('on_track');
    expect(goalPosition(3, 4.3)).toBe('behind');
  });
});

describe('clampTrust', () => {
  it('keeps a value between 0 and 100', () => {
    expect(clampTrust(-5)).toBe(0);
    expect(clampTrust(104.4)).toBe(100);
    expect(clampTrust(61.6)).toBe(62);
  });
});
