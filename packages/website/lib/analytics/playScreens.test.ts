import { readdirSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { PLAY_SCREENS } from './playScreens';

describe('the game screens a session can end on', () => {
  it('lists every top-level folder under app/play', () => {
    const folders = readdirSync(path.resolve(__dirname, '../../app/play'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    expect([...PLAY_SCREENS].sort()).toEqual(folders);
  });
});
