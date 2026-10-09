# Quickstart: Validating the Season Migration

## 1. Same seed, same file (SC-005)

```bash
yarn workspace @endzone/backend run test src/db/currentSeason
```

**Expected**: the builder test passes, including two builds compared byte for byte.

## 2. Local reset in one step (SC-001)

```bash
yarn db:reset
```

Then, in Supabase Studio or `psql`:

```sql
select
  (select string_agg(id || ':' || status || ':w' || current_week, ', ') from public.seasons) as seasons,
  (select count(*) from public.team_stats) as standings,
  (select count(*) from public.games) as games,
  (select md5(string_agg(id || week || home_team_id || away_team_id, ',' order by id)) from public.games) as games_fingerprint
```

**Expected**: `season-2026:regular:w1`, `standings = 32`, `games = 256`. Note the fingerprint.

## 3. The game still plays

Restart `yarn dev`, sign up, open the dashboard: the week's game is offered; season history and
cross-season rankings show their empty state.

## 4. No seeder left (SC-004)

```bash
git grep -n -E "db:seed|seedDatabase|seedLocalFixtures" -- . ':!specs' ':!docs/archive'
yarn test && yarn typecheck && yarn lint && yarn prettier --check .
```

**Expected**: no match; all gates pass.

## 5. The real project (user, after the merge) (SC-002, SC-003)

Run the step 2 query in the real project's SQL Editor.

**Expected**: the same values and the same `games_fingerprint` as the local reset, and no season
other than `season-2026`.
