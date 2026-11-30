import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { RETENTION_FUNNEL_DASHBOARD } from './dashboards/retentionFunnelDashboard';
import { EVENT_CATALOG } from './eventCatalog';

const WEBSITE = join(__dirname, '..', '..');
const SOURCES = ['app', 'components', 'game', 'admin', 'lib'];
const DEFINED_IN = [
  'lib/analytics/eventCatalog.ts',
  'lib/analytics/eventProperties.ts',
  'lib/analytics/tutorialEventProperties.ts',
];
const CHARTED_IN = 'lib/analytics/dashboards/';
const TUTORIAL_EVENTS = ['tutorial_shown', 'tutorial_step_completed', 'tutorial_skipped'] as const;
const SENT = new RegExp(TUTORIAL_EVENTS.map((event) => `'${event}'`).join('|'));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("the guided first game's events", () => {
  it.each(TUTORIAL_EVENTS)('defines %s in the catalog as a browser event on a chart', (event) => {
    expect(EVENT_CATALOG[event]).toEqual({
      source: 'browser',
      description: expect.stringMatching(/\S/),
    });
  });

  it.each(TUTORIAL_EVENTS)('charts %s on the retention funnel', (event) => {
    const charted = RETENTION_FUNNEL_DASHBOARD.charts.flatMap((chart) => chart.events);

    expect(charted).toContain(event);
  });

  it('sends them from one module only', () => {
    const senders = SOURCES.flatMap((dir) => sourceFiles(join(WEBSITE, dir)))
      .map((path) => relative(WEBSITE, path))
      .filter((path) => !DEFINED_IN.includes(path) && !path.startsWith(CHARTED_IN))
      .filter((path) => SENT.test(readFileSync(join(WEBSITE, path), 'utf8')));

    expect(senders).toEqual(['game/lib/guidedGame/guidedGameEvents.ts']);
  });
});
