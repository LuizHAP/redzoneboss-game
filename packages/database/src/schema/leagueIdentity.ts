import { sql } from 'drizzle-orm';
import { pgPolicy, pgTable, text } from 'drizzle-orm/pg-core';
import { anonRole, authenticatedRole } from 'drizzle-orm/supabase';

// The site reads the one row with its public key. Only the labels live here: teams.conference keeps
// the codes AFC and NFC.
export const leagueIdentity = pgTable(
  'league_identity',
  {
    id: text('id').primaryKey(),
    leagueName: text('league_name').notNull(),
    leagueShortName: text('league_short_name').notNull(),
    afcName: text('afc_name').notNull(),
    nfcName: text('nfc_name').notNull(),
    afcFullName: text('afc_full_name').notNull(),
    nfcFullName: text('nfc_full_name').notNull(),
    finalGameName: text('final_game_name').notNull(),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  () => [
    pgPolicy('league_identity_read', {
      for: 'select',
      to: [anonRole, authenticatedRole],
      using: sql`true`,
    }),
  ]
).enableRLS();

export type LeagueIdentityRow = typeof leagueIdentity.$inferSelect;
