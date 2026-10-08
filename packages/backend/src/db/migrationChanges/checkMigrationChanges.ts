#!/usr/bin/env tsx
import { execFileSync } from 'node:child_process';

import { findMigrationProblems, migrationVersion } from './findMigrationProblems';
import { readMigrationChanges } from './readMigrationChanges';
import type { MigrationChanges } from './types';

// On a pull request, CI checks out a merge commit whose first parent is main's tip.
const baseRef = process.argv[2] ?? 'HEAD^1';

function readChanges(): MigrationChanges | undefined {
  try {
    const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      encoding: 'utf8',
    }).trim();
    return readMigrationChanges(repoRoot, baseRef);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return undefined;
  }
}

const migrationChanges = readChanges();

if (migrationChanges === undefined) {
  process.exitCode = 2;
} else {
  const problems = findMigrationProblems(migrationChanges);
  if (problems.length === 0) {
    const added = migrationChanges.changes.filter(
      (change) => change.status === 'A' && migrationVersion(change.path) !== undefined
    ).length;
    console.log(`Migration rules: OK (${added} new migration(s)).`);
  } else {
    for (const problem of problems) {
      console.log(`::error file=supabase/migrations/${problem.path}::${problem.message}`);
    }
    console.log('See docs/DATABASE_MIGRATIONS.md.');
    process.exitCode = 1;
  }
}
