# Data Model: Coach job security

All four tables are new, so the previous release never reads or writes them.

## career_job_standings

One row per game of the career's team that moved the trust.

| Column                                     | Type             | Notes                                          |
| ------------------------------------------ | ---------------- | ---------------------------------------------- |
| id                                         | text, PK         | uuid                                           |
| career_id                                  | text, FK careers |                                                |
| season_id                                  | text, FK seasons |                                                |
| team_id                                    | text, FK teams   | the team coached at the time                   |
| game_id                                    | text, FK games   | unique with career_id: once per game           |
| week                                       | integer          |                                                |
| owner, fans, locker_room                   | integer 0-100    | after the game                                 |
| owner_delta, fans_delta, locker_room_delta | integer          | the change this game moved                     |
| job_score                                  | integer 0-100    | after the game                                 |
| factors                                    | jsonb            | codes of the biggest reasons, see the contract |
| created_at                                 | timestamptz      |                                                |

Index: (career_id, week). Absence of a row for a career means "starting values".

## career_season_goals

| Column                        | Type                          | Notes |
| ----------------------------- | ----------------------------- | ----- |
| career_id, season_id, team_id | PK together                   |       |
| goal                          | text, check in the four goals |       |
| strength_rank                 | integer 1-32                  |       |
| expected_win_rate             | numeric                       |       |

## career_dismissals

| Column                              | Type                                          | Notes                                        |
| ----------------------------------- | --------------------------------------------- | -------------------------------------------- |
| id                                  | text, PK                                      | uuid                                         |
| career_id                           | text, FK careers                              |                                              |
| season_id                           | text, FK seasons                              |                                              |
| team_id                             | text, FK teams                                | the team that dismissed                      |
| week                                | integer                                       |                                              |
| reason                              | text, check `losing_streak` or `black_monday` |                                              |
| owner, fans, locker_room, job_score | integer                                       | at the moment                                |
| created_at, resolved_at             | timestamptz                                   | `resolved_at` null while the offers are open |

Unique partial index: one unresolved dismissal per career (`resolved_at is null`).

## career_job_offers

| Column                            | Type                       | Notes                        |
| --------------------------------- | -------------------------- | ---------------------------- |
| id                                | text, PK                   | uuid                         |
| dismissal_id                      | text, FK career_dismissals |                              |
| team_id                           | text, FK teams             | unique with dismissal_id     |
| position                          | integer                    | order shown                  |
| strength_rank, wins, losses, ties | integer                    | frozen when offered          |
| goal                              | text                       | the goal its owner would set |
| accepted_at                       | timestamptz                | null until chosen            |

## State

`active` coach, `dismissed` (an unresolved dismissal exists), back to `active` when an offer is
accepted. The career row itself keeps `status = 'active'`.
