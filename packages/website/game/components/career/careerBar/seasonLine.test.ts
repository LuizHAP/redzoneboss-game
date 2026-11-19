import { describe, expect, it } from 'vitest';

import { seasonLine } from './seasonLine';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

const { season, weekCard, record } = makeHubSnapshot();

describe('seasonLine', () => {
  it('names the round, the record and the seed in the playoffs', () => {
    const playoffs = { ...season!, status: 'playoffs' as const, currentWeek: 18, totalWeeks: 17 };

    expect(seasonLine(playoffs, weekCard, record, { seed: 2, conference: 'NFC' })).toBe(
      'Wild Card round · 2026 Season · 3-3-0 · NFC #2 seed'
    );
    expect(seasonLine(playoffs, weekCard, record, { seed: null, conference: 'NFC' })).toBe(
      'Wild Card round · 2026 Season · 3-3-0'
    );
  });

  it('says the season is complete once the Super Bowl is over', () => {
    const completed = { ...season!, status: 'completed' as const };

    expect(seasonLine(completed, { ...weekCard!, state: 'seasonComplete' }, record)).toBe(
      'Season complete · 2026 Season · 3-3-0'
    );
  });

  it('keeps the week line in the regular season', () => {
    expect(seasonLine(season, weekCard, record)).toBe('Week 7 · 2026 Regular Season · 3-3-0');
  });

  // A season created but not started yet read as complete.
  it('says a season that has not started is not started', () => {
    const upcoming = { ...season!, status: 'upcoming' as const };

    expect(seasonLine(upcoming, { ...weekCard!, state: 'noGames' }, record)).toBe(
      '2026 Upcoming · Not started · 3-3-0'
    );
  });

  it('says the draft is in progress until it is complete', () => {
    expect(seasonLine(season, weekCard, record, null, 'on_clock')).toBe(
      '2026 Offseason · Draft in progress · 3-3-0'
    );
    expect(seasonLine(season, weekCard, record, null, 'complete')).toBe(
      'Week 7 · 2026 Regular Season · 3-3-0'
    );
  });
});
