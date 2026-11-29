# Data Model: AI Teams Fire Their Coaches

Two new tables in one generated migration (`yarn db:generate`, name `ai_coach_firings`). Nothing is
dropped, renamed or made stricter on an existing table, so the previous release runs on the new
schema (FR-017, constitution V). Both tables enable row level security, as every table of the schema
does (`.enableRLS()`); the game reads them through the server's connection.

## `coach_firings` (new)

Declared in `packages/database/src/schema/coachFirings.ts`. An AI team let its coach go on a season's
Black Monday. The career's own dismissal stays in `career_dismissals`.

| Column        | Type                                    | Rule                                                                                |
| ------------- | --------------------------------------- | ----------------------------------------------------------------------------------- |
| `id`          | `text`, primary key                     | `uuidv4()`                                                                          |
| `season_id`   | `text`, not null, FK `seasons.id`       | The career's season (seasons belong to a career)                                    |
| `team_id`     | `text`, not null, FK `teams.id`         | The team that fired                                                                 |
| `week`        | `integer`, not null                     | The week that closed the regular season                                             |
| `reason`      | `text`, not null                        | `job_score` or `owner` (check `coach_firings_reason_check` through `enumCheck`)     |
| `wins`        | `integer`, not null                     | The regular season's record                                                         |
| `losses`      | `integer`, not null                     |                                                                                     |
| `ties`        | `integer`, not null                     |                                                                                     |
| `goal`        | `text`, not null                        | One of `jobGoals`, from the team's roster strength rank (check through `enumCheck`) |
| `owner`       | `integer`, not null                     | The final trust, 0 to 100                                                           |
| `fans`        | `integer`, not null                     | 0 to 100                                                                            |
| `locker_room` | `integer`, not null                     | 0 to 100                                                                            |
| `job_score`   | `integer`, not null                     | `jobScore(trust)` of the final trust                                                |
| `created_at`  | `text`, not null, default `now()::text` |                                                                                     |

Keys: unique index `coach_firings_season_team_unique` on `(season_id, team_id)` (once per team and
season, FR-004), index `coach_firings_team_id_idx` on `team_id` (the foreign-key index career
deletion needs), check `coach_firings_trust_range_check` for the three trusts between 0 and 100.

Written by `judgeLeagueCoaches` with `onConflictDoNothing`. Removed with the career's seasons by
`deleteSeasonRows.ts` (FR-016).

`reason` values are a new exported tuple `coachFiringReasons = ['job_score', 'owner']` in the same
file; the shared type `CoachFiringReason` in `packages/shared/src/types/job.ts` has the same two.

## `career_employed_offers` (new)

Declared in `packages/database/src/schema/careerEmployedOffers.ts`. A team that fired its coach
offers the job to the career's coach, who still has his own. It is not a `career_dismissals` row, so
`verifyPlayer` never marks the career dismissed.

| Column              | Type                                    | Rule                                                                                       |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `id`                | `text`, primary key                     | `uuidv4()`                                                                                 |
| `career_id`         | `text`, not null, FK `careers.id`       |                                                                                            |
| `season_id`         | `text`, not null, FK `seasons.id`       | The season whose Black Monday made it                                                      |
| `team_id`           | `text`, not null, FK `teams.id`         | The offering team, one of that season's `coach_firings`                                    |
| `strength_rank`     | `integer`, not null                     | The offering team's roster strength rank, 1 to 32                                          |
| `own_strength_rank` | `integer`, not null                     | The career's team rank when the offer was made, for the rank gap of the events             |
| `wins`              | `integer`, not null                     | The offering team's record                                                                 |
| `losses`            | `integer`, not null                     |                                                                                            |
| `ties`              | `integer`, not null                     |                                                                                            |
| `goal`              | `text`, not null                        | The goal the new owner would set, `goalForRank(strength_rank)` (check through `enumCheck`) |
| `job_score`         | `integer`, not null                     | The player's job score when the offer was made (at least `EMPLOYED_OFFER.MIN_SCORE`)       |
| `status`            | `text`, not null, default `waiting`     | `waiting`, `taken`, `declined`, `expired` (check through `enumCheck`)                      |
| `created_at`        | `text`, not null, default `now()::text` |                                                                                            |
| `answered_at`       | `text`, nullable                        | Set when taken or declined                                                                 |
| `moved_at`          | `text`, nullable                        | Set when the season's completion moved the career to `team_id`                             |

Keys: unique index `career_employed_offers_career_season_unique` on `(career_id, season_id)` (one per
career and season, FR-010), indexes `career_employed_offers_season_id_idx` and
`career_employed_offers_team_id_idx` (foreign-key indexes for deletion).

Written by `offerEmployedJob` (insert, `onConflictDoNothing`), `answerEmployedOffer` and
`completeEmployedOffer` (updates). Removed with the career by `deleteJobAndPressRows.ts` (FR-016).

### State of an offer

```text
 (none) ──Black Monday, career employed, score ≥ 50, at least one AI firing──▶ waiting
 waiting ──Take the job──▶ taken ──season completed──▶ taken + moved_at (career moves)
 waiting ──Decline──▶ declined
 waiting ──season completed without an answer──▶ expired
```

| From      | To                      | By                                   | Changes besides the row       |
| --------- | ----------------------- | ------------------------------------ | ----------------------------- |
| (none)    | `waiting`               | `offerEmployedJob`, the closing week | nothing                       |
| `waiting` | `taken`                 | `answerEmployedOffer('accept')`      | nothing (FR-012)              |
| `waiting` | `declined`              | `answerEmployedOffer('decline')`     | nothing                       |
| `waiting` | `expired`               | `completeEmployedOffer`              | nothing                       |
| `taken`   | `taken`, `moved_at` set | `completeEmployedOffer`              | `careers.team_id` = `team_id` |

`declined`, `expired` and a moved `taken` are final. A `taken` offer is never taken back (FR-012).

## Existing rows this feature writes

| Table                 | Written by                                      | What                                                                                           |
| --------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `league_news`         | `writeCoachingNews`                             | One row per firing, `type` `coaching`, importance 2 (AI) or 3 (the player's), dedupe key below |
| `careers`             | `completeEmployedOffer`                         | `team_id`, only for a `taken` offer when the season is completed                               |
| `career_season_goals` | `startNewTeamSeason` through `ensureSeasonGoal` | The new season's row for the new team with `start_trust` 50 (`JOB_START.NEW_TEAM`)             |

No other table is read in a new way: the games (`games`), the ranks (rosters through
`loadTeamStrength`), the teams' names (`teams`), and the player's standings
(`career_job_standings`) were read before.

## News item (a `league_news` row)

| Field        | Value                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------- |
| `type`       | `coaching`                                                                                    |
| `importance` | 2 for an AI firing, 3 for the player's own dismissal                                          |
| `week`       | The week that closed the regular season (Black Monday), or the week of a mid-season dismissal |
| `teamIds`    | `[teamId]`; the item is `yours` when it is the career's team                                  |
| `playerIds`  | `[]` (AI teams have no named coach)                                                           |
| `gameId`     | `null`                                                                                        |
| `dedupeKey`  | `<seasonId>:<week>:coaching:<teamId>`                                                         |

Wording in `contracts/newsCoaching.md`.

## Types

In `packages/shared/src/types/job.ts` (shared by the league and the website):

```ts
export const COACH_FIRING_REASONS = ['job_score', 'owner'] as const;
export type CoachFiringReason = (typeof COACH_FIRING_REASONS)[number];

export const EMPLOYED_OFFER_STATUSES = ['waiting', 'taken', 'declined', 'expired'] as const;
export type EmployedOfferStatus = (typeof EMPLOYED_OFFER_STATUSES)[number];

/** What the Central and the offer screen read: only a waiting or a taken offer exists as a view. */
export interface EmployedOfferView extends JobOffer {
  status: 'waiting' | 'taken';
  /** The team the career coaches now, for the screen's sentences */
  currentTeam: HubTeamSummary;
}
```

`JobOffer` (id, team with conference and division, `strengthRank`, `record`, `goal`) is RED-14's
existing type and is reused as it is. `NEWS_TYPES` in `types/news.ts` gains `'coaching'`.

In `packages/league/src/domains/job/leagueJudgement/types.ts` (pure inputs and outputs):

```ts
export interface RegularResult {
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
}

export interface TeamSeasonReplay {
  teamId: string;
  trust: JobTrust;
  score: number;
  record: { wins: number; losses: number; ties: number };
  goal: JobGoal;
}

export interface AiFiring extends TeamSeasonReplay {
  reason: CoachFiringReason;
}
```

In `packages/league/src/domains/job/employedOffer/types.ts`:

```ts
export interface EmployedOfferFacts {
  /** The career team's strength rank minus the offering team's: positive when the offer is stronger */
  rankGap: number;
  jobScore: number;
}
```

## Named values

In `packages/league/src/domains/job/jobThresholds/jobThresholds.ts`, next to RED-14's:

```ts
export const EMPLOYED_OFFER = { MIN_SCORE: STATUS_FROM.STABLE } as const;
```

A first guess to tune by playing (spec Assumptions); tests read it, never the literal 50. The AI
judging adds no threshold: it reads `DISMISSAL.BLACK_MONDAY_SCORE_UNDER`,
`DISMISSAL.BLACK_MONDAY_OWNER_UNDER`, `JOB_START.NEW_CAREER` and `JOB_START.NEW_TEAM` unchanged.

## Validation

| Rule                                                | Where it holds                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| A team has at most one firing per season            | `coach_firings_season_team_unique`                                 |
| A career has at most one offer per season           | `career_employed_offers_career_season_unique`                      |
| `reason`, `goal` and `status` hold a known value    | `enumCheck` constraints                                            |
| The trusts stay between 0 and 100                   | `coach_firings_trust_range_check`                                  |
| Only the career's own waiting offer can be answered | `answerEmployedOffer`'s `where` and the 409                        |
| An offer never exists for a dismissed career        | `offerEmployedJob` reads `readOpenDismissal` after `recordWeekJob` |
