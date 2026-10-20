import { readFileSync } from 'node:fs';

import type { ActionIds } from './types';

const ACTIONS_FOLDER = 'game/server/actions/games/';
const NAMES = ['kickoff', 'playSnap', 'finishGame'] as const;

interface ManifestEntry {
  exportedName?: string;
  filename?: string;
}

// The dev server writes each compiled page's actions here, with their ids.
export function readActionIds(manifestPath: string): ActionIds {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    node: Record<string, ManifestEntry>;
  };
  const ids: Partial<ActionIds> = {};
  for (const [id, entry] of Object.entries(manifest.node)) {
    const name = NAMES.find((candidate) => candidate === entry.exportedName);
    if (name !== undefined && entry.filename?.includes(`${ACTIONS_FOLDER}${name}.ts`) === true) {
      ids[name] = id;
    }
  }
  for (const name of NAMES) {
    if (ids[name] === undefined) throw new Error(`No ${name} action in ${manifestPath}`);
  }
  return ids as ActionIds;
}
