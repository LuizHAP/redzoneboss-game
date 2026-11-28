import type { EventName } from '../types';
import { breakdownEntry, funnelBreakdownEntry, propertiesEntry, stepOf } from './chartFilters';
import type {
  ChartBreakdown,
  ChartDefinition,
  ChartStep,
  ChartText,
  TrendSeries,
  TrendsDisplay,
} from './types';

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
          ...propertiesEntry(series.properties),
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
  options: { steps: (EventName | ChartStep)[]; windowDays: number; breakdown?: ChartBreakdown }
): ChartDefinition {
  const steps = options.steps.map(stepOf);
  return chart(
    text,
    steps.map((step) => step.event),
    {
      kind: 'FunnelsQuery',
      series: steps.map((step) => eventsNode(step.event, propertiesEntry(step.properties))),
      dateRange: LAST_30_DAYS,
      funnelsFilter: {
        funnelOrderType: 'ordered',
        funnelVizType: 'steps',
        funnelWindowInterval: options.windowDays,
        funnelWindowIntervalUnit: 'day',
        ...(options.breakdown === undefined ? {} : { breakdownAttributionType: 'first_touch' }),
      },
      ...funnelBreakdownEntry(options.breakdown),
    }
  );
}

export function retentionChart(
  text: ChartText,
  options: {
    start: EventName;
    back: EventName | ChartStep;
    breakdown?: ChartBreakdown;
  } & ({ weeks: number } | { days: number })
): ChartDefinition {
  const back = stepOf(options.back);
  const entity = (step: ChartStep) => ({
    id: step.event,
    name: step.event,
    type: 'events',
    ...propertiesEntry(step.properties),
  });
  // Day 0 is the start itself, so a week of returns needs eight daily intervals.
  const interval =
    'weeks' in options
      ? { period: 'Week', totalIntervals: options.weeks }
      : { period: 'Day', totalIntervals: options.days + 1 };
  return chart(text, [options.start, back.event], {
    kind: 'RetentionQuery',
    retentionFilter: {
      ...interval,
      targetEntity: entity({ event: options.start }),
      returningEntity: entity(back),
      retentionType: 'retention_first_time',
      retentionReference: 'total',
      cumulative: false,
    },
    ...breakdownEntry(options.breakdown),
    // The server's account_created can be ingested before the browser's $identify sets the
    // person's source, so the person's current properties are joined at query time.
    ...(options.breakdown?.type === 'person'
      ? { modifiers: { personsOnEventsMode: 'person_id_override_properties_joined' } }
      : {}),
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
