import path from 'node:path';
import { fileURLToPath } from 'node:url';

import dotenv from 'dotenv';

// Same depth from src/config and dist/config. Yarn runs the backend from packages/backend, so
// process.cwd() is not the repository root.
const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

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
