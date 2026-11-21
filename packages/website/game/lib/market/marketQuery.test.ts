import { describe, expect, it } from 'vitest';

import { readMarketQuery } from './marketQuery';

describe('the market page address', () => {
  it('reads the tab and the three filters', () => {
    expect(
      readMarketQuery({ tab: 'free_agents', position: 'WR', minOverall: '75', maxAge: '30' })
    ).toEqual({
      tab: 'free_agents',
      filters: { position: 'WR', minOverall: 75, maxAge: 30, view: 'all' },
      partner: null,
    });
  });

  it('opens the Cap tab with no filters by default', () => {
    expect(readMarketQuery({})).toEqual({
      tab: 'cap',
      filters: { position: null, minOverall: 0, maxAge: null, view: 'all' },
      partner: null,
    });
  });

  it('takes the first of a repeated value', () => {
    expect(readMarketQuery({ tab: ['free_agents', 'cap'], position: ['CB', 'WR'] })).toMatchObject({
      tab: 'free_agents',
      filters: { position: 'CB' },
    });
  });

  it.each([
    [{ tab: 'draft' }, 'cap'],
    [{ tab: '' }, 'cap'],
  ])('falls back to the Cap tab for %j', (params, tab) => {
    expect(readMarketQuery(params).tab).toBe(tab);
  });

  it('reads the Trades tab and its partner team', () => {
    expect(readMarketQuery({ tab: 'trades', team: 'team-no' })).toMatchObject({
      tab: 'trades',
      partner: 'team-no',
    });
    expect(readMarketQuery({ tab: 'trades', team: "team'; drop" }).partner).toBeNull();
  });

  it.each(['XX', 'wr', '', "WR'; drop"])('lists every position for the position %j', (position) => {
    expect(readMarketQuery({ position }).filters.position).toBeNull();
  });

  it.each(['abc', '-5', '100', '7.5', ''])('asks for no minimum rating for %j', (minOverall) => {
    expect(readMarketQuery({ minOverall }).filters.minOverall).toBe(0);
  });

  it.each(['abc', '5', '99', '30.5', ''])('asks for no maximum age for %j', (maxAge) => {
    expect(readMarketQuery({ maxAge }).filters.maxAge).toBeNull();
  });
});
