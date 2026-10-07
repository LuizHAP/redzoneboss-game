# Quickstart: Game Data on Supabase Postgres

These steps validate the feature end to end. Commands and settings are in
[contracts/developer-environment.md](./contracts/developer-environment.md).

## Prerequisites

- Docker running, and the Supabase CLI (2.117 or newer).
- `yarn install` done in this checkout.
- Only one development stack running. Stop the dev servers of any other checkout first, because two
  stacks share the local database.
- Before the first migration is final (spec FR-014), the developer runs these against the real
  project and records the result in the PR:

  ```bash
  supabase login
  supabase link --project-ref <endzone ref>
  supabase db pull
  ```

## 1. Automated tests without Docker

Stop Docker. From the root, run `yarn test`.

**Expected**: every workspace passes. Backend tests use PGlite built from `supabase/migrations`
(SC-003).

## 2. Local stack and reset

1. `yarn db:start`
2. `yarn db:reset`

**Expected**:

- The CLI applies the 3 migrations without warnings about `meta/` (research R3).
- The seeder reports 5 seasons, 160 team stats and 256 games.
- The whole reset takes under 2 minutes (SC-002).

## 3. Dev guard

1. Temporarily set `DATABASE_URL` in `.env.development.local` to a non-local host, and start the
   backend.
   **Expected**: it exits naming `DATABASE_URL`.
2. Repeat with `SUPABASE_URL`.
   **Expected**: it exits naming `SUPABASE_URL`.

Restore the local values afterwards (SC-004).

## 4. Play locally

1. Start the dev servers as usual and open `http://localhost:5173`.
2. Sign up with `coach1@endzone.test`. There is no e-mail confirmation.
3. Pick a team, play the week's game live, and advance the week.

**Expected**:

- Everything behaves as before.
- In Studio (`http://localhost:54423`) you can see the game, its plays ordered by `sequence`, both
  teams' stats, and the standings.
- The season audit passes: standings, leaders and play-by-play match the stored data (SC-006, memory
  "season audit").

## 5. Same reference data on every reset

Export teams, players and ratings, run `yarn db:reset`, and export again.

**Expected**: zero differences (SC-005).

## 6. League rules

1. In Studio, set `league_rules.salary_cap` to a lower value.
2. Open the roster screen, and try a signing over the new cap.

**Expected**: the screen shows the new cap and the signing is refused (SC-008). Restore the value
afterwards.

## 7. No duplicated plays or results

Advance through a full season with background games at the fastest speed.

**Expected**: no game has two plays with the same quarter, clock and description sequence, and
every team's W-L-T matches its games (SC-009).

## 8. Data API closed

```bash
curl -s "http://127.0.0.1:54421/rest/v1/teams" -H "apikey: <anon key>"
```

**Expected**: an empty list or a permission error, never team rows. An insert with the same key is
refused (SC-010).

## 9. Nothing left of SQLite

```bash
git grep -n -i "sqlite"
```

Run it in the repository, excluding `docs/archive/`, `specs/` and `yarn.lock`.

**Expected**: no hits (SC-007).

## 10. Desktop in development

Run `yarn dev:desktop`.

**Expected**: the app opens against the local backend, like the browser (FR-020).

Dropped on 2026-10-07: the desktop app is retired (FR-020 as amended), and RED-34 removes it.
