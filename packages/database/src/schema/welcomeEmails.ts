import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { enumCheck } from './enumCheck';
import { gameInvites } from './gameInvites';
import { users } from './users';

export const welcomeEmailStatuses = [
  'sending',
  'sent',
  'delayed',
  'delivered',
  'bounced',
  'complained',
  'failed',
] as const;

// Each welcome email sent to an invite, and the delivery state the email service last reported.
export const welcomeEmails = pgTable(
  'welcome_emails',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    inviteEmail: text('invite_email')
      .notNull()
      .references(() => gameInvites.email, { onDelete: 'cascade' }),
    sentBy: uuid('sent_by').references(() => users.id, { onDelete: 'set null' }),
    providerId: text('provider_id').unique(),
    status: text('status', { enum: welcomeEmailStatuses }).notNull().default('sending'),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    statusAt: timestamp('status_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    enumCheck('welcome_emails_status_check', table.status, welcomeEmailStatuses),
    index('welcome_emails_invite_idx').on(table.inviteEmail, table.createdAt.desc()),
  ]
).enableRLS();

export type WelcomeEmail = typeof welcomeEmails.$inferSelect;
export type WelcomeEmailStatus = (typeof welcomeEmailStatuses)[number];
