# Data Model: The Game Without State in the Server's Memory

Two new tables, both written only by the server (RLS on, no policies, like `plays` and
`team_game_stats`). Generated from the Drizzle schema into one new migration.

## `live_games` (research D2, D3)

| Column       | Type                                                       | Note                                                              |
| ------------ | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| `game_id`    | text, primary key, references `games.id` on delete cascade | one row per game that kicked off                                  |
| `snap`       | integer, not null                                          | game-changing requests made so far; the next request must name it |
| `situation`  | jsonb, not null                                            | the worker's changing fields, below                               |
| `answer`     | jsonb                                                      | the last request's answer, returned to a retry of it              |
| `updated_at` | timestamptz, not null, default now()                       |                                                                   |

`situation` holds what `BackgroundGameWorker` (`services/backgroundGameSimulation/types.ts:38-103`)
changes during a game:

- score and per-quarter scores: `homeScore`, `awayScore`, `homeByQuarter`, `awayByQuarter`;
- clock: `quarter`, `timeRemaining` (seconds), `clockRunning`;
- ball: `down`, `distance`, `yardLine` (offense-relative), `possession`;
- `homeTimeouts`, `awayTimeouts`, `secondHalfReceiver`;
- overtime: `isOvertime`, `overtimeNumber`, `homeTeamHasPossessedInOT`, `awayTeamHasPossessedInOT`,
  `overtimeState`;
- `playCount`, `isCompleted`, `lastPlayDescription`, `lastScoringTeam`, `lastHighlight`;
- stats kept during the game: `homeStats`, `awayStats`, `playersWithStats` (as an array);
- the conditions rolled at kickoff: `modifiers` (today's `sharedModifiers`).

Not saved, reloaded by every request: rosters, play generator, player names and ratings, team
abbreviations, `overtimeConfig`, the random generator (research D4).

A Zod schema validates `situation` when it is read, so a row written by older code fails loudly
instead of playing on with missing fields.

## `decided_plays` (research D5)

| Column                      | Type                                          | Note                                                                             |
| --------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| `game_id`                   | text, references `games.id` on delete cascade | one of the week's other games                                                    |
| `ordinal`                   | integer                                       | the play's order in its game; primary key with `game_id`                         |
| `elapsed_start`             | integer                                       | game-clock seconds elapsed when the play started (overtime continues past 3,600) |
| `row`                       | jsonb                                         | the `plays` row it becomes when revealed                                         |
| `home_score`, `away_score`  | integer                                       | the score after it                                                               |
| `quarter`, `time_remaining` | integer                                       | the clock after it                                                               |
| `is_final`                  | boolean                                       | the game's last play                                                             |
| `highlight`                 | jsonb                                         | the highlight the week's scoreboard shows, when there is one                     |
| `last_scoring_team`         | text (`home`, `away`)                         | the team the scoreboard marks as the last to score, when one has                 |
| `revealed`                  | boolean, default false                        | moved into `plays` already                                                       |

Index on (`game_id`, `revealed`, `elapsed_start`) for the reveal query.

**Rules**

- A game's decided plays are written once, all together, and only while the game is `scheduled`;
  deciding a game that already has them does nothing (FR-011). The same transaction puts the game
  `in_progress` (quarter 1, 15:00), so the Central's instant simulation skips it and the week does
  not advance past it before its reveal ends.
- Every row a snap writes (the play and its follow-ups) shares the snap's `elapsed_start` and the
  score, clock, highlight and last scoring team the snap left, so a snap is revealed whole.
- A reveal moves plays with `elapsed_start` < the live game's elapsed time (all of them when the live
  game is over or the week advances), in `ordinal` order, inside the player's snap transaction, and
  finalizes a game whose `is_final` play was revealed.
- Rows stay after the reveal; the table is per season's games and is cleared with them by a season
  reset (`resetSeason` already deletes a season's plays).
