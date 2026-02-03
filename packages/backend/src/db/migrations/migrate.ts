import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDatabase, getSqlite, closeDatabase, executeRaw } from '@/db/connection';

const __filename = fileURLToPath(import.meta.url);
const MIGRATIONS_DIR = path.dirname(__filename);

interface Migration {
  id: number;
  name: string;
  applied_at: string;
}

/**
 * Create the migrations tracking table if it doesn't exist
 */
function createMigrationsTable(): void {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

/**
 * Get list of applied migrations
 */
function getAppliedMigrations(): string[] {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  const rows = sqlite.prepare('SELECT name FROM _migrations ORDER BY id').all() as Migration[];
  return rows.map((row) => row.name);
}

/**
 * Get list of pending migrations
 */
function getPendingMigrations(): string[] {
  const appliedMigrations = getAppliedMigrations();

  const migrationFiles = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  return migrationFiles.filter((file) => !appliedMigrations.includes(file));
}

/**
 * Apply a single migration
 */
function applyMigration(migrationFile: string): void {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  const migrationPath = path.join(MIGRATIONS_DIR, migrationFile);
  const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

  console.log(`[Migration] Applying: ${migrationFile}`);

  // Run the migration in a transaction
  sqlite.transaction(() => {
    executeRaw(migrationSql);
    sqlite.prepare('INSERT INTO _migrations (name) VALUES (?)').run(migrationFile);
  })();

  console.log(`[Migration] Applied: ${migrationFile}`);
}

/**
 * Run all pending migrations
 */
export async function runMigrations(dbPath?: string): Promise<void> {
  console.log('[Migration] Starting migrations...');

  // Initialize database
  initDatabase(dbPath !== undefined ? { dbPath } : {});

  // Create migrations table
  createMigrationsTable();

  // Get pending migrations
  const pendingMigrations = getPendingMigrations();

  if (pendingMigrations.length === 0) {
    console.log('[Migration] No pending migrations');
    return;
  }

  console.log(`[Migration] Found ${pendingMigrations.length} pending migration(s)`);

  // Apply each pending migration
  for (const migration of pendingMigrations) {
    applyMigration(migration);
  }

  console.log('[Migration] All migrations completed');
}

/**
 * Get migration status
 */
export function getMigrationStatus(dbPath?: string): {
  applied: string[];
  pending: string[];
} {
  initDatabase(dbPath !== undefined ? { dbPath } : {});
  createMigrationsTable();

  return {
    applied: getAppliedMigrations(),
    pending: getPendingMigrations(),
  };
}

/**
 * Rollback the last migration (for development only)
 * Note: This is a simplified rollback that just removes the migration record.
 * In production, you would need proper down migrations.
 */
export function rollbackLastMigration(): void {
  const sqlite = getSqlite();
  if (!sqlite) {
    throw new Error('Database not initialized');
  }

  const lastMigration = sqlite
    .prepare('SELECT name FROM _migrations ORDER BY id DESC LIMIT 1')
    .get() as Migration | undefined;

  if (!lastMigration) {
    console.log('[Migration] No migrations to rollback');
    return;
  }

  console.log(`[Migration] Rolling back: ${lastMigration.name}`);
  console.log(
    '[Migration] Warning: This only removes the migration record. Manual cleanup may be required.'
  );

  sqlite.prepare('DELETE FROM _migrations WHERE name = ?').run(lastMigration.name);

  console.log(`[Migration] Rolled back: ${lastMigration.name}`);
}

// CLI support
if (import.meta.url === `file://${process.argv[1]}`) {
  const command = process.argv[2] || 'run';
  const dbPath = process.argv[3];

  switch (command) {
    case 'run':
      runMigrations(dbPath)
        .then(() => {
          closeDatabase();
          process.exit(0);
        })
        .catch((error) => {
          console.error('[Migration] Error:', error);
          closeDatabase();
          process.exit(1);
        });
      break;

    case 'status': {
      const status = getMigrationStatus(dbPath);
      console.log('\n=== Migration Status ===');
      console.log('\nApplied migrations:');
      status.applied.forEach((m) => console.log(`  ✓ ${m}`));
      console.log('\nPending migrations:');
      status.pending.forEach((m) => console.log(`  ○ ${m}`));
      closeDatabase();
      break;
    }

    case 'rollback':
      initDatabase(dbPath !== undefined ? { dbPath } : {});
      rollbackLastMigration();
      closeDatabase();
      break;

    default:
      console.log('Usage: migrate.ts [run|status|rollback] [dbPath]');
      process.exit(1);
  }
}
