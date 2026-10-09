import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

// The source runs from src/config and the bundled server from dist, so a fixed depth fits only one
// of them; the backend's package.json marks the same folder for both. Yarn runs the backend from
// packages/backend, so process.cwd() is not the repository root either.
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
