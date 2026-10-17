import { sql } from 'drizzle-orm';
import { boolean, pgPolicy, pgTable, text } from 'drizzle-orm/pg-core';
import { anonRole, authenticatedRole } from 'drizzle-orm/supabase';

// The site reads these with its public key to know whether the game is open, so anyone may read
// them; only the database owner changes them.
export const featureFlags = pgTable(
  'feature_flags',
  {
    key: text('key').primaryKey(),
    enabled: boolean('enabled').notNull().default(false),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  () => [
    pgPolicy('feature_flags_read', {
      for: 'select',
      to: [anonRole, authenticatedRole],
      using: sql`true`,
    }),
  ]
).enableRLS();

export type FeatureFlag = typeof featureFlags.$inferSelect;
