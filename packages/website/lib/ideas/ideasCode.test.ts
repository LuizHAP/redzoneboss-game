import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const WEBSITE = join(__dirname, '..', '..');
const PACKAGES = join(WEBSITE, '..');
const ROOTS = [
  WEBSITE,
  join(PACKAGES, 'league', 'src'),
  join(PACKAGES, 'shared', 'src'),
  join(PACKAGES, 'database', 'src', 'schema'),
];
const SKIPPED = new Set(['node_modules', '.next', 'testing']);

const FORBIDDEN: [string, RegExp][] = [
  ['a cached read', /['"]use cache['"]|unstable_cache/],
  ['raw HTML', /dangerouslySetInnerHTML/],
  ['an email property', /\bemail\??\s*:/],
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED.has(entry.name) ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function offendersIn(path: string, text: string): string[] {
  const found = FORBIDDEN.filter(([, pattern]) => pattern.test(text)).map(
    ([name]) => `${path}: ${name}`
  );
  const boardIdea = /interface BoardIdea \{[^}]*\}/.exec(text)?.[0] ?? '';
  return /\buserId\b/.test(boardIdea) ? [...found, `${path}: userId in BoardIdea`] : found;
}

const ideaFiles = ROOTS.flatMap(sourceFiles).filter((path) =>
  /idea/i.test(relative(PACKAGES, path))
);

describe("the ideas' code", () => {
  it('finds the ideas files it is meant to scan', () => {
    expect(ideaFiles.length).toBeGreaterThan(40);
  });

  it('has no cached read, no raw HTML, no email property and no account id on a board idea', () => {
    const offenders = ideaFiles.flatMap((path) =>
      offendersIn(relative(PACKAGES, path), readFileSync(path, 'utf8'))
    );

    expect(offenders).toEqual([]);
  });

  it.each([
    ["'use cache';\nexport const a = 1;"],
    ['unstable_cache(() => 1)'],
    ['<p dangerouslySetInnerHTML={{ __html: x }} />'],
    ['export interface MyIdea { email: string }'],
    ['export interface BoardIdea {\n  id: string;\n  userId: string;\n}'],
  ])('catches a planted offender: %s', (text) => {
    expect(offendersIn('planted.ts', text)).not.toEqual([]);
  });
});
