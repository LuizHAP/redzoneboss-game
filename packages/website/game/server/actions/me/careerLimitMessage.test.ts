import { CAREER_START_LIMITS } from '@endzone/league/services/career/careerStartLimits';
import { describe, expect, it } from 'vitest';

import { careerLimitMessage } from './careerLimitMessage';

const NOW = new Date('2026-11-28T12:00:00Z');
const later = (ms: number) => new Date(NOW.getTime() + ms);
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

describe('careerLimitMessage', () => {
  it('names the account limit and its window from the limits, and the hours left rounded up', () => {
    const { careers, windowHours } = CAREER_START_LIMITS.account;

    expect(careerLimitMessage('account', later(3 * HOUR + MINUTE), NOW)).toBe(
      `You started ${careers} franchises in the last ${windowHours} hours. Try again in about 4 hours.`
    );
  });

  it('says one hour, not one hours', () => {
    expect(careerLimitMessage('account', later(20 * MINUTE), NOW)).toMatch(
      /Try again in about 1 hour\.$/
    );
  });

  it('gives the minutes left for the game-wide limit', () => {
    expect(careerLimitMessage('game', later(39 * MINUTE + 1000), NOW)).toBe(
      'Too many new franchises are starting right now. Try again in about 40 minutes.'
    );
  });

  it('says one minute, not one minutes, and never less than one', () => {
    expect(careerLimitMessage('game', later(-5000), NOW)).toMatch(/Try again in about 1 minute\.$/);
  });
});
