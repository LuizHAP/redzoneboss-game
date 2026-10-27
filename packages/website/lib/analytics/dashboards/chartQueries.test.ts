import { describe, expect, it } from 'vitest';

import { trendsChart } from './chartQueries';

const text = { key: 'k', name: 'n', description: 'd' };

describe('a trends chart', () => {
  it("narrows a series to the events whose properties match, as PostHog's event filters do", () => {
    const chart = trendsChart(text, {
      series: [{ event: 'week_advanced', properties: { playoff: true } }],
    });

    expect(chart.query.source.series).toEqual([
      expect.objectContaining({
        event: 'week_advanced',
        properties: [{ key: 'playoff', value: true, operator: 'exact', type: 'event' }],
      }),
    ]);
  });

  it('leaves a series without filters as it was', () => {
    const chart = trendsChart(text, { series: [{ event: 'week_advanced' }] });

    expect(chart.query.source.series).toEqual([
      { kind: 'EventsNode', event: 'week_advanced', name: 'week_advanced', math: 'total' },
    ]);
  });
});
