import type { MigrationChanges, MigrationProblem } from './types';

const MIGRATION_FILE = /^(\d{14})_[^/]+\.sql$/;

// Postgres refuses these inside a transaction, so the Supabase CLI commits around them, and a later
// failure in the same file would leave it half applied with no history row.
const NON_TRANSACTIONAL = [
  {
    label: 'CREATE INDEX CONCURRENTLY',
    pattern: /^\s*create\s+(unique\s+)?index\s+concurrently\b/im,
  },
  { label: 'REINDEX CONCURRENTLY', pattern: /^\s*reindex\b[^;]*\bconcurrently\b/im },
  { label: 'VACUUM', pattern: /^\s*vacuum\b/im },
  { label: 'ALTER SYSTEM', pattern: /^\s*alter\s+system\b/im },
  { label: 'CLUSTER', pattern: /^\s*cluster\b/im },
];

export function migrationVersion(path: string): string | undefined {
  return MIGRATION_FILE.exec(path)?.[1];
}

export function findMigrationProblems({
  migrationsOnMain,
  changes,
}: MigrationChanges): MigrationProblem[] {
  const newestOnMain = migrationsOnMain
    .map(migrationVersion)
    .filter((version) => version !== undefined)
    .sort()
    .at(-1);

  return changes.flatMap((change): MigrationProblem[] => {
    const version = migrationVersion(change.path);
    if (version === undefined) {
      return [];
    }
    // The diff is taken against main, so a changed or removed file is always one main has.
    if (change.status !== 'A') {
      return [
        {
          kind: 'changedOnMain',
          path: change.path,
          message:
            'This migration is already on main and must not change. Write a new migration instead.',
        },
      ];
    }

    const outOfOrder: MigrationProblem[] =
      newestOnMain !== undefined && version <= newestOnMain
        ? [
            {
              kind: 'outOfOrder',
              path: change.path,
              message: `This migration is not newer than ${newestOnMain}, the newest on main. Generate it again so it gets a newer timestamp.`,
            },
          ]
        : [];
    const notTransactional = NON_TRANSACTIONAL.filter(({ pattern }) =>
      pattern.test(change.contents ?? '')
    ).map(
      ({ label }): MigrationProblem => ({
        kind: 'notTransactional',
        path: change.path,
        message: `"${label}" cannot run inside a transaction, so a failure would leave the migration half applied. Take it out of the migration.`,
      })
    );

    return [...outOfOrder, ...notTransactional];
  });
}
