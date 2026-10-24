import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './users';

// Who may sign up and play while the game is closed to the public. The admin panel fills it (the
// owner's SQL Editor did before); with no policy, nobody reads or writes it through the data API.
// A revoked invite stays for its history and counts as no invite.
export const gameInvites = pgTable(
  'game_invites',
  {
    email: text('email').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    invitedBy: uuid('invited_by').references(() => users.id, { onDelete: 'set null' }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (table) => [check('game_invites_email_lowercase', sql`${table.email} = lower(${table.email})`)]
).enableRLS();

export type GameInvite = typeof gameInvites.$inferSelect;
