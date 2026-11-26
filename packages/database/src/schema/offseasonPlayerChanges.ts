import { boolean, index, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { players } from './players';
import { seasons } from './seasons';
import { teams } from './teams';

// What one offseason did to each player of a career, kept with the season it opened.
export const offseasonPlayerChanges = pgTable(
  'offseason_player_changes',
  {
    seasonId: text('season_id')
      .notNull()
      .references(() => seasons.id),
    playerId: text('player_id')
      .notNull()
      .references(() => players.id),
    teamId: text('team_id').references(() => teams.id),
    age: integer('age').notNull(),
    ratingBefore: integer('rating_before').notNull(),
    ratingAfter: integer('rating_after').notNull(),
    retired: boolean('retired').notNull().default(false),
    replacedBy: text('replaced_by').references(() => players.id),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.seasonId, table.playerId] }),
    seasonTeamIndex: index('offseason_player_changes_season_team_idx').on(
      table.seasonId,
      table.teamId
    ),
    playerIndex: index('offseason_player_changes_player_id_idx').on(table.playerId),
    replacedByIndex: index('offseason_player_changes_replaced_by_idx').on(table.replacedBy),
  })
).enableRLS();

export type OffseasonPlayerChange = typeof offseasonPlayerChanges.$inferSelect;
export type NewOffseasonPlayerChange = typeof offseasonPlayerChanges.$inferInsert;
