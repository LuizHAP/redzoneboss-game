import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { checkSourceFolder, SOURCE_FILES } from './sourceFiles';

describe('checkSourceFolder', () => {
  it('names the first file the folder is missing', () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'real-rosters-'));
    fs.writeFileSync(path.join(folder, SOURCE_FILES[0]), '');

    expect(() => checkSourceFolder(folder)).toThrow(`Missing file: ${SOURCE_FILES[1]}`);
  });

  it('accepts a folder with every file', () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'real-rosters-'));
    for (const name of SOURCE_FILES) fs.writeFileSync(path.join(folder, name), '');

    expect(() => checkSourceFolder(folder)).not.toThrow();
  });
});
