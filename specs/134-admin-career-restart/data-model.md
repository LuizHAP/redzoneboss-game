# Data Model: Admin Restarts Their Career From Zero

No table or column changes. One migration adds nine indexes on foreign-key columns the delete
checks (`research.md` R11). The feature deletes rows (and, for Reset Season,
writes the rows `startCareer` already writes). What follows is the set of rows each operation
reaches and the types the code adds.

## Rows deleted (25 tables, by the user's careers)

`scope.careerIds` are the ids of every `careers` row with `user_id` = the session's account, any
status. `scope.seasonIds` are the `seasons` with `career_id` in `careerIds`. Games are reached by a
sub-select on `seasonIds`.

| Step | Table                            | Selected by                                                          |
| ---- | -------------------------------- | -------------------------------------------------------------------- |
| 1    | `decided_plays`, `live_games`    | `game_id` in games of `seasonIds`                                    |
| 2    | `plays`, `team_game_stats`       | `game_id` in games of `seasonIds`                                    |
| 3    | `career_game_points`             | `career_id` in `careerIds`                                           |
| 3    | `career_job_standings`           | `career_id` in `careerIds`                                           |
| 3    | `career_season_goals`            | `career_id` in `careerIds`                                           |
| 4    | `career_job_offers`              | `dismissal_id` in dismissals of `careerIds`                          |
| 4    | `career_dismissals`              | `career_id` in `careerIds`                                           |
| 5    | `career_press_questions`         | `career_id` in `careerIds`                                           |
| 6    | `career_trade_players`           | `trade_id` in trades of `careerIds`                                  |
| 6    | `career_trades`                  | `career_id` in `careerIds`                                           |
| 7    | `draft_picks`, `draft_prospects` | `draft_id` in drafts of `careerIds`                                  |
| 7    | `drafts`                         | `career_id` in `careerIds`                                           |
| 8    | `offseason_player_changes`       | `season_id` in `seasonIds`                                           |
| 8    | `player_stats`                   | `season_id` in `seasonIds`, or `player_id` in players of `careerIds` |
| 8    | `team_stats`, `league_news`      | `season_id` in `seasonIds`                                           |
| 9    | `games`                          | `season_id` in `seasonIds`                                           |
| 10   | `career_players`                 | `career_id` in `careerIds`                                           |
| 11   | `player_attributes`              | `player_id` in players of `careerIds` (rookies)                      |
| 11   | `players`                        | `career_id` in `careerIds`                                           |
| 12   | `seasons`, `careers`             | `career_id` / `id` in `careerIds`                                    |

Steps run in order and finish in one transaction; the careers rows are locked `for update` first.

## Rows never written

The 19 tables of `research.md` R1 (shared league `seasons`, `games`, `players` with `career_id` null,
`teams`, `stadiums`, `league_rules`, `game_settings`, the account and partner tables, and every other
account's careers). `game_settings.current_season_id` is read by the database as a foreign key, not
by the code (`research.md` R3).

## Rows written (Reset Season only)

Exactly what `startCareer` writes for a new player: one `careers` row (`status` `active`, the team
the admin had), its `seasons` row (week 1, `regular`), the copy of the base schedule in `games`,
`team_stats` for the 32 teams, a `career_players` copy of every league player and the first
`career_press_questions` row.

## Types added

```ts
// packages/league/src/services/career/types.ts (existing file, one addition)
export interface DeletedCareers {
  careersDeleted: number;
  // The active career as it was before the delete; null when the user had only ended ones
  active: { careerId: string; teamId: string; year: number; week: number } | null;
}
```

```ts
// packages/website/lib/analytics/eventProperties.ts (ServerEventProperties, one addition)
admin_career_restarted: {
  tool: 'restart' | 'change_team' | 'reset_season';
  career_id: string;
  team_id: string;
  careers_deleted: number;
  from_year: number;
  from_week: number;
}
```

```ts
// packages/website/game/components/hq/hqAdminTools/types.ts
export type AdminToolId = 'restart' | 'changeTeam' | 'resetSeason';

export interface AdminTool {
  id: AdminToolId;
  label: string;
  hint: string;
  variant: 'primary' | 'outline' | 'destructiveOutline';
  dialog: {
    title: string;
    description: string;
    confirmLabel: string;
    deleted: string[];
    kept: string[];
  };
}
```

## State

- The dialog holds `typed` (string) and `busy` / `error`. The confirm button is enabled when
  `typed.trim() === username` and not busy.
- The franchise page derives `careerDeleted` from the address (`restarted=true`) and `player.admin`;
  nothing is stored.
