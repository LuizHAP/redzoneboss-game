# Data Model: Game Data on Supabase Postgres

The tables keep their names, columns and meaning. This file lists only what changes when they move to
Postgres, plus the one new table. Type decisions are explained in [research.md](./research.md) R5.

## Changes to existing tables

| Table                                       | Change                                                                                                                                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| all game tables                             | `ENABLE ROW LEVEL SECURITY`, no policies (R15)                                                                                                                                                                                   |
| all tables with `created_at` / `updated_at` | default `now()::text` instead of the literal `'CURRENT_TIMESTAMP'`                                                                                                                                                               |
| `players`                                   | `salary` becomes `double precision`; `is_starter` becomes `boolean`; `position` and `status` get a `CHECK` with today's lists                                                                                                    |
| `plays`                                     | new `sequence integer generated always as identity`, the play order (replaces `rowid`, R8); `is_scoring` becomes `boolean`; `play_type` gets a `CHECK`                                                                           |
| `team_game_stats`                           | new `UNIQUE (game_id, team_id)` (R5, FR-023)                                                                                                                                                                                     |
| `games`                                     | `status` gets a `CHECK`                                                                                                                                                                                                          |
| `seasons`                                   | `status` gets a `CHECK`                                                                                                                                                                                                          |
| `teams`                                     | `conference` and `division` get a `CHECK`                                                                                                                                                                                        |
| `users`                                     | the real project's existing table is adopted (spec FR-014): `id` becomes `uuid`, the dates `timestamptz`, `email` is required, plus its `phone_number`, `profile_picture_url` and `date_of_birth`; `favorite_team_id` stays text |
| `stadiums`                                  | `surface_type` and `roof_type` get a `CHECK`                                                                                                                                                                                     |
| `game_settings`                             | `local_storage_migrated` becomes `boolean`                                                                                                                                                                                       |
| `user_settings`                             | `sound_enabled`, `notifications_enabled`, `auto_save_enabled` and `has_completed_tutorial` become `boolean`; `theme`, `difficulty_level` and `game_speed` get a `CHECK`                                                          |
| `user_settings`, `saved_games`              | `user_id` becomes `uuid`, to reference the adopted `users` table                                                                                                                                                                 |

The rest stays as it is today:

- `text` primary keys;
- composite PKs (`player_stats`, `team_stats`);
- unique constraints (`teams.abbreviation`, `seasons.year`, `users.username`, `users.email`,
  `user_settings.user_id`);
- foreign keys without `onDelete`;
- the JSON-in-text columns;
- `player_attributes`, which keeps its cascade FK and stays empty.

## New table: `league_rules`

One row per rule set. Today there is a single row with `id = 'default'`.

| Column                              | Type               | Constraint             | Initial value |
| ----------------------------------- | ------------------ | ---------------------- | ------------- |
| `id`                                | `text`             | PK                     | `'default'`   |
| `salary_cap`                        | `double precision` | `> 0`                  | 255400000     |
| `salary_floor`                      | `double precision` | `> 0`, `<= salary_cap` | 214650000     |
| `rookie_minimum_salary`             | `double precision` | `> 0`                  | 795000        |
| `veteran_minimum_salary`            | `double precision` | `> 0`                  | 1125000       |
| `active_roster_limit`               | `integer`          | `> 0`                  | 53            |
| `practice_squad_limit`              | `integer`          | `>= 0`                 | 16            |
| `regular_season_weeks`              | `integer`          | `> 0`                  | 18            |
| `playoff_wild_cards_per_conference` | `integer`          | between 0 and 12       | 3             |
| `created_at`, `updated_at`          | `text`             | default `now()::text`  |               |

- RLS is on, with no policies.
- Read by the salary cap, roster validation and playoff seeding services, and by season creation
  (R16).

## Migrations (in order)

1. `<ts>_initial_schema.sql`: every table above, generated by drizzle-kit from the `pg-core` schema.
2. `<ts>_reference_data.sql`: stadiums (32), teams (32) and players (1,792), exported once with a
   fixed seed (R6).
3. `<ts>_league_rules.sql`: the `default` row.

## Local fixtures (not migrations)

`seedLocalFixtures()` (R7) creates:

- 5 seasons: 4 completed and 1 regular at week 1;
- 160 `team_stats` rows;
- the current season's schedule: 256 games over 16 weeks.

It runs after `supabase db reset`, and in the test database.
