import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

// Yarn runs the scripts from packages/tools, so process.cwd() is not the repository root; the
// package.json of this workspace marks the folder to climb from.
export function findRepositoryRoot(fromDir: string): string {
  let dir = fromDir;
  while (!fs.existsSync(path.join(dir, 'package.json'))) {
    dir = path.dirname(dir);
  }
  return path.resolve(dir, '../..');
}

const REPOSITORY_ROOT = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));

export function loadEnvironment(rootDir: string = REPOSITORY_ROOT): void {
  const nodeEnv = process.env.NODE_ENV;
  if (nodeEnv === 'test') return;

  // dotenv never overrides a variable that is already set, so the first file loaded wins and the
  // shell beats both.
  if (nodeEnv !== 'production') {
    dotenv.config({ path: path.join(rootDir, '.env.development.local') });
  }
  dotenv.config({ path: path.join(rootDir, '.env') });
}
