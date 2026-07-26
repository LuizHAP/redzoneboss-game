# Database Migration Management Guide

This document establishes the official workflow and best practices for managing database schema changes in the Endzone Simulator project using Drizzle ORM migrations.

## Table of Contents

- [Overview](#overview)
- [Migration Workflow](#migration-workflow)
- [Available Commands](#available-commands)
- [Local Development](#local-development)
- [Supabase Production](#supabase-production)
- [Best Practices](#best-practices)
- [Rollback Strategy](#rollback-strategy)
- [Troubleshooting](#troubleshooting)
- [Team Coordination](#team-coordination)

---

## Overview

### Golden Rule

> **NEVER modify the database directly.** All schema changes MUST go through the migration system.

This project uses a **migration-only approach** for all database changes:

1. **Schema Definition**: Define tables in TypeScript files (`packages/backend/src/db/schema/*.ts`)
2. **Migration Generation**: Generate SQL migrations from schema changes
3. **Migration Application**: Apply migrations to update the database

### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Schema Files (TypeScript)                    │
│  packages/backend/src/db/schema/*.ts                            │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼ npm run db:generate
┌─────────────────────────────────────────────────────────────────┐
│                    Migration Files (SQL)                         │
│  packages/backend/src/db/migrations/*.sql                       │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼ npm run db:migrate
┌─────────────────────────────────────────────────────────────────┐
│                      Database (SQLite)                           │
│  packages/backend/data/endzone.db                               │
└─────────────────────────────────────────────────────────────────┘
```

---

## Migration Workflow

### Step 1: Modify Schema Files

Edit the appropriate schema file in `packages/backend/src/db/schema/`:

```typescript
// Example: Adding a new column to players table
// packages/backend/src/db/schema/players.ts

export const players = sqliteTable('players', {
  // ... existing columns
  injuryStatus: text('injury_status').default('healthy'), // NEW COLUMN
});
```

### Step 2: Generate Migration

Run the migration generator to create a new SQL migration file:

```bash
# From project root
npm run db:generate

# Or from backend package
cd packages/backend
npm run db:generate
```

This creates a new migration file like `0003_add_injury_status.sql` in the migrations folder.

### Step 3: Review Generated Migration

**Always review the generated SQL** before applying:

```bash
cat packages/backend/src/db/migrations/0003_*.sql
```

Check for:

- Correct column definitions
- Appropriate default values
- Proper constraints
- Data migration needs (UPDATE statements)

### Step 4: Apply Migration

```bash
# Apply all pending migrations
npm run db:migrate

# Check migration status
npm run db:migrate:status
```

### Step 5: Verify Changes

```bash
# Verify seed data still works
npm run db:seed:verify

# Run tests to ensure nothing broke
npm run test:backend
```

---

## Available Commands

### Root Level Commands

| Command                     | Description                             |
| --------------------------- | --------------------------------------- |
| `npm run db:migrate`        | Run all pending migrations              |
| `npm run db:migrate:status` | Check applied and pending migrations    |
| `npm run db:seed`           | Seed database with initial data         |
| `npm run db:seed:fresh`     | Clear and reseed all data               |
| `npm run db:seed:verify`    | Verify seed data counts                 |
| `npm run db:generate`       | Generate migration from schema changes  |
| `npm run db:push`           | Push schema changes directly (dev only) |
| `npm run db:check`          | Verify schema matches database          |

### Backend Package Commands

| Command                       | Description                                   |
| ----------------------------- | --------------------------------------------- |
| `npm run db:migrate`          | Run pending migrations                        |
| `npm run db:migrate:status`   | Show migration status                         |
| `npm run db:migrate:rollback` | Rollback last migration (dev only)            |
| `npm run db:generate`         | Generate new migration                        |
| `npm run db:studio`           | Open Drizzle Studio for visual DB exploration |

---

## Local Development

### Initial Setup

```bash
# 1. Install dependencies
npm install

# 2. Run migrations to create schema
npm run db:migrate

# 3. Seed with initial data
npm run db:seed
```

### Daily Workflow

```bash
# 1. Pull latest changes
git pull

# 2. Apply any new migrations
npm run db:migrate

# 3. Check if seed data needs updating
npm run db:seed:verify
```

### Database Location

- **SQLite File**: `packages/backend/data/endzone.db`
- **WAL Files**: `endzone.db-shm`, `endzone.db-wal` (auto-created)

### Reset Database

To completely reset your local database:

```bash
# Remove database files
rm -rf packages/backend/data/endzone.db*

# Re-run migrations and seed
npm run db:migrate
npm run db:seed
```

---

## Supabase Production

### Environment Setup

Ensure your `.env` file has Supabase credentials:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### Migration Strategy for Supabase

For Supabase (PostgreSQL), migrations need to be adapted:

1. **Generate SQLite migration** as usual
2. **Adapt SQL for PostgreSQL** syntax differences if needed
3. **Apply via Supabase Dashboard** or CLI

> **Note**: Currently this project uses SQLite for local development. Future Supabase integration will require PostgreSQL-compatible migrations.

### Key Differences: SQLite vs PostgreSQL

| Feature        | SQLite                 | PostgreSQL                                 |
| -------------- | ---------------------- | ------------------------------------------ |
| Auto-increment | `INTEGER PRIMARY KEY`  | `SERIAL` or `GENERATED ALWAYS AS IDENTITY` |
| Boolean        | `INTEGER (0/1)`        | `BOOLEAN`                                  |
| Text           | `TEXT`                 | `TEXT` or `VARCHAR`                        |
| Timestamps     | `TEXT` with datetime() | `TIMESTAMPTZ`                              |
| Enums          | `CHECK` constraints    | Native `ENUM` types                        |

---

## Best Practices

### DO

- ✅ **Always modify schema files first**, then generate migrations
- ✅ **Review generated migrations** before applying
- ✅ **Include data migrations** when needed (UPDATE statements)
- ✅ **Test migrations locally** before committing
- ✅ **Commit migrations** with your schema changes
- ✅ **Use descriptive migration names** (e.g., `add_player_injury_status`)
- ✅ **Add default values** for new non-nullable columns
- ✅ **Run seed verification** after migrations

### DON'T

- ❌ **Never modify the database directly** (no SQL clients, no direct ALTER TABLE)
- ❌ **Never edit applied migrations** (create a new one instead)
- ❌ **Never delete migration files** that have been applied
- ❌ **Never skip the migration workflow** for "quick fixes"
- ❌ **Avoid renaming columns** without a data migration strategy
- ❌ **Don't add non-nullable columns without defaults** to tables with existing data

### Handling Existing Data

When adding new columns to tables with existing data:

```sql
-- GOOD: Add column with default
ALTER TABLE players ADD COLUMN injury_status TEXT DEFAULT 'healthy';

-- Then optionally update existing rows
UPDATE players SET injury_status = 'healthy' WHERE injury_status IS NULL;

-- BAD: Add non-nullable column without default (will fail)
ALTER TABLE players ADD COLUMN injury_status TEXT NOT NULL;
```

---

## Rollback Strategy

### Development Environment

```bash
# Rollback last migration (removes tracking record only)
npm run db:migrate:rollback

# Then manually revert schema changes if needed
# Or reset database completely:
rm -rf packages/backend/data/endzone.db*
npm run db:migrate
npm run db:seed
```

### Production Rollback

For production rollbacks, create a **new forward migration** that reverts changes:

```sql
-- 0004_revert_injury_status.sql
-- Revert the injury_status column addition

ALTER TABLE players DROP COLUMN injury_status;
```

> **Important**: SQLite has limited ALTER TABLE support. Some rollbacks may require recreating tables.

### Complex Rollback Pattern (SQLite)

For complex rollbacks in SQLite:

```sql
-- 1. Create new table without the column
CREATE TABLE players_new AS SELECT id, name, team_id FROM players;

-- 2. Drop old table
DROP TABLE players;

-- 3. Rename new table
ALTER TABLE players_new RENAME TO players;

-- 4. Recreate indexes
CREATE INDEX idx_players_team_id ON players(team_id);
```

---

## Troubleshooting

### "Migration already applied"

If a migration was partially applied or the tracking is out of sync:

```bash
# Check current status
npm run db:migrate:status

# If needed, manually remove from tracking (dev only)
sqlite3 packages/backend/data/endzone.db "DELETE FROM _migrations WHERE name = '0003_problem_migration.sql'"
```

### Schema Drift Detection

Check if your database matches the expected schema:

```bash
npm run db:check
```

If drift is detected:

1. Compare actual schema with expected
2. Create a migration to fix discrepancies
3. Document what caused the drift

### Foreign Key Violations

If you get foreign key errors during migration:

```bash
# Temporarily disable foreign keys (use with caution)
PRAGMA foreign_keys = OFF;
-- Your migration statements --
PRAGMA foreign_keys = ON;
```

### Migration Order Issues

Migrations run in alphabetical order. Use numbered prefixes:

- `0001_initial_schema.sql`
- `0002_add_player_roster_fields.sql`
- `0003_add_injury_tracking.sql`

---

## Team Coordination

### Before Starting Schema Work

1. **Pull latest changes** and apply migrations
2. **Communicate** with team about planned changes
3. **Check for pending PRs** with schema changes

### Conflict Resolution

If two developers create migrations for the same table:

1. **Merge changes** into one migration if possible
2. **Sequence migrations** properly (renumber if needed)
3. **Test combined migrations** on fresh database

### Code Review Checklist

When reviewing PRs with migrations:

- [ ] Schema files updated correctly
- [ ] Migration generated (not hand-written without reason)
- [ ] Default values provided for new columns
- [ ] Data migration included if needed
- [ ] Rollback strategy documented for complex changes
- [ ] Tests pass with new schema
- [ ] Seed data updated if necessary

### Branch Strategy

```
main
  └── feature/add-injury-tracking
       ├── Update: schema/players.ts
       ├── Add: migrations/0003_add_injury_tracking.sql
       └── Update: seeds/players.ts (if needed)
```

---

## Migration Tracking

The project uses a custom `_migrations` table to track applied migrations:

```sql
CREATE TABLE _migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

Query current state:

```bash
npm run db:migrate:status
```

Or directly:

```bash
sqlite3 packages/backend/data/endzone.db "SELECT * FROM _migrations ORDER BY id"
```

---

## Quick Reference

```bash
# The Holy Trinity of Database Changes
1. Edit:     packages/backend/src/db/schema/*.ts
2. Generate: npm run db:generate
3. Apply:    npm run db:migrate

# Verify everything works
npm run db:seed:verify
npm run test:backend
```

---

## Additional Resources

- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Drizzle Kit CLI](https://orm.drizzle.team/kit-docs/overview)
- [SQLite Documentation](https://www.sqlite.org/docs.html)
- [Supabase Documentation](https://supabase.com/docs)

---

_Last updated: Auto-generated by migration management system_
