import { describe, expect, it } from 'vitest';

import { funnelChart, retentionChart, trendsChart } from './chartQueries';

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

describe('a funnel chart', () => {
  it('writes no filter and no breakdown for plain steps', () => {
    const chart = funnelChart(text, { steps: ['account_created', 'game_finished'], windowDays: 7 });

    expect(chart.query.source.series).toEqual([
      { kind: 'EventsNode', event: 'account_created', name: 'account_created' },
      { kind: 'EventsNode', event: 'game_finished', name: 'game_finished' },
    ]);
    expect(chart.query.source).not.toHaveProperty('breakdownFilter');
    expect(chart.query.source.funnelsFilter).not.toHaveProperty('breakdownAttributionType');
  });

  it('filters only the step that names properties', () => {
    const chart = funnelChart(text, {
      steps: ['account_created', { event: 'play_called', properties: { first_of_game: true } }],
      windowDays: 7,
    });

    expect(chart.query.source.series).toEqual([
      { kind: 'EventsNode', event: 'account_created', name: 'account_created' },
      {
        kind: 'EventsNode',
        event: 'play_called',
        name: 'play_called',
        properties: [{ key: 'first_of_game', value: true, operator: 'exact', type: 'event' }],
      },
    ]);
    expect(chart.events).toEqual(['account_created', 'play_called']);
  });

  it('splits by a breakdown, attributed to the first touch', () => {
    const chart = funnelChart(text, {
      steps: ['$pageview', 'account_created'],
      windowDays: 7,
      breakdown: { property: '$session_entry_utm_source', type: 'event' },
    });

    expect(chart.query.source.breakdownFilter).toEqual({
      breakdown: '$session_entry_utm_source',
      breakdown_type: 'event',
    });
    expect(chart.query.source.funnelsFilter).toEqual(
      expect.objectContaining({ breakdownAttributionType: 'first_touch' })
    );
  });
});

describe('a retention chart', () => {
  it('keeps the weekly query as it was', () => {
    const chart = retentionChart(text, {
      start: 'account_created',
      back: 'game_finished',
      weeks: 8,
    });

    expect(chart.query.source).toEqual({
      kind: 'RetentionQuery',
      retentionFilter: {
        period: 'Week',
        totalIntervals: 8,
        targetEntity: { id: 'account_created', name: 'account_created', type: 'events' },
        returningEntity: { id: 'game_finished', name: 'game_finished', type: 'events' },
        retentionType: 'retention_first_time',
        retentionReference: 'total',
        cumulative: false,
      },
      filterTestAccounts: true,
    });
  });

  it('counts by day, day 0 and the days after it', () => {
    const chart = retentionChart(text, { start: 'account_created', back: '$pageview', days: 7 });

    expect(chart.query.source.retentionFilter).toEqual(
      expect.objectContaining({ period: 'Day', totalIntervals: 8 })
    );
  });

  it('filters the return event by its properties', () => {
    const chart = retentionChart(text, {
      start: 'account_created',
      back: { event: '$pageview', properties: { $pathname: { regex: '^/play(/|$)' } } },
      days: 7,
    });

    expect(chart.query.source.retentionFilter).toEqual(
      expect.objectContaining({
        returningEntity: {
          id: '$pageview',
          name: '$pageview',
          type: 'events',
          properties: [
            { key: '$pathname', value: '^/play(/|$)', operator: 'regex', type: 'event' },
          ],
        },
      })
    );
    expect(chart.events).toEqual(['account_created', '$pageview']);
  });

  it("joins the person's properties for a person breakdown", () => {
    const chart = retentionChart(text, {
      start: 'account_created',
      back: '$pageview',
      days: 7,
      breakdown: { property: '$initial_utm_source', type: 'person' },
    });

    expect(chart.query.source.breakdownFilter).toEqual({
      breakdowns: [{ property: '$initial_utm_source', type: 'person' }],
    });
    expect(chart.query.source.modifiers).toEqual({
      personsOnEventsMode: 'person_id_override_properties_joined',
    });
  });

  it('adds no modifier for an event breakdown', () => {
    const chart = retentionChart(text, {
      start: 'account_created',
      back: '$pageview',
      days: 7,
      breakdown: { property: 'method', type: 'event' },
    });

    expect(chart.query.source.breakdownFilter).toEqual({
      breakdowns: [{ property: 'method', type: 'event' }],
    });
    expect(chart.query.source).not.toHaveProperty('modifiers');
  });
});

describe('a trends median', () => {
  it('writes the median of the given property', () => {
    const chart = trendsChart(text, {
      series: [{ event: 'session_ended', math: 'median', mathProperty: 'duration_seconds' }],
    });

    expect(chart.query.source.series).toEqual([
      expect.objectContaining({ math: 'median', math_property: 'duration_seconds' }),
    ]);
  });
});
