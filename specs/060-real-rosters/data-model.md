# Data Model: Real 2026 Rosters

No table or column changes. The `players` rows change, through a new migration.

## Player (`players`, existing table)

| Column                    | Source                                                        | Rule                                                                                                                           |
| ------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `id`                      | `gsis_id`                                                     | `espn-<espn_id>` when `gsis_id` is empty (D6)                                                                                  |
| `first_name`, `last_name` | `full_name`, `last_name`                                      | split where `last_name` starts in `full_name` (Sauce Gardner, Sebastian Joseph-Day); otherwise `football_name` and `last_name` |
| `position`                | depth-chart slot, `depth_chart_position`, team's base defense | one of the game's 22 positions (D2)                                                                                            |
| `team_id`                 | `team`                                                        | `team-<code>`, with `LA` → `team-lar` and `NE` → `team-nep`; unknown code stops the import                                     |
| `number`                  | `jersey_number`                                               | 0 when empty (a legal number)                                                                                                  |
| `age`                     | `birth_date`                                                  | whole years on the source date; 22 + `years_exp` when the date is missing                                                      |
| `height`, `weight`        | `height` (inches), `weight` (pounds)                          | position median from the import when missing                                                                                   |
| `college`                 | `college`                                                     | first school listed (`"California; Butte College"` → `California`); `None` when empty                                          |
| `experience`              | `years_exp`                                                   | 0 when empty                                                                                                                   |
| `overall_rating`          | composite score + generated ratings                           | D3 and D4; 45 to the generated maximum of the position                                                                         |
| `salary`                  | contract `cap_number` for 2026, else `apy`                    | dollars; league minimum without a contract (D5)                                                                                |
| `contract_years`          | `year_signed + years − 2026`                                  | at least 1                                                                                                                     |
| `status`                  | `status`                                                      | ACT, INA → `active`; RES → `injured_reserve`; DEV → `practice_squad`; EXE → `inactive` (D1)                                    |
| `is_starter`              | final order within team and slot group                        | true for the players the game would start                                                                                      |
| `depth_chart_position`    | final order within team and slot group                        | 1 for the starter, then 2, 3…                                                                                                  |

Validation, enforced by the import before it writes the migration:

- 32 teams, each with an active player for every starting slot (D2);
- no duplicate ids;
- every rating within 45 and the position's generated maximum;
- each active player's team is one of the 32 game teams.

## Roster snapshot (in memory, during the import)

The joined view of one player across the files: current roster row, latest depth-chart slot and
rank, snaps per game (2025, 2026), production per game (2025, 2026), current contract. It exists
only while the import runs.

## Import migration (`supabase/migrations/<timestamp>_real_rosters.sql`)

A header with the source date (each file's latest update), the files used and the player counts,
then the three steps of D6.

## Removed data

- Generated players (`id` starting with `player-`) and their `player_stats` rows, on the first
  import only.
- The players from `yarn db:reference-data` exports from now on (D7).
