# Local Database Architecture

## Technical Overview

Esta documentação detalha a arquitetura técnica do sistema de banco de dados local para o aplicativo Electron Endzone Simulator.

## System Components

### Core Components Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Electron Application                      │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (React)                                         │
│  └─ hooks/useDatabase.ts                                   │
├─────────────────────────────────────────────────────────────────┤
│  Electron Main Process                                      │
│  ├─ database-manager.ts                                     │
│  ├─ database-backup.ts                                     │
│  └─ database-updater.ts                                    │
├─────────────────────────────────────────────────────────────────┤
│  Backend Server (Express)                                   │
│  ├─ database-initializer.ts                                 │
│  ├─ version-manager.ts                                      │
│  └─ auto-migrator.ts                                      │
├─────────────────────────────────────────────────────────────────┤
│  Database Layer                                             │
│  ├─ connection.ts                                          │
│  ├─ schema/                                               │
│  ├─ migrations/                                           │
│  └─ seeds/                                                │
└─────────────────────────────────────────────────────────────────┘
```

### Module Structure

```
packages/backend/src/db/
├── connection.ts                 # Database connection management
├── initializer.ts              # Database initialization
├── versioning.ts               # Version control system
├── migrations/
│   ├── migrate.ts              # Migration runner
│   ├── meta-schema.ts          # Metadata table schema
│   ├── auto-migrator.ts       # Automatic migration system
│   └── *.sql                  # Migration files
├── seeds/
│   ├── seeder.ts              # Seed runner
│   ├── seed-manager.ts        # Seed version management
│   ├── run-seed.ts           # CLI interface
│   └── data/                 # Seed data files
└── schema/
    ├── index.ts               # Schema exports
    ├── teams.ts               # Team definitions
    ├── players.ts             # Player definitions
    └── ...                   # Other tables
```

## Component Details

### 1. Database Initializer

```typescript
// packages/backend/src/db/initializer.ts

export interface DatabaseConfig {
  dbPath?: string;
  inMemory?: boolean;
  autoInitialize?: boolean;
  backupBeforeMigrations?: boolean;
  verbose?: boolean;
}

export interface DatabaseInitResult {
  isNewDatabase: boolean;
  migrationsApplied: string[];
  seedVersion: string;
  migrationVersion: string;
  backupPath?: string;
  initializedAt: Date;
  errors?: string[];
}

export class DatabaseInitializer {
  private config: DatabaseConfig;
  private db: DrizzleDB;
  
  constructor(config: DatabaseConfig = {}) {
    this.config = { ...this.getDefaultConfig(), ...config };
  }
  
  async initialize(): Promise<DatabaseInitResult> {
    const result: DatabaseInitResult = {
      isNewDatabase: false,
      migrationsApplied: [],
      seedVersion: '',
      migrationVersion: '',
      initializedAt: new Date(),
    };
    
    try {
      // 1. Setup environment
      await this.setupEnvironment();
      
      // 2. Create backup if needed
      if (this.config.backupBeforeMigrations && await this.databaseExists()) {
        result.backupPath = await this.createBackup();
      }
      
      // 3. Initialize database connection
      this.db = await this.connect();
      
      // 4. Check if this is a new database
      result.isNewDatabase = await this.checkIfNewDatabase();
      
      // 5. Apply migrations
      result.migrationsApplied = await this.applyMigrations();
      
      // 6. Apply seeds if needed
      result.seedVersion = await this.applySeedsIfNeeded();
      
      // 7. Update metadata
      await this.updateMetadata(result);
      
      return result;
    } catch (error) {
      if (result.backupPath) {
        await this.restoreFromBackup(result.backupPath);
      }
      throw error;
    }
  }
  
  private async setupEnvironment(): Promise<void> {
    if (this.config.dbPath && !this.config.inMemory) {
      const dbDir = path.dirname(this.config.dbPath);
      await fs.ensureDir(dbDir);
    }
  }
  
  private async connect(): Promise<DrizzleDB> {
    return initDatabase({
      dbPath: this.config.dbPath,
      inMemory: this.config.inMemory,
    });
  }
  
  private async checkIfNewDatabase(): Promise<boolean> {
    if (this.config.inMemory) return true;
    
    const exists = fs.existsSync(this.config.dbPath!);
    if (!exists) return true;
    
    // Check if metadata table exists
    try {
      await this.db.select().from(migrationMeta).limit(1);
      return false;
    } catch {
      return true; // Table doesn't exist, treat as new
    }
  }
  
  private async applyMigrations(): Promise<string[]> {
    // Usar sistema de migração existente
    const { getMigrationStatus, runMigrations } = await import('./migrations/migrate');
    const status = getMigrationStatus(this.config.dbPath);
    
    if (status.pending.length > 0) {
      await runMigrations(this.config.dbPath);
      return status.pending;
    }
    
    return [];
  }
  
  private async applySeedsIfNeeded(): Promise<string> {
    const versionManager = new VersionManager(this.db);
    const currentVersion = await versionManager.getCurrentVersion();
    const latestSeedVersion = getLatestSeedVersion();
    
    if (!currentVersion || currentVersion.seedVersion !== latestSeedVersion) {
      const { seedAll } = await import('./seeds');
      await seedAll({ 
        clearExisting: !currentVersion,
        verbose: this.config.verbose 
      });
      return latestSeedVersion;
    }
    
    return currentVersion.seedVersion;
  }
  
  private async updateMetadata(result: DatabaseInitResult): Promise<void> {
    const versionManager = new VersionManager(this.db);
    await versionManager.setVersion({
      seedVersion: result.seedVersion,
      migrationVersion: getLatestMigrationVersion(),
      appVersion: process.env.npm_package_version || '1.0.0',
    });
  }
  
  private async createBackup(): Promise<string> {
    // Integration com Electron backup system no futuro
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = this.config.dbPath!.replace(/\.db$/, `-backup-${timestamp}.db`);
    
    await fs.copy(this.config.dbPath!, backupPath);
    console.log(`[Database] Created backup: ${backupPath}`);
    
    return backupPath;
  }
  
  private async restoreFromBackup(backupPath: string): Promise<void> {
    await fs.copy(backupPath, this.config.dbPath!);
    console.log(`[Database] Restored from backup: ${backupPath}`);
  }
}

// Factory function
export async function initializeDatabase(config?: DatabaseConfig): Promise<DatabaseInitResult> {
  const initializer = new DatabaseInitializer(config);
  return await initializer.initialize();
}
```

### 2. Version Manager

```typescript
// packages/backend/src/db/versioning.ts
import { getDatabase } from './connection';
import { migrationMeta } from './migrations/meta-schema';

export interface DatabaseVersion {
  id?: number;
  seedVersion: string;
  migrationVersion: string;
  appVersion: string;
  appliedAt: Date;
  createdAt: Date;
}

export interface VersionConfig {
  seedVersion: string;
  migrationVersion: string;
  appVersion: string;
}

export class VersionManager {
  private db: DrizzleDB;
  
  constructor(db: DrizzleDB) {
    this.db = db;
  }
  
  async getCurrentVersion(): Promise<DatabaseVersion | null> {
    try {
      const meta = await this.db
        .select()
        .from(migrationMeta)
        .orderBy(desc(migrationMeta.id))
        .limit(1);
      
      if (meta.length === 0) return null;
      
      return {
        id: meta[0].id,
        seedVersion: meta[0].seedVersion,
        migrationVersion: meta[0].migrationVersion,
        appVersion: meta[0].appVersion,
        appliedAt: new Date(meta[0].seedAppliedAt),
        createdAt: new Date(meta[0].createdAt),
      };
    } catch (error) {
      console.warn('[VersionManager] Failed to get current version:', error);
      return null;
    }
  }
  
  async setVersion(config: VersionConfig): Promise<void> {
    try {
      await this.db.insert(migrationMeta).values({
        seedVersion: config.seedVersion,
        seedAppliedAt: new Date().toISOString(),
        appVersion: config.appVersion,
        migrationVersion: config.migrationVersion,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[VersionManager] Failed to set version:', error);
      throw error;
    }
  }
  
  async needsUpdate(): Promise<boolean> {
    const current = await this.getCurrentVersion();
    if (!current) return true;
    
    const latestSeed = getLatestSeedVersion();
    const latestMigration = getLatestMigrationVersion();
    
    return current.seedVersion !== latestSeed || 
           current.migrationVersion !== latestMigration;
  }
}

// Utility functions
export function getLatestSeedVersion(): string {
  try {
    const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
    return packageJson.database?.seedVersion || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

export function getLatestMigrationVersion(): string {
  try {
    const migrationFiles = fs.readdirSync('./migrations')
      .filter(f => f.endsWith('.sql'))
      .sort();
    
    if (migrationFiles.length === 0) return '0000_initial';
    
    const latest = migrationFiles[migrationFiles.length - 1];
    return latest.replace('.sql', '');
  } catch {
    return '0000_initial';
  }
}
```

## Data Flow Architecture

### Application Startup Flow

```
┌─────────────────┐
│ Electron App     │
│ Start           │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Setup Database │
│ Path           │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Backend Server  │
│ Initialize     │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Database       │
│ Initializer    │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Check if DB    │
│ Exists         │
└─────────┬───────┘
    Yes    │ No
           ▼
    ┌─────────────────┐
    │ Create New DB  │
    └─────────┬───────┘
              │
              ▼
    ┌─────────────────┐
    │ Apply          │
    │ Migrations     │
    └─────────┬───────┘
              │
              ▼
    ┌─────────────────┐
    │ Apply Seeds    │
    └─────────┬───────┘
              │
              ▼
    ┌─────────────────┐
    │ Record Meta    │
    └─────────┬───────┘
              │
              ▼
    ┌─────────────────┐
    │ Server Ready   │
    └─────────────────┘
```

### Migration Update Flow

```
┌─────────────────┐
│ App Update     │
│ Detected       │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Create Backup  │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Check Versions │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Apply Pending  │
│ Migrations    │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Apply Pending  │
│ Seeds          │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Update Meta    │
└─────────┬───────┘
          │
          ▼
┌─────────────────┐
│ Cleanup Old    │
│ Backups        │
└─────────────────┘
```

## Database Schema Design

### Metadata Tables

```sql
-- Migration tracking table (além da _migrations existente)
CREATE TABLE __migration_meta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seed_version TEXT NOT NULL,
  seed_applied_at TEXT NOT NULL,
  app_version TEXT NOT NULL,
  migration_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### Database Configuration

```typescript
// packages/backend/src/config/database.ts

export const DATABASE_CONFIG = {
  // Connection settings
  connectionTimeout: 30000,
  busyTimeout: 5000,
  maxConnections: 1, // SQLite limitation
  
  // Migration settings
  maxMigrationRetries: 3,
  migrationTimeoutMs: 30000,
  
  // Backup settings
  maxBackupCount: 10,
  backupCompressionEnabled: true,
  
  // Performance settings
  enableWAL: true,
  enableForeignKeys: true,
  cacheSize: 2000,
  
  // Paths (resolved at runtime)
  get dataDir(): string {
    return process.env.DATABASE_PATH ? 
      path.dirname(process.env.DATABASE_PATH) : 
      path.join(process.cwd(), 'data');
  },
  
  get migrationsDir(): string {
    return path.join(__dirname, '../migrations');
  },
  
  get seedsDir(): string {
    return path.join(__dirname, '../seeds');
  },
};
```

## Error Handling Strategy

### Error Categories

```typescript
export enum DatabaseErrorType {
  INITIALIZATION_ERROR = 'INITIALIZATION_ERROR',
  MIGRATION_ERROR = 'MIGRATION_ERROR',
  SEED_ERROR = 'SEED_ERROR',
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  CORRUPTION_ERROR = 'CORRUPTION_ERROR',
  PERMISSION_ERROR = 'PERMISSION_ERROR',
  DISK_SPACE_ERROR = 'DISK_SPACE_ERROR',
}

export class DatabaseError extends Error {
  constructor(
    type: DatabaseErrorType,
    message: string,
    public readonly details?: any
  ) {
    super(`[${type}] ${message}`);
    this.name = 'DatabaseError';
  }
}
```

---

*Last updated: 2025-01-15*
*Version: 1.0.0*