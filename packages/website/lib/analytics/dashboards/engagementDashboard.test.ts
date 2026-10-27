import { describe, expect, it } from 'vitest';

import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';

const seriesOf = (key: string) =>
  ENGAGEMENT_DASHBOARD.charts.find((chart) => chart.key === key)?.query.source.series;

const filter = (key: string, value: string | boolean) => ({
  key,
  value,
  operator: 'exact',
  type: 'event',
});

describe('the playoff charts of the engagement dashboard', () => {
  it('counts only the advances of players whose team is out of the playoffs', () => {
    expect(seriesOf('playoff_advances_by_how')).toEqual([
      expect.objectContaining({
        event: 'week_advanced',
        properties: [filter('playoff', true), filter('out_of_playoffs', true)],
      }),
    ]);
  });

  it('counts how watched rounds end, leaving out the ends of single games', () => {
    expect(seriesOf('playoff_watches_ended_by_how')).toEqual([
      expect.objectContaining({
        event: 'playoff_watch_ended',
        properties: [filter('view', 'round')],
      }),
    ]);
  });
});
