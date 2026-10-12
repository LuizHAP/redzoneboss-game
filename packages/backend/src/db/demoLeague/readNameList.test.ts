import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { readNameList } from './readNameList';

function writeList(content: string): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'name-list-'));
  fs.writeFileSync(path.join(directory, 'list.txt'), content);
  return directory;
}

describe('readNameList', () => {
  it('skips comment and blank lines and trims each name', () => {
    const directory = writeList('# a header\n Jim Brown \n\nBart Starr\n# another note\n');

    expect(readNameList('list.txt', undefined, directory)).toEqual(['Jim Brown', 'Bart Starr']);
  });

  it('reads the names before any section, or one section by its name', () => {
    const directory = writeList('Giants Stadium\n## distinctive words\nArrowhead\nLambeau\n');

    expect(readNameList('list.txt', undefined, directory)).toEqual(['Giants Stadium']);
    expect(readNameList('list.txt', 'distinctive words', directory)).toEqual([
      'Arrowhead',
      'Lambeau',
    ]);
  });

  it('reads the lists kept next to it', () => {
    expect(readNameList('athleteNames.txt')).toContain('Patrick Mahomes');
    expect(readNameList('formerAthleteNames.txt')).toContain('Jim Brown');
    expect(readNameList('formerStadiumNames.txt')).toContain('Candlestick Park');
    expect(readNameList('formerStadiumNames.txt', 'distinctive words')).toContain('Arrowhead');
  });
});
