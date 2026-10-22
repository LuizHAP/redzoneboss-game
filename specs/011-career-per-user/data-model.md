# Data Model: One Career per Player

## New: `careers`

| Column       | Type              | Rules                                |
| ------------ | ----------------- | ------------------------------------ |
| `id`         | text, primary key | uuid                                 |
| `user_id`    | uuid → `users.id` | required                             |
| `team_id`    | text → `teams.id` | required; the career's team (FR-008) |
| `status`     | text              | `active` or `ended`                  |
| `started_at` | timestamptz       | default now()                        |
| `ended_at`   | timestamptz       | null while active                    |

- At most one `active` career per user: partial unique index on `user_id` where `status = 'active'`
  (FR-002).
- Row-level security on, no policies (FR-009).
- The current season (FR-001) is the career's latest season (`seasons.career_id`); a column
  pointing back at it would make the two tables reference each other. The phase is that season's `status` (`regular`, `playoffs`, `completed`), not a
  copy.

State: `active` → `ended` when the player leaves the team (FR-010). An ended career is never read
by the game and never becomes active again.

## New: `career_players`

| Column                 | Type                | Rules                      |
| ---------------------- | ------------------- | -------------------------- |
| `career_id`            | text → `careers.id` | part of the primary key    |
| `player_id`            | text → `players.id` | part of the primary key    |
| `team_id`              | text → `teams.id`   | null for a free agent      |
| `status`               | text                | the players' status values |
| `salary`               | double precision    | required                   |
| `contract_years`       | integer             | required                   |
| `is_starter`           | boolean             | default false              |
| `depth_chart_position` | integer             | default 1                  |

- Primary key `(career_id, player_id)`; index `(career_id, team_id)` for a team's roster.
- Copied from `players` when the career starts (D4); only the game's roster changes write it.
- Row-level security on, no policies.

## Changed: `seasons`

- New `career_id` text → `careers.id`, null for the base season (D1).
- The unique constraint on `year` becomes unique `(career_id, year)` plus a partial unique index on
  `year` where `career_id is null` (one base season per year).

## Unchanged, now owned through the season

`games` (via `season_id`), `plays`, `live_games`, `decided_plays`, `team_game_stats` (via
`game_id`), `team_stats`, `player_stats` (via `season_id`). No column changes.

## Unchanged, shared base data

`teams`, `stadiums`, `league_rules`, `league_identity`, `players` (identity, ratings, and the base
roster columns the Express still uses), `player_attributes`, `feature_flags`.

## Changed policy: `users`

`users_select_public` (`using (true)`) is dropped; `users_select_own` remains (FR-014).

## Space per career (SC-004)

| Data                                        | Rows (season)            | Kept                         |
| ------------------------------------------- | ------------------------ | ---------------------------- |
| `career_players`                            | ~2,500                   | always                       |
| `games`, `team_stats`                       | 272 + 32                 | always                       |
| `team_game_stats`, `player_stats`           | ~544 + ~1,700            | always                       |
| `plays` of the career's own games           | ~17 × 150                | always                       |
| `plays`, `decided_plays` of the other games | ~15 × 150 each, per week | until the week advances (D7) |
