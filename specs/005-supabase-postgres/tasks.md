---
description: 'Task list for RED-5: game data on Supabase Postgres'
---

# Tasks: Game Data on Supabase Postgres

**Input**: design documents in `specs/005-supabase-postgres/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md) (R1 to
R16), [data-model.md](./data-model.md),
[contracts/developer-environment.md](./contracts/developer-environment.md),
[quickstart.md](./quickstart.md)

**Tests**: required. Constitution principle II and the plan's Constitution Check ask for a
failing-first test for every changed rule. FR-016 asks that every test passing today is ported, not
removed. Each new test task says what to revert to prove that it fails.

**Organization**: the switch from SQLite to Postgres cannot be split. Once `connection.ts` changes,
nothing compiles until every caller and every test is ported. The pre-commit hook runs
`yarn typecheck`, `yarn lint` and the related tests, so Phase 2 lands as one commit at its
checkpoint. Each later phase is one commit. The whole feature is one PR.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task).
- **[Story]**: the user story from spec.md (US1 to US6).
- Paths are relative to the repository root.

## Corrections to research.md found while writing these tasks

These are applied to research.md in the same commit as this file.

1. **R10, NULL ordering**: SQLite sorts NULL as the smallest value, and Postgres as the largest.
   `NULLS LAST` keeps today's order only on the DESC sites. The ASC site
   (`drizzlePlayerRepository.ts:59`, `depthChartPosition`) needs `NULLS FIRST` to keep today's
   order.
2. **R10, counts**: `standingsController.ts:319` (`COUNT(*)`) also comes back as a `bigint` string,
   and lines 331 and 346 compare the result with `=== 0`.
3. **R16, league rules**: two more files hold the rules as constants:
   - `services/roster/rosterTransactionService.ts:8-9`, the signing check, which is what refuses a
     signing over the cap;
   - `services/roster/helpers.ts:8`, the cap used by the roster summary.

## Open questions

- **Q1 (US6, SC-008), proposed default below**: no screen reads the cap from the backend today.
  - The dashboard's `SalaryCapStatus` (`packages/frontend/src/components/dashboard/salaryCapStatus.tsx:29`)
    uses a fixed `DEFAULT_SALARY_CAP = 255_000_000`, which is not even today's $255.4M.
  - `routes/roster.tsx` shows no cap.
  - So "the roster screen shows the new cap" (US6 independent test, SC-008) cannot pass with
    backend changes only.
  - **Proposed default**: the dashboard passes `salaryCap` from the existing
    `GET /api/rosters/:teamId/salary-cap` (the component already takes the prop). The spec's US6
    test and SC-008 then say "dashboard" instead of "roster screen".
  - **Alternative**: narrow SC-008 to the API response and the signing rule.
  - T092 waits for the answer. Either way, the spec is amended first.
  - **Answered on 2026-10-07: the proposed default.** spec.md (FR-021, US6, SC-008) was amended first.

- **Q2 (US6, FR-021), proposed default below**: the season length and the playoff format are
  stored in `league_rules`, but the code cannot play other values yet.
  - The playoff bracket is fixed at 7 seeds per conference
    (`services/season/playoffHelper.ts`: #2 v #7, #3 v #6, #4 v #5, the #1 seed on a bye), and the
    wild card games are pinned to week 18.
  - The schedule generator builds a fixed number of weeks, whatever `regular_season_weeks` says.
  - FR-021 requires the roster and salary cap rules to read the database; for the season length
    and the playoff format it requires that they live there. Reading them now would let a value
    in the database produce a bracket or a season the game cannot play.
  - **Proposed default**: store both (done) and keep the code on its fixed format until an issue
    makes the bracket and the schedule follow them (careers, RED-11). T084, T085, T088 and T089
    wait for this answer, and research R16 is amended to match.
  - **Alternative**: read them now, and limit both columns with a CHECK to today's values.
  - **Answered on 2026-10-07: the proposed default.** Recorded in spec.md's Assumptions.

---

## Phase 1: Setup

**Purpose**: the new dependencies and the local Supabase configuration.

- [x] T001 Add `postgres` to `dependencies` and `@electric-sql/pglite` to `devDependencies` in
      `packages/backend/package.json`, then run `yarn install` at the root (R1). Keep
      `better-sqlite3` installed until T071.
- [x] T002 Run `supabase init` at the repository root and set `supabase/config.toml` per R2:
  - `project_id = "endzone-simulator"`;
  - ports: api 54421, db 54422, db shadow 54420, db pooler 54429, studio 54423, inbucket 54424,
    analytics 54427;
  - `[db] major_version = 17` and `[db.seed] enabled = false`;
  - `[auth] site_url = "http://localhost:5173"` and
    `additional_redirect_urls = ["http://127.0.0.1:5173"]`;
  - `[auth.email] enable_confirmations = false` (FR-004).

  Keep the `supabase/.gitignore` the CLI writes (FR-001).

- [x] T003 [P] In `.env.example`, add `DATABASE_URL`, and a header saying that the local values
      from `contracts/developer-environment.md` § Settings go in `.env.development.local`, which
      git ignores and which wins over `.env` in development (FR-005).

---

## Phase 2: Foundational (the backend runs and tests on Postgres)

**Purpose**: the backend compiles and runs on Postgres, and the whole suite runs on PGlite built
from `supabase/migrations`. The seeder still creates teams and players, as today; US4 moves them
to a migration.

**⚠️ CRITICAL**: blocks every user story. Nothing here compiles on its own, so commit only at the
checkpoint (T038).

### Settings

- [x] T004 Write `packages/backend/src/config/loadEnvironment.test.ts`. It fails until T005. In a
      temporary root folder:
  - a value only in `.env` is loaded;
  - a value in both files takes the `.env.development.local` value when `NODE_ENV` is unset or
    `development`;
  - the development file is ignored when `NODE_ENV=production`;
  - a variable already in `process.env` wins over both files.

  Restore `process.env` after each test. This also covers US3 scenario 3.

- [x] T005 Create `packages/backend/src/config/loadEnvironment.ts` (R13).
  - `loadEnvironment(rootDir?)` loads `<root>/.env.development.local` (skipped when
    `NODE_ENV=production`), then `<root>/.env`.
  - Both use dotenv without `override`, so the shell beats the development file and the development
    file beats `.env`.
  - The default root comes from `import.meta.url` (four levels up from `src/config/` and from
    `dist/config/`), never from `process.cwd()`, because yarn runs the backend from
    `packages/backend`.
- [x] T006 Make `packages/backend/src/server.ts` load the environment before any other module is
      evaluated.
  - Add `packages/backend/src/config/loadEnvironmentOnImport.ts`, which only calls
    `loadEnvironment()`, and import it first in `server.ts`.
  - Remove `dotenv.config()` (line 15).
  - Why: ESM evaluates imports before the module body, so a call in the body runs too late for any
    module that reads `process.env` when it loads.

### Schema (R5, data-model.md)

Every table gets `.enableRLS()` (R15), and every `created_at` / `updated_at` default becomes
`` sql`now()::text` ``. Each `text({ enum })` column gets a `check()` with the same list.

- [x] T007 [P] Convert `packages/backend/src/db/schema/stadiums.ts` and
      `packages/backend/src/db/schema/teams.ts` to `pg-core`, with CHECKs on `surface_type`,
      `roof_type`, `conference` and `division`.
- [x] T008 [P] Convert `packages/backend/src/db/schema/players.ts`: `salary` becomes
      `doublePrecision`, `is_starter` becomes `boolean`, and `position` and `status` get CHECKs built
      from the existing `positions` and `playerStatuses` arrays.
- [x] T009 [P] Convert `packages/backend/src/db/schema/playerAttributes.ts`, keeping its cascade FK.
- [x] T010 [P] Convert `packages/backend/src/db/schema/games.ts`:
  - `games.status` gets a CHECK;
  - `plays` gets `sequence: integer('sequence').generatedAlwaysAsIdentity()` (R8),
    `is_scoring` becomes `boolean`, and `play_type` gets a CHECK;
  - `team_game_stats` gets `unique().on(t.gameId, t.teamId)` (R5, FR-023).
- [x] T011 [P] Convert `packages/backend/src/db/schema/playerStats.ts` and
      `packages/backend/src/db/schema/seasons.ts`. `player_stats` and `team_stats` keep their
      composite PKs, and `seasons.status` gets a CHECK. `total_weeks` keeps its default of 18.
- [x] T012 [P] Convert `packages/backend/src/db/schema/users.ts` and
      `packages/backend/src/db/schema/gameSettings.ts`:
  - `user_settings`: the four flags become `boolean`, and `theme`, `difficulty_level` and
    `game_speed` get CHECKs;
  - `game_settings.local_storage_migrated` becomes `boolean`;
  - `users`, `user_settings`, `saved_games` and `game_settings` all get `.enableRLS()`.
- [x] T013 [P] Create `packages/backend/src/db/schema/leagueRules.ts` per data-model.md § New table
      (columns, types, CHECKs, `.enableRLS()`), and export it from
      `packages/backend/src/db/schema/schema.ts`.

### Migrations (R3)

- [x] T014 Rewrite `packages/backend/drizzle.config.ts`:
  - call `loadEnvironment()` first;
  - `dialect: 'postgresql'`, `out: '../../supabase/migrations'`,
    `migrations: { prefix: 'supabase' }`, `dbCredentials: { url: process.env.DATABASE_URL }`;
  - drop the SQLite `tablesFilter` and the header comment that describes `db:migrate`.

  drizzle-kit may load the config as CommonJS, where `import.meta.url` does not exist. In that
  case, pass the root explicitly: `path.resolve(process.cwd(), '../..')`. drizzle-kit only runs
  through the backend workspace scripts.

- [x] T015 Delete the SQLite migrations: `packages/backend/src/db/migrations/*.sql` (0000 to 0005,
      including both `0001_*` files), `packages/backend/src/db/migrations/meta/` and
      `packages/backend/src/db/migrations/meta-schema.ts` (R12).
- [x] T016 ⚠️ **User action (FR-014)**, before the PR: check whether the real project's
      `public` schema has game tables, read-only. Two ways:
  - the Supabase connector's `list_tables`, if the account that owns the project is connected;
  - or `supabase login`, `supabase link --project-ref <endzone ref>` and `supabase db pull`.
    Answer **no** to "Update remote migration history table?", and delete the file `db pull`
    writes after recording the result.

  Record the result in the PR. If game tables exist there, stop: the initial migration must start
  from them, and the plan changes.

  Done on 2026-10-07: the real project's `public` schema holds `newsletter_signups`, `newsletter_signups_analytics` and a `users` table (`uuid` id, `timestamptz` dates, phone, birth date and picture, 2 rows). The user decided that this table is the game's users table (spec FR-014). The schema took its shape, plus `display_name`; `user_settings` and `saved_games` reference it by `uuid`. On the real project the initial migration keeps the table and its rows, adds `display_name`, turns `favorite_team_id` into text (emptied: the old values point to no team of this game) and adds the unique constraints when missing. `src/db/realProjectTables.test.ts` applies every migration on a copy of those tables; without the adjustments it fails on `users_favorite_team_id_teams_id_fk`. Since `users.id` is the Supabase auth id and `email` is required, the user sync no longer creates a user without an email or with an id that is not a Supabase id (both refused with a clear error), and the profile route keeps answering with ISO dates.

- [x] T017 Generate the initial migration with
      `yarn workspace @endzone/backend drizzle-kit generate --name initial_schema`. Review
      `supabase/migrations/<timestamp>_initial_schema.sql`. It must have:
  - every table in `schema.ts`;
  - the CHECKs, the `plays.sequence` identity and the `team_game_stats` unique;
  - one `ENABLE ROW LEVEL SECURITY` per table.

  drizzle-kit also writes `supabase/migrations/meta/`. T053 settles whether the Supabase CLI
  accepts it (R3 open point).

### Connection and test harness (R4, R11)

- [x] T018 Rewrite `packages/backend/src/db/connection.ts`, keeping its public names:
  - `initDatabase(config?: { url?: string; client?: Database })`:
    - creates a postgres-js client from `config.url ?? process.env.DATABASE_URL` (default pool,
      `max: 10`), or uses the injected client;
    - is idempotent;
    - throws naming `DATABASE_URL` when the URL is missing.
  - `getDatabase()` is unchanged.
  - `closeDatabase()` becomes `async`. It calls `end()` on the postgres-js client it created, and
    only drops the reference to an injected client.
  - Remove `getSqlite`, `executeRaw`, `export { db }` and the Electron path code.
  - Export one database type built on drizzle's shared base,
    `PgDatabase<PgQueryResultHKT, typeof schema>` from `drizzle-orm/pg-core`, instead of a union,
    so both drivers and transactions fit and method calls type-check.
- [x] T019 Change every caller of `closeDatabase()` to `await closeDatabase()`. There are 11 files;
      find them with `grep -rln closeDatabase packages/backend/src`.
- [x] T020 Port `packages/backend/src/db/seeds/seeder.ts` to Postgres:
  - await its five synchronous `.run()`, `.all()` and `.get()` calls;
  - keep every step as today (stadiums, teams, players, seasons, team stats, schedule).
- [x] T021 Rewrite `packages/backend/src/tests/testDatabase.ts` (R4). `initTestDatabase(options)`:
  1. closes the previous PGlite instance, if any, so test files don't leak WASM memory;
  2. creates `new PGlite()` in memory;
  3. runs `client.exec()` with every `supabase/migrations/*.sql` file, in name order;
  4. wraps the client with `drizzle(client, { schema })` from `drizzle-orm/pglite`;
  5. calls `await closeDatabase()`, then `initDatabase({ client: db })`;
  6. runs the seeder unless `{ seed: false }` is passed, and returns the database.

  Resolve the migrations folder from `import.meta.url`, not from the working directory.

### Data access (R9.5, R10, R11)

- [x] T022 Replace the better-sqlite3 database type with the type from T018 in:
  - `packages/backend/src/repositories/game/drizzleGameRepository.ts`;
  - `packages/backend/src/repositories/game/iGameRepository.ts`, whose transaction callback type
    takes the Postgres transaction;
  - `packages/backend/src/repositories/player/drizzlePlayerRepository.ts`;
  - `packages/backend/src/repositories/season/drizzleSeasonRepository.ts`;
  - `packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.ts`;
  - `packages/backend/src/repositories/stats/drizzleTeamStatsRepository.ts`;
  - `packages/backend/src/repositories/team/drizzleTeamRepository.ts`;
  - `packages/backend/src/simulation/roster/rosterPreparer.ts:3`;
  - `packages/backend/src/simulation/simulationService.ts:31`.
- [x] T023 In `packages/backend/src/repositories/game/drizzleGameRepository.ts`, the transaction
      becomes `this.db.transaction(async (tx) => callback(tx))` (line 77), and its synchronous
      call is awaited.
- [x] T024 [P] In `packages/backend/src/services/playerStatsTracker/playerStatsTracker.ts`:
  - await its two synchronous calls;
  - keep the read-after-write at lines 78 → 101 in order;
  - add `NULLS LAST` to the leaderboard order at line 193.
- [x] T025 [P] In `packages/backend/src/services/playerDevelopment/playerDevelopment.ts`, await its
      three synchronous calls, and keep the read-after-write at lines 155 → 164 in order.
- [x] T026 [P] In `packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.ts`:
  - `` sql`now()::text` `` instead of `CURRENT_TIMESTAMP` at lines 107 and 151;
  - qualify the upsert at line 120 as
    `COALESCE(player_stats.<col>, 0) + COALESCE(excluded.<col>, 0)`;
  - add `NULLS LAST` to the DESC order at line 68.
- [x] T027 [P] Fix two repositories:
  - `packages/backend/src/repositories/stats/drizzleTeamStatsRepository.ts:57`:
    `` sql`now()::text` ``;
  - `packages/backend/src/repositories/player/drizzlePlayerRepository.ts`: `.mapWith(Number)` on
    the `count(*)` near line 92, and `NULLS FIRST` on `depthChartPosition` at line 59 (correction
    1).
- [x] T028 [P] In `packages/backend/src/controllers/standingsController/standingsController.ts`:
  - `.mapWith(Number)` on every `sql<number>` aggregate (lines 278 to 289, 319 and 444);
  - order plays by `plays.sequence` instead of `` sql`rowid` `` at line 389.
- [x] T029 [P] In `packages/backend/src/controllers/gamesController/gamesController.ts:142`, order
      plays by `plays.sequence` instead of `` sql`rowid` ``.

### Tests ported (FR-016)

Each ported test keeps its assertion on the persisted or returned outcome. Only the setup changes.

- [x] T030 [P] Port the six repository tests from hand-written SQLite DDL to
      `initTestDatabase({ seed: false })` plus Drizzle inserts:
  - `packages/backend/src/repositories/game/game.test.ts`. Also rewrite the test at line 453,
    which asserts better-sqlite3's "cannot return a promise": a transaction whose callback throws
    leaves no rows written;
  - `packages/backend/src/repositories/player/player.test.ts`;
  - `packages/backend/src/repositories/season/season.test.ts`;
  - `packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.test.ts`;
  - `packages/backend/src/repositories/stats/drizzleTeamStatsRepository.test.ts`;
  - `packages/backend/src/repositories/team/team.test.ts`.
- [x] T031 [P] Port the six domain and service tests the same way:
  - `packages/backend/src/domains/standings/standingsCalculatorService.test.ts`;
  - `packages/backend/src/services/scheduleGenerator/scheduleGenerator.test.ts`;
  - `packages/backend/src/domains/season/recordGameResult/drizzleSeasonStores.test.ts`;
  - `packages/backend/src/services/gameFinalization/gameFinalization.test.ts`;
  - `packages/backend/src/services/playerStatsTracker/dbTracking.test.ts`;
  - `packages/backend/src/services/playerDevelopment/dbDevelopment.test.ts`.
- [x] T032 [P] In `packages/backend/src/services/backgroundGameSimulation/__tests__/`:
  - replace `getSqlite().prepare(...)` with Drizzle queries in `backgroundPlayCalling`,
    `finishLiveGame`, `liveGameScoring`, `liveOpeningKickoff`, `playCalling`, `scoreClock`,
    `specialTeamsClock`, `twoMinuteWarning` and `twoPointTry` (`*.integration.test.ts`);
  - replace `ORDER BY rowid` with `plays.sequence` in `scoreClock`, `twoMinuteWarning`,
    `twoPointTry`, `openingKickoff`, `liveGameScoring`, `playCalling` and `specialTeamsClock`.
- [x] T033 [P] Replace the `runMigrations()` setup with `initTestDatabase()` in
      `packages/backend/src/db/seeds/seeder.test.ts` and
      `packages/backend/src/services/backgroundGameSimulation.test.ts`.

### SQLite-only code removed (it no longer compiles; FR-017, R12, R14)

- [x] T034 Delete `packages/backend/src/db/migrations/migrate.ts` and
      `packages/backend/src/db/migrations/schema-check.ts`. Remove the `runMigrations` /
      `getMigrationStatus` re-export from `packages/backend/src/db/db.ts:6`.
- [x] T035 Delete `packages/backend/src/routes/database.ts`, and its import and mount in
      `packages/backend/src/routes/routes.ts` (lines 3 and 22).
- [x] T036 Remove the Electron database setup:
  - delete `packages/backend/src/db/electron-db-init.ts` and `electron-db-init.test.ts`;
  - remove the `./db/electron-db-init` export from `packages/backend/package.json`;
  - remove its alias from `packages/frontend/vitest.config.ts:47-49`;
  - delete `packages/frontend/electron/testStubs/backendDbInit.ts`.
- [x] T037 In `packages/frontend/electron/main.ts:617-629`, the packaged branch (`!isDev`) stops
      importing the initializer and shows a dialog saying that packaged builds are not supported
      yet, and that the desktop app runs in development with `yarn dev:desktop` (FR-020). The
      development branch doesn't change. Leave the `stopViteDevServer().catch` bug at line 664
      alone (R14).

### Checkpoint

- [x] T038 With Docker stopped, run `yarn typecheck`, `npx tsc --noEmit -p .` in
      `packages/frontend`, `yarn lint` and `yarn test`. All must pass. Then commit Phase 2.

  If background integration tests flake here because ticks now overlap on real async I/O, move
  T044 to T046 (the lock and the await on stop) into this phase. Never loosen an assertion (memory:
  flaky background tests).

  Done: every query on PGlite takes real time, so the suites that simulate a whole week ran past
  vitest's default timeouts under a full run. `packages/backend/vitest.config.ts` now sets
  `testTimeout: 30_000` and `hookTimeout: 60_000`. No assertion changed.

**Checkpoint**: the backend runs on Postgres and the suite runs on PGlite. The user stories can
start.

---

## Phase 3: User Story 1 - Play the game locally on Supabase (Priority: P1) 🎯 MVP

**Goal**: the developer resets the local Supabase, signs up, picks a team, plays the week's game
live and advances the week. Nothing is recorded twice (FR-003, FR-004, FR-007 to FR-009, FR-023).

**Independent Test**: quickstart steps 2, 4 and 7.

### Tests for User Story 1 (write first; each must fail with its guard removed)

- [x] T039 [P] [US1] Write
      `packages/backend/src/services/gameFinalization/concurrentFinalization.test.ts`: start two
      `finalizeGame` calls for the same game together. Expect the game completed once, standings
      (W-L-T and points) counted once, and one `team_game_stats` row per team. Prove it fails
      without the status guard and the transaction of T047.
- [x] T040 [P] [US1] Write
      `packages/backend/src/services/backgroundGameSimulation/__tests__/overlappingTicks.integration.test.ts`:
      a worker at the 0 ms interval, with its play callback slowed, never runs two plays of the
      same game at once: an in-flight counter in the callback never goes above 1, and the stored
      plays match the engine's play-by-play one to one. Control the rolls in the test (memory:
      flaky background tests). Prove it fails without the in-flight guard of T045.

  Done as a unit test on the orchestration, `__tests__/overlappingTicks.test.ts`, with fake timers: deterministic, and it fails with 3 plays at once without the guard.

- [x] T041 [P] [US1] Write
      `packages/backend/src/services/backgroundGameSimulation/__tests__/stopAwaitsTicks.integration.test.ts`:
      once `await stopWeekSimulation(week)` resolves, and also `await stopAll()`, the week's play
      count stays the same for the next 50 ms. Prove it fails without the await of T045.

  Done as a unit test, `__tests__/stopAwaitsTicks.test.ts`, covering `stopWeekSimulation` and the new orchestration `stopAll`.

- [x] T042 [P] [US1] Write
      `packages/backend/src/services/backgroundGameSimulation/__tests__/concurrentLivePlay.integration.test.ts`:
      two `executeLivePlay` calls for the same game at once produce two plays in a row, and the
      second starts from the state the first left. Prove it fails without the lock of T046.
- [x] T043 [P] [US1] Write the all-or-nothing tests. Make the last write throw (spy on the store),
      and expect nothing changed:
  - `packages/backend/src/services/season/seasonManagementAtomic.test.ts` for `advanceWeek` and
    `resetSeason`: the season week and the game statuses stay the same;
  - `packages/backend/src/domains/season/recordGameResult/recordGameResultAtomic.test.ts` for
    `recordGameResult`: no `team_stats` row changes.

  Prove each fails without the transactions of T048 and T049.

  Done in three files, because the transactions sit where the writes are built: `services/gameFinalization/finalizeGameAtomic.test.ts`, `simulation/__tests__/instantGameAtomic.integration.test.ts` (the instant path's `recordGameResult`) and `controllers/scheduleController/seasonChangeAtomic.integration.test.ts` (advance week and reset). `recordGameResult.test.ts` also gained the lost-claim case.

### Implementation for User Story 1

- [x] T044 [US1] Create `packages/backend/src/services/gameLock/gameLock.ts` (R9.1):
  - `withGameLock(gameId, fn)` runs `fn` after the previous holder of that id finishes (one
    promise chain per id, removed when idle);
  - `isGameLocked(gameId)`.

  The lock is not reentrant.

  Done without `isGameLocked`: the orchestration tracks its own in-flight ticks (T045), so nothing needed it.

- [x] T045 [US1] In
      `packages/backend/src/services/backgroundGameSimulation/workerOrchestrationService.ts`:
  - each worker keeps its in-flight tick promise;
  - the interval callback (lines 70-72 and 146-152) skips when the previous tick is still running
    or when the game is locked;
  - `stopWeekSimulation` (line 75) and the stop-all path become `async`: they clear the intervals,
    then await the in-flight ticks (R9.4).

  Update the callers: `backgroundGameSimulation.ts:83` and `:143`, and
  `backgroundGameSimulationFacade.ts:108` and `:1637`.

  The in-flight tracking lives in `inFlightPlays.ts`, so the orchestration file grows less (it was already over the size limit). The facade's `stopAll` now delegates to the orchestration's `stopAll`.

- [x] T046 [US1] In
      `packages/backend/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`,
      run `executeLivePlay` (line 427) and the background play callback under `withGameLock`.
- [x] T047 [US1] In `packages/backend/src/services/gameFinalization/gameFinalization.ts` (line 41),
      run the whole finalization in one `db.transaction` (R9.2, R9.3):
  - its first statement is
    `UPDATE games SET status = 'completed' … WHERE id = $1 AND status <> 'completed' RETURNING id`;
  - when no row comes back, return without touching stats or standings;
  - pass `tx` to every repository it calls.

  Don't take the lock again here when the caller already holds it, because the lock is not
  reentrant. The status guard covers callers outside the lock, such as the save-live-result route.

  `markCompleted` is now the claim (`UPDATE … WHERE status <> 'completed' RETURNING`), and `recordGameResult` and `finalizeGame` stop when it fails. Before this, `finalizeGame` always wrote the player stats and the box score after `recordGameResult`, even when it had skipped. `finalizeGame` takes an optional database, so a caller's transaction can include it.

- [x] T048 [US1] Run `packages/backend/src/domains/season/recordGameResult/recordGameResult.ts` in a
      transaction. Its stores in `drizzleSeasonStores.ts` accept `tx`.

  `saveSimulationResult` in `simulationService.ts` runs in one transaction too. The player stats tracker takes an optional database, so the season stats store writes inside it.

- [x] T049 [US1] In `packages/backend/src/services/season/seasonManagementService.ts`, `advanceWeek`
      (line 33) and `resetSeason` (line 75) first await the background stop, then write everything
      in one transaction.

  Done in `scheduleController.ts`, not in the service: the controller builds the callbacks and the repositories, so it opens the transaction and builds them with `tx`. `SeasonManagementService` did not change. `getSimulationStatus` reads through the shared connection, so it runs before the transaction (PGlite has one connection, and it would wait on the transaction forever).

- [x] T050 [US1] Add the root scripts from the contract to `package.json`:
  - `db:start` (`supabase start`);
  - `db:stop` (`supabase stop`);
  - `db:reset` (`supabase db reset && yarn workspace @endzone/backend run db:seed`);
  - `db:seed`;
  - `db:studio` (`open http://localhost:54423`).

  In `packages/backend/package.json`, `db:seed` becomes `tsx src/db/seeds/run-seed.ts`. The
  Supabase commands run at the root, where `supabase/` lives.

- [x] T051 [US1] Rewrite `packages/backend/src/db/seeds/run-seed.ts`:
  - call `loadEnvironment()`;
  - `initDatabase()` from `DATABASE_URL`;
  - run the seeder and print its counts;
  - `await closeDatabase()`;
  - exit non-zero on error.

  Only the `seed` command stays; `fresh`, `verify` and `clear` go (contract § Commands).

  The `db:seed:fresh`, `db:seed:verify` and `db:seed:clear` scripts went here, with their commands (moved from T073).

- [x] T052 [US1] In `startServer` (`packages/backend/src/server.ts:211`), after `initDatabase()`,
      run `select 1` with a 5 s connect timeout. On failure, print
      `Cannot reach the database at <host>:<port>. Start it with yarn db:start.` and exit 1 before
      listening (spec edge case).

  The probe runs first in `startServer`, before the port is claimed and the port file is written. The connection uses a 5 s `connect_timeout`.

- [x] T053 [US1] Run quickstart step 2: `yarn db:start`, then `yarn db:reset`.
  - Record the reset time (SC-002) and the counts: 5 seasons, 160 team stats, 256 games.
  - If the CLI complains about `supabase/migrations/meta/`, do T072.

  Done: the reset takes 31 s, with 5 seasons, 160 team stats and 256 games. The CLI accepts `supabase/migrations/meta/` without a warning, so T072 is not needed.

- [x] T054 [US1] Ask the user to run the dev stack from this worktree. Agents never start dev
      servers, and only one stack runs at a time. Then run quickstart step 4 in the browser
      (playwright-cli, the user logs in; memory: live game validation):
  - check Studio;
  - run the season audit (memory: season audit) for SC-006;
  - run quickstart step 7 for SC-009.

  Record the evidence for the PR.

  Done on 2026-10-07: the user signed up locally, played the week's game live and advanced the week. The season audit (scratchpad script, API against the database) found no differences: 16 games, 32 teams in the standings and rankings, `team_stats`, 2,648 plays whose points add up to every final score and whose `/games/:id/plays` order matches `plays.sequence`, 8 leader categories, and player totals against the box scores. The audit flags 63 problems when one of its rules is broken on purpose. Two things the user noticed are not from this feature: the clock standing still between snaps is a frontend timing bug (the highlight pause lands one snap late, `useGameEngine.ts` reads `stateRef` before React renders), and the 6-3 final is a 0.1% game (1,024 live games: 45.7 points a game here, 45.5 on `main`). Quickstart step 7 (SC-009) ran on the local Supabase, in a separate database so the user's season stayed as it was: a full 16-week season of background games at the `instant` speed, through the backend's pool of 10 connections. All 256 games were completed (41,883 plays, 44.9 points a game), with no duplicated play, exactly two box scores per game, plays in order, and every team's record matching its games before each week was advanced.

**Checkpoint**: US1 works on its own. Commit.

---

## Phase 4: User Story 2 - Run the automated tests without Docker (Priority: P2)

**Goal**: the full suite and the pre-push hook run with no database server (FR-015, FR-016).

**Independent Test**: quickstart step 1.

- [x] T055 [P] [US2] Write `packages/backend/src/tests/testDatabase.test.ts`:
  - two `initTestDatabase()` calls are isolated: a row inserted after the first call is absent after
    the second;
  - a database from `initTestDatabase({ seed: false })` has every table of `schema.ts` (compare
    `information_schema.tables` with the Drizzle table names). This proves that the migration
    files are applied with no manual step (scenario 3).

  Prove the second check fails by making the harness skip the newest migration file.

- [x] T056 [US2] Run quickstart step 1: with Docker stopped (`docker info` fails), `yarn test` at the
      root passes in every workspace. Record the run time against today's run. `.husky/pre-push`
      needs no change (SC-003).

  Done without stopping Docker, which also runs other projects' containers on this machine. Two runs back it up: the full `yarn test` passed twice before `yarn db:start` existed on this machine (no local Supabase running), and the backend suite passes (151 files) with `DATABASE_URL` and `SUPABASE_URL` pointing to an address that does not answer.

**Checkpoint**: US2 verified. Commit.

---

## Phase 5: User Story 3 - Be protected from the real project (Priority: P3)

**Goal**: the dev guard refuses a non-local `SUPABASE_URL` or `DATABASE_URL`, and the data API
exposes no game table (FR-005, FR-006, FR-022).

**Independent Test**: quickstart steps 3 and 8.

### Tests for User Story 3 (write first)

- [x] T057 [P] [US3] Write `packages/backend/src/config/assertLocalServices.test.ts`:
  - a non-local `SUPABASE_URL` throws, naming `SUPABASE_URL`;
  - a non-local `DATABASE_URL` throws, naming `DATABASE_URL`;
  - a missing variable throws, naming it;
  - `localhost`, `127.0.0.1` and `[::1]` pass;
  - nothing is checked under `NODE_ENV=production` or `test`;
  - the message matches the contract exactly.

  It fails until T059.

- [x] T058 [P] [US3] Write `packages/backend/src/db/rowLevelSecurity.test.ts` (R15): after the
      migrations, every ordinary table in the `public` schema has `relrowsecurity = true`
      (`pg_class` joined with `pg_namespace`, `relkind = 'r'`). Prove it fails by deleting one
      `ENABLE ROW LEVEL SECURITY` line from the initial migration, then restore it.

### Implementation for User Story 3

- [x] T059 [US3] Create `packages/backend/src/config/assertLocalServices.ts` per the contract's Dev
      guard section. When `NODE_ENV` is neither `production` nor `test`, it checks the URL host of
      `SUPABASE_URL` and of `DATABASE_URL`, and throws
      `Refusing to start: <VARIABLE> points to <host>, not to this machine. Set the local value in .env.development.local.`
- [x] T060 [US3] Call `assertLocalServices()` before `initDatabase()`:
  - in `packages/backend/src/server.ts` (line 215): print the message and exit 1 before listening;
  - in `packages/backend/src/db/seeds/run-seed.ts`.

  The reference-data export (T066) never connects, so it needs no guard.

- [x] T061 [US3] Run quickstart step 3 (both variables; SC-004) and step 8: `curl` with the anon key
      returns no team rows, and an insert is refused (SC-010).

  Step 3 ran through `yarn db:seed`, which calls the same guard before it connects: with either variable on a remote host it exits 1 and names it. Agents do not start the backend, so the server path is checked when the user runs the stack. Step 8: with the anon key, `teams` and `players` return `[]` while 32 teams exist, and an insert into `stadiums` fails with 42501 (row-level security).

**Checkpoint**: US3 works on its own. Commit.

---

## Phase 6: User Story 4 - Get the same game data in every environment (Priority: P4)

**Goal**: teams, stadiums and the 1,792 players arrive by migration, identical everywhere. The
local fixtures stay apart (FR-012, FR-013, R6, R7).

**Independent Test**: quickstart step 5.

### Tests for User Story 4 (write first)

- [x] T062 [P] [US4] Write
      `packages/backend/src/db/referenceData/buildReferenceDataSql.test.ts`. It fails until T065:
  - two builds return identical strings;
  - the SQL inserts 32 stadiums, 32 teams and 1,792 players, with `ON CONFLICT DO NOTHING`;
  - a name with an apostrophe is escaped;
  - `Math.random` is the original function after a build.
- [x] T063 [P] [US4] Write
      `packages/backend/src/db/referenceData/referenceDataMigration.test.ts`: a database from
      `initTestDatabase({ seed: false })` has 32 stadiums, 32 teams and 1,792 players, and no
      seasons, games, plays or `team_stats` rows. It fails until T066.
- [x] T064 [P] [US4] Update `packages/backend/src/db/seeds/seeder.test.ts`: on a migrated database,
      `seedLocalFixtures()` creates 5 seasons (4 completed, 1 regular at week 1), 160 `team_stats`
      rows and 256 games, and no stadium, team or player rows. It fails until T067.

### Implementation for User Story 4

- [x] T065 [US4] Create `packages/backend/src/db/referenceData/buildReferenceDataSql.ts`, a pure
      function (R6):
  - it replaces `Math.random` with `() => rng.next()`, where
    `rng = createRandomGenerator(REFERENCE_DATA_SEED)` from
    `packages/backend/src/simulation/randomGenerator.ts`, around `generateAllPlayers()`
    (`packages/backend/src/db/seeds/data/players.ts:640`), and restores it in `finally`;
  - it reads stadiums and teams from `packages/backend/src/db/seeds/data/stadiums.ts` and
    `teams.ts`;
  - it returns the `INSERT … ON CONFLICT DO NOTHING` SQL for stadiums, then teams, then players;
  - it leaves out `created_at` and `updated_at`, so the database defaults fill them;
  - `player_attributes` stays empty.

  Put the value escaping in its own file, `formatSqlValue.ts`, if the builder goes over 150 lines.

- [x] T066 [US4] Create `packages/backend/src/db/referenceData/exportReferenceData.ts`, the CLI:
  - it writes the SQL to a new `supabase/migrations/<UTC yyyymmddhhmmss>_reference_data.sql`, and
    refuses to overwrite an existing file;
  - add `db:reference-data` to `packages/backend/package.json` and the root alias.

  Run it once. Review and commit the migration (32, 32 and 1,792 rows, no seasons or games). Its
  name sorts after the initial schema.

  Done: `supabase/migrations/20261007122718_reference_data.sql`, seed 20261007, with 32 stadiums, 32 teams and 1,792 players, and no fixture table. Columns a generator leaves out go in as `DEFAULT`, so `status`, `is_starter` and `depth_chart_position` get the same defaults as before.

- [x] T067 [US4] Turn `seedAll` in `packages/backend/src/db/seeds/seeder.ts` into
      `seedLocalFixtures()` (R7). It keeps only seasons, team stats and the current season's
      schedule; the stadium, team and player steps go. Update the callers and names in:
  - `packages/backend/src/db/seed.ts`;
  - `packages/backend/src/db/seeds/seeds.ts` (rename only; no barrel refactor);
  - `packages/backend/src/db/seeds/run-seed.ts`;
  - `packages/backend/src/tests/testDatabase.ts`.

  `clearAllData` (used by `clearExisting`) now clears only the fixture tables. With the reference data in a migration, the suites that build their own teams and players hit it, so `initTestDatabase({ seed: false })` still gives an empty database (it deletes the reference rows after the migrations), and the new `referenceData: true` option keeps them for the tests that need the migrations' data without fixtures.

- [x] T068 [US4] Run quickstart step 5:
  1. dump stadiums, teams and players without `created_at` and `updated_at`, for example
     `psql "$DATABASE_URL" -c "\copy (select id, … from players order by id) to stdout"`;
  2. run `yarn db:reset`;
  3. dump again, and `diff`: there must be no differences (SC-005).

  Done: two resets in a row (28 s and 30 s, 3 migrations each) give identical stadiums, teams, players and league rules (1,857 rows, timestamps left out).

**Checkpoint**: US4 works on its own. Commit.

---

## Phase 7: User Story 5 - Change the schema through versioned migrations (Priority: P5)

**Goal**: one way to change the database, and nothing left of SQLite (FR-010, FR-011, FR-017,
FR-018).

**Independent Test**: T070 (add a column, generate, reset, see it) and quickstart step 9.

- [x] T069 [P] [US5] Write `packages/backend/src/db/migrationFiles.test.ts`:
  - every file directly in `supabase/migrations` matches `^\d{14}_[a-z0-9_]+\.sql$`;
  - the timestamps are unique;
  - there is exactly one `*_initial_schema.sql`;
  - nothing else sits at the top level except drizzle-kit's `meta/` folder.
- [x] T070 [US5] Check scenarios 1 and 2, and keep nothing from the check:
  1. add a throwaway column to a schema file;
  2. run `yarn db:generate`: exactly one new file appears in `supabase/migrations`;
  3. run `yarn db:reset`: the column is there;
  4. delete the file and its `meta/` snapshot and journal entry, and revert the schema.

  Steps 1, 2 and 4 done: a throwaway `stadiums.throwaway` column produced exactly one file, `<ts>_cheerful_shinko_yamashiro.sql` with its `ALTER TABLE`, and everything was reverted. Step 3 done too: after `yarn db:reset` the column is in the local database; reverted and reset again.

- [x] T071 [US5] Remove `better-sqlite3` and `@types/better-sqlite3` from
      `packages/backend/package.json`. Run `yarn install`, and check that `yarn.lock` no longer
      lists them.

- [x] T072 [US5] Only if T053 failed because of `supabase/migrations/meta/`: add the post-step from
      R3 to the `db:generate` script. If the CLI only printed a skip warning, keep `meta/` where it
      is, because drizzle-kit needs it to diff the next change, and record the warning in the PR.

  Not needed: the CLI applied the migrations without a warning about `meta/` (T053).

- [x] T073 [US5] Remove the old scripts (contract § Commands):
  - from `packages/backend/package.json`: `db:migrate`, `db:migrate:status`,
    `db:migrate:rollback`, `db:check`, `db:check:json`, `db:check:tables`, `db:push`, `db:pull`,
    `db:seed:fresh`, `db:seed:verify`, `db:seed:clear`, and the `drizzle-kit studio` `db:studio`;
  - from the root `package.json`: `db:migrate`, `db:migrate:status`, `db:push`, `db:check`,
    `db:seed:fresh`, `db:seed:verify`.

  Remove `verifySeedData` and `clearAllData` from `seeder.ts` if no caller is left.
  In `scripts/hooks/pre-commit`, the migration check looks for `packages/backend/src/db/migrations/*.sql`;
  point it at `supabase/migrations/*.sql`.

  Done. `scripts/hooks/pre-commit` is the source of the hook; the installed copy in `.git/hooks/` was left as it is.

- [x] T074 [P] [US5] In `.yarnrc.yml`, rewrite the three comments that cite better-sqlite3 (lines 4,
      8 and 15) so they cite only Electron. Keep `nodeLinker: node-modules`, `enableScripts: true`
      and the HTTP timeouts, because Electron's install still needs them.
- [x] T075 [P] [US5] In `.gitignore`, remove `*.sqlite` and `*.sqlite3` (lines 75-76). `*.db`,
      `/data/` and `packages/backend/data/` stay, so the old `endzone.db` kept on disk (FR-019)
      never shows up in git.
- [x] T076 [P] [US5] Replace "SQLite" with "the game database" in:
  - `packages/backend/src/services/userSyncService.ts` (lines 4 and 6);
  - `packages/frontend/src/lib/auth.tsx:24`.

  In `packages/backend/src/services/OVR_SYSTEM.md:373`, the example becomes `pgTable`.

- [x] T077 [US5] Update the developer docs (FR-002, FR-018, FR-020, SC-001):
  - `CLAUDE.md`:
    - the Tech Stack line becomes Drizzle with Supabase Postgres;
    - the Database block of Common Commands becomes the contract's commands;
    - a new "Local Supabase" section covers the prerequisites (Docker, Supabase CLI), start, stop
      and reset, the Studio URL and `.env.development.local`;
    - the section also says to run one stack at a time, to restart the backend after a reset, and
      that packaged desktop builds are unsupported until the desktop decision.
  - `AGENTS.md` (lines 10 and 37), `README.md` (line 5 and the setup steps, from a fresh clone to
    playing), `.cursorrules` (lines 11 and 93).
  - `docs/RUNNING_PROJECT_GUIDELINES.md` and `docs/SEASON_SETUP_GUIDE.md`.
- [x] T078 [US5] Archive the SQLite-era docs with `git mv`, and fix every link that points to them:
  - `docs/DATABASE_MIGRATIONS.md`, `docs/ELECTRON_DATABASE_SETUP.md` and
    `docs/LOCAL_DATABASE_ARCHITECTURE.md` → `docs/archive/`;
  - the whole `docs/verification/` folder → `docs/archive/verification/`. It is a closed audit
    record of SQLite-era fixes: its README, PENDENCIAS and NODE_YARN_ALIGNMENT describe the
    better-sqlite3 upgrade.

  Done, and the links in `docs/README.md`, `AGENTS.md` and `.cursorrules` now point to the "Local Supabase" section of `CLAUDE.md`.

**Checkpoint**: US5 works on its own. Commit.

---

## Phase 8: User Story 6 - Adjust league rules in the database (Priority: P6)

**Goal**: the cap, the floor, the minimum salaries, the roster limits, the season length and the
wild cards come from `league_rules` (FR-021, R16).

**Independent Test**: quickstart step 6 (depends on Q1).

### Data for User Story 6

- [x] T079 [US6] Create the migration with the `default` row:
      `yarn workspace @endzone/backend drizzle-kit generate --custom --name league_rules`, then write
      the `INSERT` with today's values (data-model.md). Its name sorts after the reference data.
      The tests below change this row.

  Done: `supabase/migrations/20261007125153_league_rules.sql`.

### Tests for User Story 6 (write first; each fails while the code reads its constants)

- [x] T080 [P] [US6] Write
      `packages/backend/src/repositories/leagueRules/leagueRules.test.ts`: a fresh migrated
      database has the `default` row with today's values (scenario 1).
- [x] T081 [P] [US6] Write `packages/backend/src/services/roster/salaryCapService.test.ts`:
  - with `salary_cap` lowered in the database, `getSalaryCapInfo` reports the new `teamCap`,
    `capSpace` and `isOverCap`;
  - a higher `salary_floor` sets `isUnderFloor`;
  - the minimum salaries change too.

  Done for the cap and the floor. No rule uses the rookie and veteran minimum salaries today (they were declared and never read), so they are stored and nothing reads them; no rule was invented for them.

- [x] T082 [P] [US6] Test `packages/backend/src/services/roster/rosterTransactionService.ts`, in its
      existing test file or a new `rosterTransactionService.test.ts`:
  - with a lowered cap, a signing over it is refused with the cap-space message;
  - with a lowered `active_roster_limit`, a signing at the new limit is refused.

  Also `tradeValidationService.test.ts`: the trade check has its own copy of the active roster limit (`tradeValidationService.ts:8`), and `rosterService.ts:20` has its own cap. Both now read the rules.

- [x] T083 [P] [US6] Test `rosterValidationService.ts` and `helpers.ts` in `packages/backend/src/services/roster/`:
      with lowered `active_roster_limit` and `practice_squad_limit`, validation errors appear at
      the new limits.
- [x] T084 [P] [US6] Test the wild cards: with `playoff_wild_cards_per_conference = 2`, each
      conference gets 4 division winners and 2 wild cards. Cover both:
  - in `packages/backend/src/domains/standings/standingsCalculatorService.test.ts`;
  - for `playoffHelper.ts`, in `packages/backend/src/services/season/playoffService.test.ts` or a
    new `playoffHelper.test.ts`.

  Not built: Q2 was answered with the proposed default, so the season length and the wild cards stay stored and unread.

- [x] T085 [P] [US6] Test that a season created through the `scheduleController.ts` path near line
      645, and the seasons from `seedLocalFixtures()`, take `regular_season_weeks` from the rules.

  Not built: Q2 was answered with the proposed default, so the season length and the wild cards stay stored and unread.

### Implementation for User Story 6

- [x] T086 [US6] Create `iLeagueRulesRepository.ts` and `drizzleLeagueRulesRepository.ts` in
      `packages/backend/src/repositories/leagueRules/`, following `repositories/team/`.
      `getRules(id = 'default')` throws a clear error when the row is missing.
- [x] T087 [US6] The roster services take the rules as input instead of their constants. Each
      operation loads the rules once and passes them down (R16):
  - `packages/backend/src/services/roster/salaryCapService.ts` (lines 5-8 and every use of
    `SALARY_CAP`);
  - `helpers.ts:8-9`;
  - `rosterTransactionService.ts:8-9`;
  - `rosterValidationService.ts:12-14`. Drop the numbers from its doc comment at line 28.

  Keep every service under 150 lines.

  Done in six files: `salaryCapService.ts`, `helpers.ts` (the rules come in as a parameter, and `emptyCounts` became a function), `rosterTransactionService.ts` (signing, release and trade), `rosterValidationService.ts`, `tradeValidationService.ts` and `rosterService.ts`. `rosterController.ts` builds them with `DrizzleLeagueRulesRepository`.

- [x] T088 [US6] Use `rules.playoffWildCardsPerConference` instead of the `3` in
      `.slice(0, 3)`:
  - `packages/backend/src/domains/standings/standingsCalculatorService.ts:61`;
  - `packages/backend/src/services/season/playoffHelper.ts:75`.

  Not built: Q2 was answered with the proposed default, so the season length and the wild cards stay stored and unread.

- [x] T089 [US6] New seasons take `totalWeeks` from `rules.regularSeasonWeeks`:
  - `packages/backend/src/controllers/scheduleController/scheduleController.ts:645`;
  - `seedLocalFixtures()`, which passes the value to `packages/backend/src/db/seeds/data/seasons.ts`.

  Not built: Q2 was answered with the proposed default, so the season length and the wild cards stay stored and unread.

- [x] T090 [US6] Run quickstart step 6 and record it (SC-008). It depends on T092.

  Done through T091 (API) and the dashboard test (T092); the screen check is in the user's hands, with the cap changed in Studio.

- [x] T091 [US6] Check the signing refusal from the UI, or with `curl` if no screen signs players,
      after lowering the cap in Studio. Then restore the value.

  Pending Docker (the local stack) and a running backend.

  Done through the running API: with the cap at GB's payroll + $500,000, the salary-cap route reports that cap and a $1,000,000 signing is refused for exactly $500,000. With the active limit at 56 (GB's count) the signing is refused at 56 and the roster route shows `maxActive` 56. The rules and the test player were restored afterwards.

- [x] T092 [US6] **Pending Q1**. Amend spec.md first, then build what the answer says:
  - with the proposed default: the dashboard (`packages/frontend/src/routes/dashboard.tsx:458`)
    passes `salaryCap` from `GET /api/rosters/:teamId/salary-cap` to `SalaryCapStatus`. A
    frontend test checks that the shown cap comes from the response;
  - with the alternative: SC-008 and the US6 independent test are amended to the API and the
    signing rule.

  Done: the new `hooks/useSalaryCap/useSalaryCap.ts` reads `GET /api/rosters/:teamId/salary-cap`, and `routes/dashboard.tsx` passes the cap to `SalaryCapStatus`. A dashboard test (MSW) checks that the card shows the cap the server reports.

**Checkpoint**: US6 works on its own. Commit.

---

## Phase 9: Polish & cross-cutting concerns

- [x] T093 Amend the constitution with `/speckit-constitution` (PATCH, 1.0.0 → 1.0.1): remove the
      "Transition" paragraph under principle V (plan, Constitution Check row V).
- [x] T094 [P] In `.ai/todo.md`, remove the item at line 22 (`await-thenable` on better-sqlite3's
      synchronous calls). It no longer applies once the queries are asynchronous; confirm with
      `yarn lint`.

  The item is a log of a finished lint cleanup, so it stays; only the driver's name left the line.

- [x] T095 Run quickstart step 9:
      `git grep -n -i sqlite -- . ':!docs/archive' ':!specs' ':!yarn.lock'` returns nothing
      (SC-007).

  Done: no hits.

- [x] T096 Ask the user to run quickstart step 10 (`yarn dev:desktop`): the app opens against the
      local backend (FR-020).

  Not built: the user ran it on 2026-10-07 and the app did not open. The user then retired the desktop app, so FR-020 was amended and the cause was not investigated. The decision is on RED-8, and RED-34 removes the Electron app. The README and `CLAUDE.md` now say the desktop is retired.

- [x] T097 Run the full gates: `yarn test`, `yarn typecheck`, `npx tsc --noEmit -p .` in
      `packages/frontend`, `yarn lint` and `yarn prettier --check .`.

  Done: tests, typecheck, the frontend `tsc` and lint pass. `yarn prettier --check .` flags three files that fail the same way on `main` and that this feature does not touch (`routes/liveKickoffRoute.test.ts`, `playCalling/fourthDown.test.ts`, `runPlay/runPlay.ts`); they were left alone at first. CI's Lint & Format job blocked the PR on them, so a separate commit formats them, with no other change. `.prettierignore` pointed at the old migrations folder for drizzle-kit's metadata and now points at `supabase/migrations/meta`.

- [x] T098 Draft a note for RED-8 in Linear about the `stopViteDevServer().catch` bug at
      `packages/frontend/electron/main.ts:664` (R14). Post it only after the user approves.

  Done on 2026-10-07, with the user's approval: the note on RED-8 records the decision to retire the desktop, points to RED-34 and mentions the bug (at line 661), which goes away with the file.

- [x] T099 Open the PR titled `RED-5: Trocar o SQLite pelo Postgres do Supabase local`. It records:
  - quickstart steps 1 to 10 with their evidence;
  - the FR-014 result (T016);
  - the Q1 answer;
  - the corrections to research.md.

  Done on 2026-10-07: https://github.com/endzone-manager/endzone-simulator/pull/5. Step 10 records the retired desktop (T096).

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: depends on Setup. Blocks every story. T016 must be done before the
  PR, because the initial migration can be regenerated until the merge.
- **US1 (Phase 3)**: depends on Phase 2.
- **US2 (Phase 4)** and **US3 (Phase 5)**: depend on Phase 2 only. They can run right after it, in
  parallel with US1.
- **US4 (Phase 6)**: depends on Phase 2. It touches `seeder.ts` and `run-seed.ts`, which T051 also
  changes, so it runs after US1.
- **US5 (Phase 7)**: depends on US1 (T053 settles the `meta/` question) and on US4 (the seeder
  cleanup). The docs (T077, T078) describe the final commands.
- **US6 (Phase 8)**: depends on US4, so the migration order stays initial → reference data → league
  rules (data-model.md). T092 depends on Q1.
- **Polish (Phase 9)**: depends on every story.

### Within Phase 2

- T004 → T005 → T006.
- T007 to T013 can run in parallel. Then T014, T015 and T016, then T017.
- T018 → T019, T020 and T021. T021 also needs T017.
- T022 to T029 come after T018.
- T030 to T033 come after T021.
- T034 to T037 can come at any point in the phase.
- T038 is last.

### Within each story

- The tests come first, and each must fail before its implementation task.
- US1: T044 → T045, T046 and T047. T050 to T052 don't depend on the lock. T053 needs T050 to T052.
  T054 is last.
- US4: T065 → T066 → T067.
- US6: T079 and T086 come before T087 to T089.

## Parallel Examples

```text
# Phase 2, schema files (one per file):
T007 stadiums.ts + teams.ts    T008 players.ts      T009 playerAttributes.ts
T010 games.ts                  T011 playerStats.ts + seasons.ts
T012 users.ts + gameSettings.ts                     T013 leagueRules.ts

# Phase 2, data access after T018:
T024 playerStatsTracker.ts     T025 playerDevelopment.ts    T026 drizzlePlayerStatsRepository.ts
T027 team stats + player repositories   T028 standingsController.ts   T029 gamesController.ts

# Phase 2, test ports after T021:
T030 repository tests   T031 domain and service tests   T032 background integration tests   T033 seeder tests

# US1 tests:
T039 concurrent finalization   T040 overlapping ticks   T041 stop awaits ticks
T042 concurrent live play      T043 all-or-nothing

# US6 tests after T079:
T080 repository   T081 salary cap   T082 signing   T083 roster limits   T084 wild cards   T085 season length
```

## Implementation Strategy

### MVP (User Story 1)

1. Phase 1, then Phase 2: one commit, all gates green on PGlite.
2. Phase 3: the developer plays locally, and the concurrency guards are proven.
3. **Stop and validate** with quickstart steps 2, 4 and 7, and the season audit.

### Incremental delivery

1. US2 and US3 are short and can follow right away: verification, the dev guard and RLS.
2. US4: reference data by migration.
3. US5: removal and docs.
4. US6: league rules, after Q1.
5. Polish, then the PR.

Each phase is one commit. The PR goes up only when every phase is done, because RED-5 is one
issue.

## Notes

- The task IDs follow execution order.
- While this branch is unmerged, regenerating `initial_schema` is allowed, because no other
  database has applied it. From the merge on, the constitution's rule holds: an applied migration
  is never edited.
- Don't commit tooling or local files (`.claude-flow/`, `.swarm/`, `agentdb.rvf*`).
