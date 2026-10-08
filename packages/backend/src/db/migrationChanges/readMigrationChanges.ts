import { execFileSync } from 'node:child_process';

import type { MigrationChange, MigrationChanges } from './types';

const MIGRATIONS_DIR = 'supabase/migrations';

const lines = (output: string) => output.split('\n').filter((line) => line.length > 0);

const relativeToMigrations = (filePath: string) => filePath.slice(MIGRATIONS_DIR.length + 1);

// Inside a git hook, GIT_DIR and GIT_INDEX_FILE name the repository being committed and would win
// over cwd, so repoRoot alone has to decide.
const withoutGitVariables = (): NodeJS.ProcessEnv =>
  Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

export function readMigrationChanges(repoRoot: string, baseRef: string): MigrationChanges {
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: withoutGitVariables(),
    });

  const migrationsOnMain = lines(git('ls-tree', '--name-only', baseRef, `${MIGRATIONS_DIR}/`))
    .map(relativeToMigrations)
    .filter((name) => name.endsWith('.sql'))
    .sort();

  const changes = lines(
    git('diff', '--name-status', '--no-renames', baseRef, 'HEAD', '--', MIGRATIONS_DIR)
  ).map((line): MigrationChange => {
    const [code = '', filePath = ''] = line.split('\t');
    const status = code === 'A' || code === 'D' ? code : 'M';
    const change: MigrationChange = { status, path: relativeToMigrations(filePath) };
    return status === 'A' ? { ...change, contents: git('show', `HEAD:${filePath}`) } : change;
  });

  return { migrationsOnMain, changes };
}
