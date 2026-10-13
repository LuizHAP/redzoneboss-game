# Quickstart: Real 2026 Rosters

## 1. Download the source files (owner's ok first)

The owner approves the list below, with names and sizes, before anything is downloaded (FR-014).
The folder lives outside the repository.

```bash
DIR=~/nflverse-$(date +%F) && mkdir -p "$DIR" && cd "$DIR"
BASE=https://github.com/nflverse/nflverse-data/releases/download
for f in rosters/roster_2026.csv.gz depth_charts/depth_charts_2026.csv.gz \
  contracts/historical_contracts.parquet snap_counts/snap_counts_2025.csv.gz \
  snap_counts/snap_counts_2026.csv.gz stats_player/stats_player_reg_2025.csv.gz \
  stats_player/stats_player_reg_2026.csv.gz; do curl -sSfLO "$BASE/$f"; done
```

Approved sizes on 2026-10-12: about 25 MB in total, with depth charts 12.5 MB and contracts
11.1 MB.

## 2. Write the migration

```bash
yarn db:real-rosters "$DIR"
```

Expected:

- a new `supabase/migrations/<timestamp>_real_rosters.sql`;
- a report with 32 teams, 73 to 87 players each (about 54 active), and no slot left empty;
- at least 90% of depth-chart starters in the top half of their position;
- every star at 85 or higher;
- no payroll above 110% of the 2026 cap, the median between 80% and 100%.

Running it again writes another file; delete the extra one before committing.

## 3. Apply it locally (owner's ok: it changes the shared local database)

```bash
supabase migration up --local
```

Then check:

```sql
select team_id, count(*) filter (where status = 'active') active, count(*) all_players
from players group by team_id order by team_id;
select first_name, last_name, position, overall_rating from players
where position = 'QB' and status = 'active' order by overall_rating desc limit 32;
select count(*) from players where id like 'player-%';  -- 0
```

## 4. In the game (owner's stack)

- `/play/roster` of any franchise shows the real players. Injured reserve and practice squad
  appear with their status and are not starters.
- Simulating a week finishes, and box scores show real names.

## 5. Demo league (owner's ok)

```bash
yarn db:demo-league
```

Every player gets a demo name, and the load reports no match with a real athlete. `yarn db:reset`
brings the real rosters back.

## 6. Gates

`yarn test` (the realism tests now run on the real rosters), `yarn typecheck`, `yarn lint`,
`yarn lint:arch`, `yarn prettier --check .`, `yarn build`, and
`git diff origin/main -- supabase/migrations` showing only the new real-rosters migration.
