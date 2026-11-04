import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const WEBSITE_DIR = join(__dirname, '..');
const SITE_DIRS = ['game', 'app', 'lib', 'components'].map((dir) => join(WEBSITE_DIR, dir));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && path !== __filename ? [path] : [];
  });
}

/** The Express's address and the settings that pointed the site at it */
const EXPRESS_ADDRESS = /localhost:3001|API_BASE_URL|NEXT_PUBLIC_API_URL|\bapiUrl\b/;

// The game reads on its pages and changes through Server Actions; the Express server was removed in
// RED-32 and nothing may point at it again.
describe('the site', () => {
  it('never names the Express', () => {
    const offenders = SITE_DIRS.flatMap(sourceFiles).flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          EXPRESS_ADDRESS.test(line) ? [`${relative(WEBSITE_DIR, file)}:${index + 1}`] : []
        )
    );

    expect(offenders).toEqual([]);
  });
});
