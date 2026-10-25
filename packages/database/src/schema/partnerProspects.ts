import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { users } from './users';

export const prospectKinds = ['fan_page', 'podcast', 'fantasy', 'creator', 'video'] as const;
export const prospectBands = ['0-1k', '1k-10k', '10k-50k', '50k+'] as const;
export const prospectStatuses = [
  'new',
  'dm_sent',
  'follow_up',
  'replied',
  'accepted',
  'declined',
  'stalled',
] as const;
export const prospectSources = ['paste', 'bot'] as const;

// The X accounts the Grok bot finds for the partner program, and where each one stands. With no
// policy, nobody reads or writes it through the data API; the admin panel and the bot's route do.
export const partnerProspects = pgTable(
  'partner_prospects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    handle: text('handle').notNull().unique(),
    name: text('name').notNull(),
    kind: text('kind', { enum: prospectKinds }).notNull(),
    followers: integer('followers'),
    followersVerified: boolean('followers_verified').notNull().default(false),
    engagement: text('engagement'),
    lastPostOn: date('last_post_on'),
    why: text('why'),
    score: smallint('score').notNull(),
    band: text('band', { enum: prospectBands }).notNull(),
    ref: text('ref').unique(),
    review: boolean('review').notNull().default(false),
    notes: text('notes'),
    dm: text('dm'),
    followUp: text('follow_up'),
    round: date('round'),
    source: text('source', { enum: prospectSources }).notNull(),
    addedBy: uuid('added_by').references(() => users.id, { onDelete: 'set null' }),
    status: text('status', { enum: prospectStatuses }).notNull().default('new'),
    statusAt: timestamp('status_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('partner_prospects_handle_format', sql`${table.handle} ~ '^[a-z0-9_]{1,15}$'`),
    check('partner_prospects_ref_format', sql`${table.ref} ~ '^[a-z0-9-]{2,40}$'`),
    check('partner_prospects_score_range', sql`${table.score} between 1 and 5`),
    enumCheck('partner_prospects_kind_check', table.kind, prospectKinds),
    enumCheck('partner_prospects_band_check', table.band, prospectBands),
    enumCheck('partner_prospects_status_check', table.status, prospectStatuses),
    enumCheck('partner_prospects_source_check', table.source, prospectSources),
  ]
).enableRLS();

export type PartnerProspect = typeof partnerProspects.$inferSelect;
export type ProspectStatus = (typeof prospectStatuses)[number];
export type ProspectKind = (typeof prospectKinds)[number];
export type ProspectBand = (typeof prospectBands)[number];
