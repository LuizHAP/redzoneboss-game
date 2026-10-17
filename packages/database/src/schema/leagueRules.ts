import { sql } from 'drizzle-orm';
import { check, doublePrecision, integer, pgTable, text } from 'drizzle-orm/pg-core';

export const leagueRules = pgTable(
  'league_rules',
  {
    id: text('id').primaryKey(),
    salaryCap: doublePrecision('salary_cap').notNull(),
    salaryFloor: doublePrecision('salary_floor').notNull(),
    rookieMinimumSalary: doublePrecision('rookie_minimum_salary').notNull(),
    veteranMinimumSalary: doublePrecision('veteran_minimum_salary').notNull(),
    activeRosterLimit: integer('active_roster_limit').notNull(),
    practiceSquadLimit: integer('practice_squad_limit').notNull(),
    regularSeasonWeeks: integer('regular_season_weeks').notNull(),
    playoffWildCardsPerConference: integer('playoff_wild_cards_per_conference').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`now()::text`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`now()::text`),
  },
  (table) => ({
    salaryCapCheck: check('league_rules_salary_cap_check', sql`${table.salaryCap} > 0`),
    salaryFloorCheck: check(
      'league_rules_salary_floor_check',
      sql`${table.salaryFloor} > 0 AND ${table.salaryFloor} <= ${table.salaryCap}`
    ),
    rookieMinimumCheck: check(
      'league_rules_rookie_minimum_salary_check',
      sql`${table.rookieMinimumSalary} > 0`
    ),
    veteranMinimumCheck: check(
      'league_rules_veteran_minimum_salary_check',
      sql`${table.veteranMinimumSalary} > 0`
    ),
    activeRosterCheck: check(
      'league_rules_active_roster_limit_check',
      sql`${table.activeRosterLimit} > 0`
    ),
    practiceSquadCheck: check(
      'league_rules_practice_squad_limit_check',
      sql`${table.practiceSquadLimit} >= 0`
    ),
    regularSeasonWeeksCheck: check(
      'league_rules_regular_season_weeks_check',
      sql`${table.regularSeasonWeeks} > 0`
    ),
    wildCardsCheck: check(
      'league_rules_playoff_wild_cards_per_conference_check',
      sql`${table.playoffWildCardsPerConference} BETWEEN 0 AND 12`
    ),
  })
).enableRLS();

export type LeagueRules = typeof leagueRules.$inferSelect;
export type NewLeagueRules = typeof leagueRules.$inferInsert;
