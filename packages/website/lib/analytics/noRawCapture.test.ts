import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const WEBSITE = join(__dirname, '..', '..');
const SOURCES = ['app', 'components', 'game', 'admin', 'lib'];
// The two senders, the only code allowed to call PostHog's capture.
const SENDERS = ['lib/analytics/', 'game/server/analytics/'];
const POSTHOG_CALL = /\.capture\(|\.captureException\(|usePostHog\(/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

describe('the event catalog', () => {
  it('is the only way to PostHog: no code but the two senders calls capture', () => {
    const offenders = SOURCES.flatMap((dir) => sourceFiles(join(WEBSITE, dir)))
      .map((path) => relative(WEBSITE, path))
      .filter((path) => !SENDERS.some((sender) => path.startsWith(sender)))
      .filter((path) => POSTHOG_CALL.test(readFileSync(join(WEBSITE, path), 'utf8')));

    expect(offenders).toEqual([]);
  });

  it('counts an exception sent by hand as a call to PostHog', () => {
    expect(POSTHOG_CALL.test('posthog.captureException(error)')).toBe(true);
  });
});
