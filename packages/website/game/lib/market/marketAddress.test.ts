import { describe, expect, it } from 'vitest';

import { marketAddress } from './marketAddress';
import { readMarketQuery } from './marketQuery';

describe('the market address', () => {
  it('is the bare page for the Cap tab', () => {
    expect(marketAddress('cap')).toBe('/play/market');
  });

  it('carries only the filters that are set', () => {
    expect(
      marketAddress('free_agents', { position: null, minOverall: 0, maxAge: null, view: 'all' })
    ).toBe('/play/market?tab=free_agents');
    expect(
      marketAddress('free_agents', { position: 'WR', minOverall: 75, maxAge: 30, view: 'all' })
    ).toBe('/play/market?tab=free_agents&position=WR&minOverall=75&maxAge=30');
  });

  it('is read back as the tab and the filters it was built from', () => {
    const filters = { position: 'CB', minOverall: 70, maxAge: 28, view: 'recommended' as const };
    const url = new URL(marketAddress('free_agents', filters), 'http://game.invalid');

    expect(readMarketQuery(Object.fromEntries(url.searchParams))).toEqual({
      tab: 'free_agents',
      filters,
      partner: null,
    });
  });

  it('carries the partner team only on the Trades tab', () => {
    expect(marketAddress('trades', undefined, 'team-no')).toBe(
      '/play/market?tab=trades&team=team-no'
    );
    expect(marketAddress('cap', undefined, 'team-no')).toBe('/play/market');
  });
});
