import { describe, expect, it } from 'vitest';

import { DASHBOARDS } from './dashboards/dashboardDefinitions';
import type { ChartDefinition } from './dashboards/types';
import { EVENT_CATALOG } from './eventCatalog';
import { FEATURES } from './featureCatalog';
import type { EventName } from './types';

const charts = DASHBOARDS.flatMap((dashboard) => dashboard.charts);
const catalogEvents = Object.keys(EVENT_CATALOG) as EventName[];
const charted = new Set(charts.flatMap((chart) => chart.events));

// Every event name a chart's PostHog query asks for, wherever it sits in the query.
function queriedEvents(chart: ChartDefinition): string[] {
  const found: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value !== null && typeof value === 'object') {
      const node = value as Record<string, unknown>;
      if (node.kind === 'EventsNode' && typeof node.event === 'string') found.push(node.event);
      if (node.type === 'events' && typeof node.id === 'string') found.push(node.id);
      Object.values(node).forEach(walk);
    }
  };
  walk(chart.query);
  return [...new Set(found)];
}

describe('the event catalog and the dashboards', () => {
  it('describes every event and every feature', () => {
    const described: [string, string][] = [
      ...Object.entries(EVENT_CATALOG).map(([name, entry]): [string, string] => [
        name,
        entry.description,
      ]),
      ...Object.entries(FEATURES),
    ];
    const blank = described.filter(([, description]) => description.trim() === '');

    expect(blank).toEqual([]);
  });

  it('shows every event on a dashboard chart, or says why it stays off', () => {
    const missing = catalogEvents.filter(
      (event) => !charted.has(event) && EVENT_CATALOG[event].offDashboard === undefined
    );
    const offButCharted = catalogEvents.filter(
      (event) => charted.has(event) && EVENT_CATALOG[event].offDashboard !== undefined
    );

    expect(missing).toEqual([]);
    expect(offButCharted).toEqual([]);
  });

  it('charts only catalog events, the same ones its query asks for', () => {
    const mismatched = charts
      .filter((chart) => {
        const queried = queriedEvents(chart);
        return (
          queried.some((event) => !(event in EVENT_CATALOG)) ||
          queried.length !== chart.events.length ||
          queried.some((event) => !chart.events.includes(event as EventName))
        );
      })
      .map((chart) => chart.key);

    expect(mismatched).toEqual([]);
  });

  it('gives every dashboard and chart a key of its own, the sync finds them by it', () => {
    const keys = DASHBOARDS.flatMap((dashboard) => [
      dashboard.key,
      ...dashboard.charts.map((chart) => `${dashboard.key}.${chart.key}`),
    ]);

    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.filter((key) => !/^[a-z_.]+$/.test(key))).toEqual([]);
  });

  it('leaves the admins and test accounts out of every chart', () => {
    expect(charts.filter((chart) => chart.query.source.filterTestAccounts !== true)).toEqual([]);
  });
});
