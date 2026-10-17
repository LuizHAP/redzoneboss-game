import { sql } from 'drizzle-orm';
import { pgPolicy, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { anonRole, serviceRole } from 'drizzle-orm/supabase';

// Written by the site's partner form with its public or service key; nobody reads it through the
// API, only the owner in Studio.
export const partnerApplications = pgTable(
  'partner_applications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    profileUrl: text('profile_url').notNull(),
    platform: text('platform').notNull(),
    audience: text('audience').notNull(),
    message: text('message'),
    consentedAt: timestamp('consented_at', { withTimezone: true }).notNull(),
    source: text('source').notNull().default('website'),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  () => [
    pgPolicy('partner_applications_anon_insert', {
      for: 'insert',
      to: anonRole,
      withCheck: sql`true`,
    }),
    pgPolicy('partner_applications_service_insert', {
      for: 'insert',
      to: serviceRole,
      withCheck: sql`true`,
    }),
  ]
).enableRLS();

export type PartnerApplication = typeof partnerApplications.$inferSelect;
