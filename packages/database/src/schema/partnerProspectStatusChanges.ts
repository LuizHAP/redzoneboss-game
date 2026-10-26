import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { partnerProspects, prospectStatuses } from './partnerProspects';
import { users } from './users';

export const statusChangeSources = ['admin', 'bot'] as const;

// Every status a prospect took, with who set it and when: an admin in the panel, or the Grok bot.
export const partnerProspectStatusChanges = pgTable(
  'partner_prospect_status_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    prospectId: uuid('prospect_id')
      .notNull()
      .references(() => partnerProspects.id, { onDelete: 'cascade' }),
    status: text('status', { enum: prospectStatuses }).notNull(),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    source: text('source', { enum: statusChangeSources }).notNull().default('admin'),
    note: text('note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    enumCheck('partner_prospect_status_changes_status_check', table.status, prospectStatuses),
    enumCheck('partner_prospect_status_changes_source_check', table.source, statusChangeSources),
    check('partner_prospect_status_changes_note_length', sql`char_length(${table.note}) <= 500`),
    index('partner_prospect_status_changes_prospect_idx').on(table.prospectId, table.createdAt),
  ]
).enableRLS();

export type PartnerProspectStatusChange = typeof partnerProspectStatusChanges.$inferSelect;
export type StatusChangeSource = (typeof statusChangeSources)[number];
