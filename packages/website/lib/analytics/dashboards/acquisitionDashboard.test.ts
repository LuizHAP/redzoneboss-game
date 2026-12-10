import { describe, expect, it } from 'vitest';

import { ACQUISITION_DASHBOARD } from './acquisitionDashboard';

const notOwner = [{ key: 'is_owner', value: false, operator: 'exact', type: 'event' }];
const sourceOf = (key: string) =>
  ACQUISITION_DASHBOARD.charts.find((chart) => chart.key === key)?.query.source;

describe('the season card charts on the acquisition dashboard', () => {
  it('come last, in order', () => {
    expect(ACQUISITION_DASHBOARD.charts.slice(-3).map((chart) => chart.key)).toEqual([
      'season_cards',
      'season_cards_shared_by_method',
      'season_card_to_account',
    ]);
  });

  it('count cards created, shared and deleted, and the visitors who opened a link', () => {
    expect(sourceOf('season_cards')?.series).toEqual([
      expect.objectContaining({ event: 'card_generated', math: 'total' }),
      expect.objectContaining({ event: 'card_shared', math: 'total' }),
      expect.objectContaining({ event: 'card_deleted', math: 'total' }),
      expect.objectContaining({ event: 'card_link_opened', math: 'dau', properties: notOwner }),
    ]);
  });

  it('break the shares down by method', () => {
    expect(sourceOf('season_cards_shared_by_method')).toEqual(
      expect.objectContaining({
        series: [expect.objectContaining({ event: 'card_shared' })],
        breakdownFilter: { breakdowns: [{ property: 'method', type: 'event' }] },
      })
    );
  });

  it("follow a visitor from someone else's card to an account within 7 days", () => {
    const source = sourceOf('season_card_to_account');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'card_link_opened', properties: notOwner }),
      expect.objectContaining({ event: 'account_created' }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 7, funnelWindowIntervalUnit: 'day' })
    );
  });
});

describe('the mamãe virei dev chart on the acquisition dashboard', () => {
  it('sits right after the accounts created by method', () => {
    const keys = ACQUISITION_DASHBOARD.charts.map((chart) => chart.key);

    expect(keys[keys.indexOf('accounts_created_by_method') + 1]).toBe('mvd_conversions_sent');
  });

  it('counts the accounts created beside the conversions sent', () => {
    expect(sourceOf('mvd_conversions_sent')?.series).toEqual([
      expect.objectContaining({ event: 'account_created', math: 'total' }),
      expect.objectContaining({ event: 'mvd_conversion_sent', math: 'total' }),
    ]);
  });
});
