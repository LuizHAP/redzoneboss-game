import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const CARD_CODE = [
  'lib/seasonCard',
  'components/seasonCardPage',
  'app/card',
  'game/components/seasonCard',
  'game/components/hq/weekGameCard/components/seasonCompleteView/components/seasonShareSection',
  'game/server/seasonCard',
  'game/server/data/seasonCard',
  'game/server/actions/seasonCard',
  '../shared/src/utils/seasonCardText.ts',
  '../league/src/services/seasonCard',
  '../league/src/repositories/seasonCard',
];
const MARKS = [
  'TeamMark',
  'teamMark',
  'teamLogos',
  'teamFullName',
  'logoUrl',
  'primaryColor',
  'secondaryColor',
  'teams.name',
  'team.name',
  'teams.abbreviation',
];

// Where a team's nickname, abbreviation, logo, colours, conference or the game's round names live:
// importing one is a way to the name however it is then renamed or destructured.
const MARK_SOURCES = [
  /\/schema\/teams$/,
  /\/seeds\/data\/teams$/,
  /\/lib\/teamNames\//,
  /\/components\/team\//,
  /\/types\/(team|hub)$/,
  /toHubTeamSummary/,
  /leagueIdentity/,
  /roundNames$/,
  /playoffFinishLabel$/,
];

function sourceFiles(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((entry) => sourceFiles(join(path, entry)));
}

const files = CARD_CODE.flatMap((path) => sourceFiles(join(process.cwd(), path))).filter(
  (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)
);

describe("the season card's code", () => {
  it('is found where the card lives', () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it('reads no team logo, nickname, abbreviation or colour', () => {
    const found = files.flatMap((file) => {
      const source = readFileSync(file, 'utf8');
      return MARKS.filter((mark) => source.includes(mark)).map((mark) => `${file}: ${mark}`);
    });

    expect(found).toEqual([]);
  });

  it('imports nothing that holds a team name or mark', () => {
    const imports = files.flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/from '([^']+)'/g)].map((match) => ({
        file,
        source: match[1]!,
      }))
    );

    expect(imports.length).toBeGreaterThan(50);
    expect(
      imports
        .filter(({ source }) => MARK_SOURCES.some((pattern) => pattern.test(source)))
        .map(({ file, source }) => `${file}: ${source}`)
    ).toEqual([]);
  });
});
