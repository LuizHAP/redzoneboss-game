import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const WEBSITE_DIR = join(__dirname, '..');
const GAME_DIRS = [join(WEBSITE_DIR, 'game'), join(WEBSITE_DIR, 'app', 'play')];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

function withoutComments(line: string): string {
  if (/^\s*(\*|\/\*|\/\/)/.test(line)) return '';
  return line.replace(/\{?\/\*.*?\*\/\}?/g, '').replace(/\s\/\/.*$/, '');
}

/** "endzone" as a word of its own: not part of an identifier, an import or a class name */
const OLD_NAME = /(?<![\w@-])endzone(?![\w-])/gi;
/** The football term as code calls it: `endZone`, `<EndZone>` */
const END_ZONE_IDENTIFIER = /^[eE]ndZone$/;

const saysOldName = (line: string) =>
  [...withoutComments(line).matchAll(OLD_NAME)].some(([word]) => !END_ZONE_IDENTIFIER.test(word));

// The live bar still read "ENDZONE LIVE", the project's old name; the game is Redzone Boss. The
// football term is written "end zone", as the play-by-play does.
describe("the game's text", () => {
  it('never says "endzone"', () => {
    const offenders = GAME_DIRS.flatMap(sourceFiles).flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          saysOldName(line) ? [`${relative(WEBSITE_DIR, file)}:${index + 1}`] : []
        )
    );

    expect(offenders).toEqual([]);
  });
});
