import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { DASHBOARDS } from './dashboards/dashboardDefinitions';
import { EVENT_CATALOG } from './eventCatalog';

const WEBSITE = join(__dirname, '..', '..');
const SOURCES = ['app', 'components', 'game', 'admin', 'lib'];
const DEFINED_IN = [
  'lib/analytics/eventCatalog.ts',
  'lib/analytics/eventProperties.ts',
  'lib/analytics/tutorialEventProperties.ts',
];
const TUTORIAL_EVENTS = ['tutorial_shown', 'tutorial_step_completed', 'tutorial_skipped'] as const;
const SENT = new RegExp(TUTORIAL_EVENTS.map((event) => `'${event}'`).join('|'));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe("the tutorial's events, ready for the tutorial to send", () => {
  it.each(TUTORIAL_EVENTS)(
    'defines %s in the catalog, off the dashboards until it is sent',
    (event) => {
      expect(EVENT_CATALOG[event]).toEqual({
        source: 'browser',
        description: expect.stringMatching(/\S/),
        offDashboard: expect.stringContaining('RED-129'),
      });
    }
  );

  it('charts none of them', () => {
    const charted = DASHBOARDS.flatMap((dashboard) => dashboard.charts).flatMap(
      (chart) => chart.events
    );

    expect(
      charted.filter((event) => (TUTORIAL_EVENTS as readonly string[]).includes(event))
    ).toEqual([]);
  });

  it('sends none of them yet', () => {
    const senders = SOURCES.flatMap((dir) => sourceFiles(join(WEBSITE, dir)))
      .map((path) => relative(WEBSITE, path))
      .filter((path) => !DEFINED_IN.includes(path))
      .filter((path) => SENT.test(readFileSync(join(WEBSITE, path), 'utf8')));

    expect(senders).toEqual([]);
  });
});
