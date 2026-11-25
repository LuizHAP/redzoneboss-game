import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { partnerProspects, prospectChannels } from './partnerProspects';
import { users } from './users';

// Each time a prospect was contacted, by hand or by the Grok bot: when, where and the text sent.
// It stays when the prospect's personal data is erased, so nobody is contacted twice.
export const partnerProspectContacts = pgTable(
  'partner_prospect_contacts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    prospectId: uuid('prospect_id')
      .notNull()
      .references(() => partnerProspects.id, { onDelete: 'cascade' }),
    channel: text('channel', { enum: prospectChannels }).notNull(),
    message: text('message'),
    contactedAt: timestamp('contacted_at', { withTimezone: true }).notNull().defaultNow(),
    markedBy: uuid('marked_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (table) => [
    enumCheck('partner_prospect_contacts_channel_check', table.channel, prospectChannels),
    check('partner_prospect_contacts_message_length', sql`char_length(${table.message}) <= 4000`),
    index('partner_prospect_contacts_prospect_idx').on(table.prospectId, table.contactedAt),
  ]
).enableRLS();

export type PartnerProspectContact = typeof partnerProspectContacts.$inferSelect;
