import { describe, expect, it } from 'vitest';

import { kickoffDateTime, kickoffDayTime } from './kickoffLabel';
import { liveLabel } from './liveLabel';

describe('kickoff labels', () => {
  const sundayNight = { date: '2026-09-13', time: '8:20 PM' };

  it('names the weekday and the time', () => {
    expect(kickoffDayTime(sundayNight)).toBe('SUN 8:20 PM');
    expect(kickoffDayTime({ date: '2026-09-14', time: '8:15 PM' })).toBe('MON 8:15 PM');
  });

  it('gives the date and the time', () => {
    expect(kickoffDateTime(sundayNight)).toBe('Sun Sep 13 · 8:20 PM');
  });
});

describe('liveLabel', () => {
  it('shows the quarter and the clock', () => {
    expect(liveLabel({ quarter: 3, clock: '9:30' })).toBe('Q3 9:30');
    expect(liveLabel({ quarter: 'OT', clock: '4:12' })).toBe('OT 4:12');
  });
});
