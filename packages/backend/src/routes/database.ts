import { Router, Request, Response } from 'express';

import { getSqlite, initDatabase, getMigrationStatus, seedAll, verifySeedData } from '@/db/db';
import { asyncHandler } from '@/middleware/asyncHandler';

const router = Router();

/**
 * GET /database/status
 * Returns the current database status and schema information
 */
router.get(
  '/status',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      // Initialize database if not already done
      initDatabase();

      const sqlite = getSqlite();
      if (!sqlite) {
        res.status(500).json({
          status: 'error',
          message: 'Database not initialized',
        });
        return;
      }

      // Get migration status
      const migrationStatus = getMigrationStatus();

      // Get table list
      const tables = sqlite
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
        )
        .all() as { name: string }[];

      // Get table counts
      const tableCounts: Record<string, number> = {};
      for (const table of tables) {
        const result = sqlite.prepare(`SELECT COUNT(*) as count FROM ${table.name}`).get() as {
          count: number;
        };
        tableCounts[table.name] = result.count;
      }

      res.json({
        status: 'connected',
        database: 'SQLite',
        tables: tables.map((t) => t.name),
        tableCounts,
        migrations: {
          applied: migrationStatus.applied,
          pending: migrationStatus.pending,
        },
      });
    } catch (error) {
      console.error('[Database Route] Error:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  })
);

/**
 * GET /database/schema
 * Returns the schema information for all tables
 */
router.get(
  '/schema',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      initDatabase();

      const sqlite = getSqlite();
      if (!sqlite) {
        res.status(500).json({
          status: 'error',
          message: 'Database not initialized',
        });
        return;
      }

      // Get all tables (exclude sqlite internal tables and migration tracking table)
      // Note: Underscore is a wildcard in SQL LIKE, so we use ESCAPE to treat it literally
      const tables = sqlite
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_migrations' ESCAPE '\\' ORDER BY name"
        )
        .all() as { name: string }[];

      const schema: Record<
        string,
        { columns: { name: string; type: string; notnull: boolean; pk: boolean }[] }
      > = {};

      for (const table of tables) {
        const columns = sqlite.prepare(`PRAGMA table_info(${table.name})`).all() as {
          name: string;
          type: string;
          notnull: number;
          pk: number;
        }[];

        schema[table.name] = {
          columns: columns.map((col) => ({
            name: col.name,
            type: col.type,
            notnull: col.notnull === 1,
            pk: col.pk === 1,
          })),
        };
      }

      res.json({
        status: 'success',
        schema,
      });
    } catch (error) {
      console.error('[Database Route] Error:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  })
);

/**
 * POST /database/migrate
 * Run pending migrations
 */
router.post(
  '/migrate',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      const { runMigrations } = await import('../db/migrations/migrate');
      await runMigrations();

      const migrationStatus = getMigrationStatus();

      res.json({
        status: 'success',
        message: 'Migrations completed',
        migrations: migrationStatus,
      });
    } catch (error) {
      console.error('[Database Route] Migration error:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  })
);

/**
 * POST /database/seed
 * Seed the database with NFL data
 * Query params:
 *   - fresh: boolean - If true, clears existing data before seeding
 */
router.post(
  '/seed',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const fresh = req.query.fresh === 'true';

      const result = await seedAll({
        clearExisting: fresh,
        verbose: false,
      });

      if (result.success) {
        res.json({
          status: 'success',
          message: fresh ? 'Database seeded with fresh data' : 'Database seeded',
          data: {
            stadiums: result.stadiums,
            teams: result.teams,
            players: result.players,
            seasons: result.seasons,
            teamStats: result.teamStats,
            duration: result.duration,
          },
        });
      } else {
        res.status(500).json({
          status: 'error',
          message: 'Seeding failed',
          errors: result.errors,
        });
      }
    } catch (error) {
      console.error('[Database Route] Seed error:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  })
);

/**
 * GET /database/seed/verify
 * Verify seed data counts
 */
router.get(
  '/seed/verify',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      initDatabase();
      const counts = await verifySeedData();

      const expected = {
        stadiums: 32,
        teams: 32,
        players: 1696, // 53 players per team * 32 teams
        seasons: 6,
        teamStats: 192, // 32 teams * 6 seasons
      };

      const isValid =
        counts.stadiums >= expected.stadiums &&
        counts.teams >= expected.teams &&
        counts.players >= expected.players;

      res.json({
        status: isValid ? 'success' : 'warning',
        message: isValid ? 'Data verification passed' : 'Some data may be missing',
        current: counts,
        expected,
        valid: isValid,
      });
    } catch (error) {
      console.error('[Database Route] Verify error:', error);
      res.status(500).json({
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  })
);

export const databaseRouter = router;
