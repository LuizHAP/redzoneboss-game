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

export const prospectKinds = [
  'fan_page',
  'podcast',
  'fantasy',
  'creator',
  'video',
  'player',
  'community',
  'media',
] as const;
export const prospectChannels = [
  'x',
  'discord',
  'reddit',
  'forum',
  'steam',
  'podcast',
  'youtube',
  'instagram',
  'tiktok',
  'site',
  'other',
] as const;
export const prospectLanguages = ['pt', 'en', 'other'] as const;
export const prospectBands = ['0-1k', '1k-10k', '10k-50k', '50k+', 'unknown'] as const;
export const prospectStatuses = [
  'new',
  'dm_sent',
  'follow_up',
  'replied',
  'accepted',
  'declined',
  'stalled',
  'qualified',
  'approved',
  'contacted',
  'do_not_contact',
] as const;
export const prospectSources = ['paste', 'bot'] as const;

// The prospects of the partner program and where each one stands: the X accounts the Grok bot
// finds, and the people, communities and media found elsewhere, whose messages an admin sends by
// hand. On X the handle is the account's; elsewhere it is a slug of the channel and the name.
// With no policy, nobody reads or writes it through the data API; the admin panel and the bot's
// route do.
export const partnerProspects = pgTable(
  'partner_prospects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    handle: text('handle').notNull().unique(),
    channel: text('channel', { enum: prospectChannels }).notNull().default('x'),
    url: text('url'),
    urlKey: text('url_key').unique(),
    language: text('language', { enum: prospectLanguages }),
    sourceUrl: text('source_url'),
    lastContactAt: timestamp('last_contact_at', { withTimezone: true }),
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
    check(
      'partner_prospects_handle_format',
      sql`(${table.channel} = 'x' and ${table.handle} ~ '^[a-z0-9_]{1,15}$')
        or (${table.channel} <> 'x' and ${table.handle} ~ '^[a-z0-9_-]{1,60}$')`
    ),
    check('partner_prospects_ref_format', sql`${table.ref} ~ '^[a-z0-9-]{2,40}$'`),
    check('partner_prospects_score_range', sql`${table.score} between 1 and 5`),
    enumCheck('partner_prospects_kind_check', table.kind, prospectKinds),
    enumCheck('partner_prospects_channel_check', table.channel, prospectChannels),
    check(
      'partner_prospects_language_check',
      sql`${table.language} is null or ${table.language} in ('pt', 'en', 'other')`
    ),
    enumCheck('partner_prospects_band_check', table.band, prospectBands),
    enumCheck('partner_prospects_status_check', table.status, prospectStatuses),
    enumCheck('partner_prospects_source_check', table.source, prospectSources),
  ]
).enableRLS();

export type PartnerProspect = typeof partnerProspects.$inferSelect;
export type ProspectStatus = (typeof prospectStatuses)[number];
export type ProspectKind = (typeof prospectKinds)[number];
export type ProspectChannel = (typeof prospectChannels)[number];
export type ProspectBand = (typeof prospectBands)[number];
