export type MigrationChangeStatus = 'A' | 'M' | 'D';

export interface MigrationChange {
  status: MigrationChangeStatus;
  /** Relative to `supabase/migrations`, so drizzle-kit's files start with `meta/`. */
  path: string;
  contents?: string;
}

export interface MigrationChanges {
  migrationsOnMain: string[];
  changes: MigrationChange[];
}

export type MigrationProblemKind = 'changedOnMain' | 'outOfOrder' | 'notTransactional';

export interface MigrationProblem {
  kind: MigrationProblemKind;
  path: string;
  message: string;
}
