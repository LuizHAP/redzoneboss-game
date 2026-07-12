import type { Config } from 'drizzle-kit';

/**
 * Drizzle Kit Configuration
 *
 * This configuration is used by drizzle-kit for:
 * - Generating migrations from schema changes
 * - Pushing schema directly to database (development only)
 * - Opening Drizzle Studio for database visualization
 *
 * @see https://orm.drizzle.team/kit-docs/config-reference
 *
 * Migration Workflow:
 * 1. Modify schema files in ./src/db/schema/
 * 2. Run: npm run db:generate (creates migration SQL)
 * 3. Run: npm run db:migrate (applies migrations)
 *
 * See docs/DATABASE_MIGRATIONS.md for full documentation.
 */
export default {
  // Schema definition files
  schema: './src/db/schema/schema.ts',

  // Output directory for generated migrations
  out: './src/db/migrations',

  // Database dialect
  dialect: 'sqlite',

  // Database connection credentials
  dbCredentials: {
    url: process.env.DATABASE_PATH || './data/endzone.db',
  },

  // Strict mode for better type safety
  strict: true,

  // Verbose output during operations
  verbose: true,

  // Tables to include (all tables)
  tablesFilter: ['!_migrations'], // Exclude internal migration tracking table

  // Breakpoints in generated SQL for manual review
  breakpoints: true,
} satisfies Config;
