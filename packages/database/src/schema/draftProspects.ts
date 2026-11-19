import { boolean, index, integer, pgTable, primaryKey, text } from 'drizzle-orm/pg-core';

import { drafts } from './drafts';
import { enumCheck } from './enumCheck';
import { positions } from './players';

export const potentialGrades = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D'] as const;

// A prospect is not a player until drafted, so no market read sees him or his real rating.
export const draftProspects = pgTable(
  'draft_prospects',
  {
    draftId: text('draft_id')
      .notNull()
      .references(() => drafts.id),
    id: text('id').notNull(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    position: text('position', { enum: positions }).notNull(),
    age: integer('age').notNull(),
    height: integer('height').notNull(),
    weight: integer('weight').notNull(),
    college: text('college').notNull(),
    overallRating: integer('overall_rating').notNull(),
    potential: text('potential', { enum: potentialGrades }).notNull(),
    rangeLow: integer('range_low').notNull(),
    rangeHigh: integer('range_high').notNull(),
    rank: integer('rank').notNull(),
    drafted: boolean('drafted').notNull().default(false),
  },
  (table) => [
    primaryKey({ columns: [table.draftId, table.id] }),
    enumCheck('draft_prospects_position_check', table.position, positions),
    enumCheck('draft_prospects_potential_check', table.potential, potentialGrades),
    index('draft_prospects_board_idx').on(table.draftId, table.drafted, table.rank),
  ]
).enableRLS();

export type DraftProspect = typeof draftProspects.$inferSelect;
export type NewDraftProspect = typeof draftProspects.$inferInsert;
