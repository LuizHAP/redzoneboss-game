import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './users';

// The accounts that open /admin. The owner adds them in the SQL Editor; with no policy, nobody
// reads or writes it through the data API.
export const admins = pgTable('admins', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

export type Admin = typeof admins.$inferSelect;
