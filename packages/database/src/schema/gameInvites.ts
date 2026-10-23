import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Who may sign up and play while the game is closed to the public. The owner fills it in the SQL
// Editor; with no policy, nobody reads or writes it through the data API.
export const gameInvites = pgTable(
  'game_invites',
  {
    email: text('email').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('game_invites_email_lowercase', sql`${table.email} = lower(${table.email})`)]
).enableRLS();

export type GameInvite = typeof gameInvites.$inferSelect;
