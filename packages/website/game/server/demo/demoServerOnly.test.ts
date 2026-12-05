import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const WEBSITE = path.resolve(__dirname, '../../..');

const BROWSER_SIDE = [
  'game/lib/demoGame',
  'game/screens/demoScreen',
  'game/components/demoHeader',
  'game/hooks/useDemoStart',
  'app/demo',
];

// The page, a Server Component, may read the teams file and ask the gate.
const PAGE_MAY_IMPORT = ['demoTeamsData', 'demoGate'];

function sourceFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

function importsOf(file: string): string[] {
  const text = fs.readFileSync(file, 'utf8');
  return [...text.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!);
}

describe('what the browser side of the demo imports', () => {
  const files = BROWSER_SIDE.flatMap((directory) => sourceFiles(path.join(WEBSITE, directory)));

  it('finds the files it checks', () => {
    expect(files.length).toBeGreaterThan(15);
  });

  it('never reaches the league, the engine, a data file or the demo server modules', () => {
    const offenders = files.flatMap((file) =>
      importsOf(file)
        .filter((specifier) => {
          if (/^@endzone\/(league|engine)(\/|$)/.test(specifier)) return true;
          if (specifier.endsWith('.json')) return true;
          if (!specifier.startsWith('@game/server/demo/')) return false;
          const allowed =
            path.basename(file) === 'page.tsx' &&
            PAGE_MAY_IMPORT.some((name) => specifier.endsWith(`/${name}`));
          return !allowed;
        })
        .map((specifier) => `${path.relative(WEBSITE, file)} imports ${specifier}`)
    );

    expect(offenders).toEqual([]);
  });
});

describe('the demo server modules', () => {
  it('each start with server-only, so a client import fails the build', () => {
    const modules = fs
      .readdirSync(__dirname)
      .filter((name) => /\.ts$/.test(name) && !/\.test\.ts$/.test(name));

    expect(modules.length).toBeGreaterThan(5);
    for (const name of modules) {
      const firstLine = fs.readFileSync(path.join(__dirname, name), 'utf8').split('\n')[0];
      expect({ name, firstLine }).toEqual({ name, firstLine: "import 'server-only';" });
    }
  });
});
