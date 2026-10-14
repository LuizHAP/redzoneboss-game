import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const GAME_DIR = join(__dirname, '..', '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** `color:` (not `backgroundColor:` or `borderColor:`) set from a team's color or a name holding one */
const RAW_TEAM_TEXT_COLOR =
  /(?<![A-Za-z])color:\s*[^,}\n]*(?:[pP]rimaryColor|[sS]econdaryColor|[tT]eamColor|offenseColor|homeColor|awayColor)\b/;

// Green Bay's green as text nearly vanished on the dark theme: a team's color only reads as text
// once it goes through useTeamTextColor / readableTeamColor (the play-by-play's badge picks black or
// white with its own getTextColor).
describe('team colors as text', () => {
  it('are never set as a raw text color anywhere in the game', () => {
    const offenders = sourceFiles(GAME_DIR).flatMap((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          RAW_TEAM_TEXT_COLOR.test(line) && !/teamText|readableTeamColor|getTextColor/.test(line)
            ? [`${relative(GAME_DIR, file)}:${index + 1}`]
            : []
        )
    );

    expect(offenders).toEqual([]);
  });
});
