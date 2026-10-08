import { describe, expect, it } from 'vitest';

import { findMigrationProblems } from './findMigrationProblems';
import type { MigrationChange } from './types';

const migrationsOnMain = [
  '20261007112601_initial_schema.sql',
  '20261007122718_reference_data.sql',
  '20261007125153_league_rules.sql',
];

const added = (path: string, contents = 'select 1;'): MigrationChange => ({
  status: 'A',
  path,
  contents,
});

describe('findMigrationProblems', () => {
  it('finds nothing when a pull request touches no migration', () => {
    expect(findMigrationProblems({ migrationsOnMain, changes: [] })).toEqual([]);
  });

  it('refuses a change to a migration that is already on main', () => {
    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [{ status: 'M', path: '20261007125153_league_rules.sql' }],
    });

    expect(problems).toEqual([
      {
        kind: 'changedOnMain',
        path: '20261007125153_league_rules.sql',
        message:
          'This migration is already on main and must not change. Write a new migration instead.',
      },
    ]);
  });

  it('refuses removing a migration that is already on main, which is how a rename shows up', () => {
    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [
        { status: 'D', path: '20261007112601_initial_schema.sql' },
        added('20261108000000_initial_schema.sql'),
      ],
    });

    expect(problems.map((problem) => [problem.kind, problem.path])).toEqual([
      ['changedOnMain', '20261007112601_initial_schema.sql'],
    ]);
  });

  it("leaves drizzle-kit's bookkeeping alone, since every new migration updates it", () => {
    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [
        { status: 'M', path: 'meta/_journal.json' },
        { status: 'A', path: 'meta/20261108000000_snapshot.json' },
        added('20261108000000_add_coach_name.sql'),
      ],
    });

    expect(problems).toEqual([]);
  });

  it('refuses a new migration that is not newer than the newest one on main', () => {
    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [
        added('20261001000000_add_coach_name.sql'),
        added('20261007125153_same_timestamp.sql'),
      ],
    });

    expect(problems).toEqual([
      {
        kind: 'outOfOrder',
        path: '20261001000000_add_coach_name.sql',
        message:
          'This migration is not newer than 20261007125153, the newest on main. Generate it again so it gets a newer timestamp.',
      },
      {
        kind: 'outOfOrder',
        path: '20261007125153_same_timestamp.sql',
        message:
          'This migration is not newer than 20261007125153, the newest on main. Generate it again so it gets a newer timestamp.',
      },
    ]);
  });

  it.each([
    [
      'CREATE INDEX CONCURRENTLY "plays_game_idx" ON "plays" ("game_id");',
      'CREATE INDEX CONCURRENTLY',
    ],
    [
      'create unique index concurrently plays_seq_idx on plays (sequence);',
      'CREATE INDEX CONCURRENTLY',
    ],
    ['REINDEX TABLE CONCURRENTLY "plays";', 'REINDEX CONCURRENTLY'],
    ['VACUUM ANALYZE "plays";', 'VACUUM'],
    ["ALTER SYSTEM SET work_mem = '64MB';", 'ALTER SYSTEM'],
    ['CLUSTER "plays" USING "plays_game_idx";', 'CLUSTER'],
  ])('refuses a statement that cannot run inside a transaction: %s', (statement, label) => {
    const contents = `ALTER TABLE "users" ADD COLUMN "coach_name" text;--> statement-breakpoint\n${statement}`;

    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [added('20261108000000_add_coach_name.sql', contents)],
    });

    expect(problems).toEqual([
      {
        kind: 'notTransactional',
        path: '20261108000000_add_coach_name.sql',
        message: `"${label}" cannot run inside a transaction, so a failure would leave the migration half applied. Take it out of the migration.`,
      },
    ]);
  });

  it('ignores those words when they are data or part of another statement', () => {
    const contents = [
      'INSERT INTO "players" ("id", "last_name") VALUES',
      "  ('player-1', 'Cluster'),",
      "  ('player-2', 'Vacuum');",
      '--> statement-breakpoint',
      '-- VACUUM runs on its own after deploys',
      'ALTER TABLE "plays" CLUSTER ON "plays_game_idx";',
    ].join('\n');

    const problems = findMigrationProblems({
      migrationsOnMain,
      changes: [added('20261108000000_more_players.sql', contents)],
    });

    expect(problems).toEqual([]);
  });

  it('accepts any new migration when main has none yet', () => {
    expect(
      findMigrationProblems({
        migrationsOnMain: [],
        changes: [added('20261007112601_initial_schema.sql')],
      })
    ).toEqual([]);
  });
});
