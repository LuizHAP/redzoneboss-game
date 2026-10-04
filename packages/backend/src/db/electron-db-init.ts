import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { APP_VERSION } from '@endzone/shared/constants/app';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

import { stadiums, teams, players, seasons, teamStats } from './schema/schema';
import {
  stadiumsData,
  teamsData,
  generateAllPlayers,
  seasonsData,
  generateTeamStats,
} from './seeds/data/data';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ElectronDbConfig {
  userDataPath: string;
  verbose?: boolean;
}

let electronDb: ReturnType<typeof drizzle> | null = null;
let electronSqlite: Database.Database | null = null;

export async function initElectronDatabase(
  config: ElectronDbConfig
): Promise<ReturnType<typeof drizzle>> {
  const dbDir = path.join(config.userDataPath, 'database');
  const dbPath = path.join(dbDir, 'endzone.db');

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  electronSqlite = new Database(dbPath);
  electronSqlite.pragma('foreign_keys = ON');
  electronSqlite.pragma('journal_mode = WAL');

  electronDb = drizzle(electronSqlite, {
    schema: { stadiums, teams, players, seasons, teamStats },
  });

  if (config.verbose) {
    console.log('[ElectronDB] Database initialized at:', dbPath);
  }

  const migrationsNeeded = await checkMigrationsNeeded();
  if (migrationsNeeded) {
    if (config.verbose) {
      console.log('[ElectronDB] Running migrations...');
    }
    await runMigrations();
  }

  const seedNeeded = await checkSeedNeeded();
  if (seedNeeded) {
    if (config.verbose) {
      console.log('[ElectronDB] Applying initial seed...');
    }
    await seedAll();
  }

  await registerMetaData();

  if (config.verbose) {
    console.log('[ElectronDB] Initialization complete');
  }

  return electronDb;
}

function listMigrationFiles(): string[] {
  return fs
    .readdirSync(path.join(__dirname, 'migrations'))
    .filter((file) => file.endsWith('.sql'))
    .sort();
}

// An installed app keeps its database across updates, so every new migration file must run.
async function checkMigrationsNeeded(): Promise<boolean> {
  if (!electronSqlite) return true;
  try {
    const applied = new Set(
      electronSqlite
        .prepare('SELECT name FROM _migrations')
        .all()
        .map((row: unknown) => (row as { name: string }).name)
    );
    return listMigrationFiles().some((file) => !applied.has(file));
  } catch {
    return true;
  }
}

async function runMigrations(): Promise<void> {
  if (!electronDb || !electronSqlite) throw new Error('Database not initialized');

  const migrationsDir = path.join(__dirname, 'migrations');
  const sqlite = electronSqlite;

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const appliedMigrations = new Set(
    sqlite
      .prepare('SELECT name FROM _migrations')
      .all()
      .map((row: unknown) => (row as { name: string }).name)
  );

  for (const file of listMigrationFiles()) {
    if (!appliedMigrations.has(file)) {
      const migrationPath = path.join(migrationsDir, file);
      const migrationSql = fs.readFileSync(migrationPath, 'utf-8');

      console.log(`[Migration] Applying: ${file}`);

      sqlite.transaction(() => {
        sqlite.exec(migrationSql);
        sqlite.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
      })();

      console.log(`[Migration] Applied: ${file}`);
    }
  }
}

async function checkSeedNeeded(): Promise<boolean> {
  if (!electronSqlite) return true;
  try {
    const result = electronSqlite.prepare('SELECT COUNT(*) as count FROM teams').get() as {
      count: number;
    };
    return result.count === 0;
  } catch {
    return true;
  }
}

async function seedAll(): Promise<void> {
  if (!electronDb || !electronSqlite) throw new Error('Database not initialized');

  console.log('[Seed] Seeding stadiums...');
  await electronDb.insert(stadiums).values(stadiumsData).onConflictDoNothing();

  console.log('[Seed] Seeding teams...');
  await electronDb.insert(teams).values(teamsData).onConflictDoNothing();

  console.log('[Seed] Seeding players...');
  const playersData = generateAllPlayers();
  const batchSize = 100;
  for (let i = 0; i < playersData.length; i += batchSize) {
    const batch = playersData.slice(i, i + batchSize);
    await electronDb.insert(players).values(batch).onConflictDoNothing();
  }

  console.log('[Seed] Seeding seasons...');
  await electronDb.insert(seasons).values(seasonsData).onConflictDoNothing();

  console.log('[Seed] Seeding team stats...');
  for (const season of seasonsData) {
    const isCompleted = season.status === 'completed';
    const stats = generateTeamStats(season.id, isCompleted);
    await electronDb.insert(teamStats).values(stats).onConflictDoNothing();
  }

  console.log('[Seed] Initial seed applied');
}

async function registerMetaData(): Promise<void> {
  if (!electronSqlite) throw new Error('Database not initialized');

  const latestMigration = '0005_add_onboarding_fields.sql';

  electronSqlite.exec(`
    CREATE TABLE IF NOT EXISTS __migration_meta (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seed_version TEXT NOT NULL,
      seed_applied_at TEXT NOT NULL,
      app_version TEXT NOT NULL,
      migration_version TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const existingMeta = electronSqlite
    .prepare('SELECT * FROM __migration_meta ORDER BY id DESC LIMIT 1')
    .get() as unknown;

  if (!existingMeta) {
    electronSqlite
      .prepare(
        `
      INSERT INTO __migration_meta (seed_version, seed_applied_at, app_version, migration_version)
      VALUES (?, ?, ?, ?)
    `
      )
      .run('1.0.0', new Date().toISOString(), APP_VERSION, latestMigration.replace('.sql', ''));

    console.log('[Meta] Registered initial migration metadata');
  }
}

export function getElectronDatabase(): ReturnType<typeof drizzle> | null {
  return electronDb;
}

export function getElectronSqlite(): Database.Database | null {
  return electronSqlite;
}

export function closeElectronDatabase(): void {
  if (electronSqlite) {
    electronSqlite.close();
    electronSqlite = null;
    electronDb = null;
    console.log('[ElectronDB] Connection closed');
  }
}
