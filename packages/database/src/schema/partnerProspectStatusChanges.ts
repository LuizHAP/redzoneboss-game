import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { partnerProspects, prospectStatuses } from './partnerProspects';
import { users } from './users';

// Every status a prospect took, with who set it and when.
export const partnerProspectStatusChanges = pgTable(
  'partner_prospect_status_changes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    prospectId: uuid('prospect_id')
      .notNull()
      .references(() => partnerProspects.id, { onDelete: 'cascade' }),
    status: text('status', { enum: prospectStatuses }).notNull(),
    changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    enumCheck('partner_prospect_status_changes_status_check', table.status, prospectStatuses),
    index('partner_prospect_status_changes_prospect_idx').on(table.prospectId, table.createdAt),
  ]
).enableRLS();

export type PartnerProspectStatusChange = typeof partnerProspectStatusChanges.$inferSelect;
