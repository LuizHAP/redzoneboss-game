# Contract: `yarn db:real-rosters <folder>`

Writes a new migration with the real rosters from a folder of downloaded nflverse files.

## Input

A folder holding these files, as downloaded (see [quickstart](../quickstart.md)):

- `roster_2026.csv.gz`
- `depth_charts_2026.csv.gz`
- `historical_contracts.parquet`
- `snap_counts_2025.csv.gz`
- `snap_counts_2026.csv.gz`
- `stats_player_reg_2025.csv.gz`
- `stats_player_reg_2026.csv.gz`

The command never reaches the network and never touches a database.

## Output

- On success: `supabase/migrations/<timestamp>_real_rosters.sql` (written with `wx`, so it never
  overwrites), and a report on standard output:
  - players per team and per status;
  - every slot borrow (D2);
  - per position, the share of depth-chart starters in the top half (SC-003);
  - the star list with each player's rating (SC-004);
  - each team's payroll as a share of the game's cap (SC-006).
- On failure, exit code 1, no file written, and one of these messages:
  - `Missing file: <name>`;
  - `Unknown team code: <code>`;
  - `<team> has no active player for <slot>`;
  - `Duplicate player id: <id>`.

## Migration contents

1. `DELETE FROM "player_stats" WHERE "player_id" LIKE 'player-%';` then
   `DELETE FROM "players" WHERE "id" LIKE 'player-%';`
2. `INSERT INTO "players" (...) VALUES ... ON CONFLICT ("id") DO UPDATE SET ...` for every column
   in [data-model.md](../data-model.md) except `created_at`.
3. `UPDATE "players" SET "team_id" = NULL, "status" = 'free_agent' WHERE "id" NOT IN (<snapshot ids>)
AND "id" NOT LIKE 'player-%';`

Statements are separated by `--> statement-breakpoint`, like the other migrations.
