import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { LEAGUE_ACTION_POLICY } from './leagueActionPolicy';

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return name.endsWith('.ts') && !name.includes('.test.') ? [path] : [];
  });
}

const PLAYER_ACTION_CALL = /\bplayerAction(<[^>]*>)?\(/;

const actions = sourceFiles(__dirname)
  .filter((path) => relative(__dirname, path) !== 'playerAction.ts')
  .map((path) => ({
    key: relative(__dirname, path).replace(/\.ts$/, ''),
    source: readFileSync(path, 'utf8'),
  }))
  .filter(({ source }) => PLAYER_ACTION_CALL.test(source));

describe('the league action policy', () => {
  it('lists every action that calls playerAction', () => {
    const unlisted = actions.filter(({ key }) => LEAGUE_ACTION_POLICY[key] === undefined);

    expect(unlisted.map(({ key }) => key)).toEqual([]);
  });

  it('lists no file that is not a playerAction', () => {
    const known = new Set(actions.map(({ key }) => key));

    expect(Object.keys(LEAGUE_ACTION_POLICY).filter((key) => !known.has(key))).toEqual([]);
  });

  it('sets soloOnly on every solo action and on no other', () => {
    for (const { key, source } of actions) {
      const solo = LEAGUE_ACTION_POLICY[key] === 'solo';
      expect(/soloOnly:\s*true/.test(source), key).toBe(solo);
    }
  });
});
