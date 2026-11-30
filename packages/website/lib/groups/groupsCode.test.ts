import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const GROUP_CODE = [
  'app/play/groups',
  'app/group',
  'game/components/groups',
  'game/screens/groupsScreen',
  'game/screens/groupScreen',
  'game/server/data/groups',
  'game/server/actions/groups',
];
const PRIVATE_FIELD = /^\s*(email|displayName|phone\w*|avatar\w*|userId)\??\s*:/m;

function sourceFiles(path: string): string[] {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((entry) => sourceFiles(join(path, entry)));
}

const files = GROUP_CODE.map((path) => join(process.cwd(), path))
  .filter((path) => existsSync(path))
  .flatMap(sourceFiles)
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));

describe("the groups' code", () => {
  it('is found where the groups live', () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it('caches nothing a member could see through another', () => {
    const cached = files.filter((file) => /['"]use cache/.test(readFileSync(file, 'utf8')));

    expect(cached).toEqual([]);
  });

  it.each(['GroupPage', 'GroupRankingRow', 'GroupSummary'])(
    'declares no private field on %s',
    (name) => {
      const types = readFileSync(join(process.cwd(), '../shared/src/types/groups.ts'), 'utf8');
      const body = new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`).exec(types)?.[1];

      expect(body).toBeDefined();
      expect(body).not.toMatch(PRIVATE_FIELD);
    }
  );
});
