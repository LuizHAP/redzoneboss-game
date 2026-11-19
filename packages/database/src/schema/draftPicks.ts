import { index, integer, pgTable, primaryKey, text, uniqueIndex } from 'drizzle-orm/pg-core';

import { drafts } from './drafts';
import { enumCheck } from './enumCheck';
import { teams } from './teams';

export const draftPickOutcomes = ['pending', 'drafted', 'passed'] as const;
export const draftPickMakers = ['coach', 'auto', 'ai'] as const;
export const draftPassReasons = ['no_cap_space', 'coach'] as const;

export const draftPicks = pgTable(
  'draft_picks',
  {
    draftId: text('draft_id')
      .notNull()
      .references(() => drafts.id),
    overall: integer('overall').notNull(),
    round: integer('round').notNull(),
    pickInRound: integer('pick_in_round').notNull(),
    teamId: text('team_id')
      .notNull()
      .references(() => teams.id),
    outcome: text('outcome', { enum: draftPickOutcomes }).notNull().default('pending'),
    prospectId: text('prospect_id'),
    madeBy: text('made_by', { enum: draftPickMakers }),
    passReason: text('pass_reason', { enum: draftPassReasons }),
  },
  (table) => [
    primaryKey({ columns: [table.draftId, table.overall] }),
    enumCheck('draft_picks_outcome_check', table.outcome, draftPickOutcomes),
    enumCheck('draft_picks_made_by_check', table.madeBy, draftPickMakers),
    enumCheck('draft_picks_pass_reason_check', table.passReason, draftPassReasons),
    index('draft_picks_team_idx').on(table.draftId, table.teamId),
    uniqueIndex('draft_picks_prospect_unique').on(table.draftId, table.prospectId),
  ]
).enableRLS();

export type DraftPick = typeof draftPicks.$inferSelect;
export type NewDraftPick = typeof draftPicks.$inferInsert;
