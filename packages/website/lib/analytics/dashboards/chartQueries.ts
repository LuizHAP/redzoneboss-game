import type { EventName } from '../types';
import type { ChartDefinition, ChartText, TrendSeries, TrendsDisplay } from './types';

const LAST_30_DAYS = { date_from: '-30d' };

function eventsNode(event: EventName | null, extra: Record<string, unknown> = {}) {
  return { kind: 'EventsNode', event, name: event ?? 'All events', ...extra };
}

function chart(
  text: ChartText,
  events: (EventName | null)[],
  source: { kind: string } & Record<string, unknown>
): ChartDefinition {
  return {
    ...text,
    events: [...new Set(events.filter((event): event is EventName => event !== null))],
    query: { kind: 'InsightVizNode', source: { ...source, filterTestAccounts: true } },
  };
}

export function trendsChart(
  text: ChartText,
  options: {
    series: TrendSeries[];
    breakdown?: string;
    display?: TrendsDisplay;
    interval?: 'day' | 'week';
    dateFrom?: string;
  }
): ChartDefinition {
  return chart(
    text,
    options.series.map((series) => series.event),
    {
      kind: 'TrendsQuery',
      series: options.series.map((series) =>
        eventsNode(series.event, {
          math: series.math ?? 'total',
          ...(series.mathProperty === undefined ? {} : { math_property: series.mathProperty }),
          ...(series.label === undefined ? {} : { custom_name: series.label }),
          ...(series.properties === undefined
            ? {}
            : {
                properties: Object.entries(series.properties).map(([key, value]) => ({
                  key,
                  value,
                  operator: 'exact',
                  type: 'event',
                })),
              }),
        })
      ),
      interval: options.interval ?? 'day',
      dateRange: options.dateFrom === undefined ? LAST_30_DAYS : { date_from: options.dateFrom },
      trendsFilter: { display: options.display ?? 'ActionsLineGraph' },
      ...(options.breakdown === undefined
        ? {}
        : { breakdownFilter: { breakdowns: [{ property: options.breakdown, type: 'event' }] } }),
    }
  );
}

export function funnelChart(
  text: ChartText,
  options: { steps: EventName[]; windowDays: number }
): ChartDefinition {
  return chart(text, options.steps, {
    kind: 'FunnelsQuery',
    series: options.steps.map((event) => eventsNode(event)),
    dateRange: LAST_30_DAYS,
    funnelsFilter: {
      funnelOrderType: 'ordered',
      funnelVizType: 'steps',
      funnelWindowInterval: options.windowDays,
      funnelWindowIntervalUnit: 'day',
    },
  });
}

export function retentionChart(
  text: ChartText,
  options: { start: EventName; back: EventName; weeks: number }
): ChartDefinition {
  const entity = (event: EventName) => ({ id: event, name: event, type: 'events' });
  return chart(text, [options.start, options.back], {
    kind: 'RetentionQuery',
    retentionFilter: {
      period: 'Week',
      totalIntervals: options.weeks,
      targetEntity: entity(options.start),
      returningEntity: entity(options.back),
      retentionType: 'retention_first_time',
      retentionReference: 'total',
      cumulative: false,
    },
  });
}

export function stickinessChart(text: ChartText, options: { event: EventName }): ChartDefinition {
  return chart(text, [options.event], {
    kind: 'StickinessQuery',
    series: [eventsNode(options.event)],
    interval: 'day',
    dateRange: LAST_30_DAYS,
  });
}

export function lifecycleChart(text: ChartText, options: { event: EventName }): ChartDefinition {
  return chart(text, [options.event], {
    kind: 'LifecycleQuery',
    series: [eventsNode(options.event)],
    interval: 'week',
    dateRange: { date_from: '-60d' },
  });
}
