# Research: Game Data on Supabase Postgres

All paths are relative to `packages/backend/src/` unless they start at the repository root. Facts
were collected on 2026-10-06 from the code at `8e8ee09`.

## R1. Driver, ORM and tooling versions

- **Decision**: Keep Drizzle (`drizzle-orm` 0.36.4, `drizzle-kit` 0.28.1). Use `postgres` (postgres-js)
  as the runtime driver and `@electric-sql/pglite` for tests.
- **Rationale**:
  - `drizzle-orm` 0.36.4 already ships `pg-core`, `postgres-js` and `pglite`, with peer ranges
    `postgres >=3` and `@electric-sql/pglite >=0.2.0`.
  - `pg-core` tables support `.enableRLS()`.
  - `drizzle-kit` 0.28.1 supports `migrations: { prefix: 'supabase' }`.
  - The NestJS API decided for later (project "API NestJS") also uses Drizzle, so the
    repositories written here move there as they are.
- **Alternatives considered**:
  - `pg` (node-postgres): equivalent, but postgres-js is the driver Supabase and Drizzle document
    for this setup.
  - TypeORM: rejected by the user on 2026-10-06.

## R2. Local Supabase

- **Decision**: `supabase init` at the repository root, with `supabase/config.toml` versioned. It uses
  its own port block, so it never collides with another project's local stack:

  | Service         | Port  |
  | --------------- | ----- |
  | API             | 54421 |
  | Database        | 54422 |
  | Studio          | 54423 |
  | Mail (Inbucket) | 54424 |
  | Shadow database | 54420 |
  | Pooler          | 54429 |
  | Analytics       | 54427 |

  The auth settings are:
  - `site_url = "http://localhost:5173"`, with `additional_redirect_urls` for `127.0.0.1:5173`;
  - e-mail confirmations stay off, which is the CLI default.

- **Rationale**:
  - The CLI (2.117.0, installed) defaults to Postgres 17 and ports 54320–54329, and to
    `site_url` `127.0.0.1:3000`, which is wrong for Vite.
  - The user runs other projects locally (spec edge case).
- **Alternatives considered**: default ports, which collide with any other Supabase project on the
  machine.

## R3. One source of truth for the schema and migrations

- **Decision**:
  - `drizzle.config.ts` switches to `dialect: 'postgresql'`, `out: '../../supabase/migrations'`,
    `migrations: { prefix: 'supabase' }` and `dbCredentials.url = DATABASE_URL`.
  - The SQLite migrations (`db/migrations/0000…0005`, both `0001_*` files, and the journal that lists
    only 2 entries) are deleted.
  - One initial migration is generated from the new `pg-core` schema.
  - Reference data and league rules go into separate, hand-reviewed migrations (R6, R7).
  - Applied migrations are never edited (constitution, principle V).
- **Rationale**: `supabase db reset` (local) and `supabase db push` (CI, RED-6) apply exactly the
  `<timestamp>_name.sql` files in `supabase/migrations`.
- **Open point**: drizzle-kit writes a `meta/` folder inside `out`. Supabase only reads files that
  match its name pattern, so `meta/` should be ignored. Verify with the first `supabase db reset`
  (quickstart step 2). If the CLI complains, the fallback is to move `meta/` with a small post-step
  in the `db:generate` script.

## R4. Tests without Docker

- **Decision**:
  - `tests/testDatabase.ts` creates a fresh PGlite instance (in memory) per call.
  - It applies every `supabase/migrations/*.sql` file in name order, which is the same order and the
    same files the CLI uses.
  - It runs the local fixtures seeder (R7), unless `{ seed: false }` is passed.
  - It returns a Drizzle `pglite` database.
  - `initDatabase({ client })` lets a test inject that database into the singleton.
- **Rationale**:
  - The pre-push hook runs the whole suite; PGlite is Postgres 17 compiled to WASM and runs in
    process.
  - Applying the SQL files directly avoids depending on drizzle's journal and proves the real
    migrations run.
- **Supabase objects in migrations**: the initial migration only uses plain Postgres (tables,
  constraints, `ENABLE ROW LEVEL SECURITY`), so PGlite runs it unchanged. Policies that use
  `auth.uid()` come with the NestJS API (RED-27), which adds a test shim for the `auth` schema.
- **Tests that change**:
  - 12 files have SQLite DDL written by hand (the 6 repository tests, standingsCalculatorService,
    scheduleGenerator, drizzleSeasonStores, gameFinalization, dbTracking, dbDevelopment). They move
    to `initTestDatabase({ seed: false })` plus inserts.
  - 9 integration tests use `getSqlite().prepare`; they move to Drizzle queries.
  - 7 tests use `ORDER BY rowid` (R8).
  - `game.test.ts:453` asserts better-sqlite3's "cannot return a promise" and is rewritten to assert
    transaction rollback.
  - `electron-db-init.test` and the `runMigrations` callers (seeder.test,
    backgroundGameSimulation.test) are removed with the code they test.
  - The 10 controller tests that mock `@/db/connection` keep working: they never call
    `.run()`, `.all()` or `.get()`.
- **Alternatives considered**: running tests against the local Supabase. Rejected because it needs
  Docker on every push (spec FR-015).

## R5. Column types

- **Decision**: map SQLite types to the Postgres type that keeps today's values and meaning.

  | Today (SQLite)                                                                     | Postgres                       | Notes                                                                                                                                                                               |
  | ---------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `text` ids                                                                         | `text`                         | unchanged                                                                                                                                                                           |
  | `integer`                                                                          | `integer`                      | no value exceeds 2^31 (no epochs, no seeds)                                                                                                                                         |
  | `real` (`players.salary`)                                                          | `double precision`             | SQLite REAL is 8 bytes. pg `real` (4 bytes, about 7 digits) would round $47.2M salaries.                                                                                            |
  | `integer({mode:'boolean'})` (7 columns)                                            | `boolean`                      | plays.isScoring, players.isStarter, gameSettings.localStorageMigrated and 4 user settings                                                                                           |
  | `text({enum})`                                                                     | `text` + `CHECK (col IN …)`    | today there is no check. Postgres enforces the same lists, and an invalid value fails loudly.                                                                                       |
  | text dates (`createdAt`, `updatedAt`, `scheduledDate`…)                            | `text`                         | code writes and compares ISO strings; changing them to `timestamptz` is out of scope (parity)                                                                                       |
  | `.default('CURRENT_TIMESTAMP')`                                                    | `.default(sql\`now()::text\`)` | today drizzle emits the string literal `'CURRENT_TIMESTAMP'`, so rows that omit the column store that text. Postgres stores the real time. No code reads these columns (inventory). |
  | JSON in text (`selectedFranchiseData`, `tutorialProgress`, `savedGames.gameState`) | `text`                         | code parses and stringifies; unchanged                                                                                                                                              |

- **Constraint fix**: `team_game_stats` gets `UNIQUE (game_id, team_id)`. Today
  `simulationService.ts:578` uses `onConflictDoNothing()` with no unique, so it never deduplicates.
  This also backs FR-023.
- **Raw `sql\`CURRENT_TIMESTAMP\`` in text columns** (`drizzleTeamStatsRepository.ts:57`,
  `drizzlePlayerStatsRepository.ts:107,151`): replaced by `now()::text`, so the format is the same as
  the default.

## R6. Reference data in migrations

- **Facts**:
  - Teams (32) and stadiums (32) are static arrays (`db/seeds/data/teams.ts`, `stadiums.ts`).
  - Players come from `generateAllPlayers()`, with `Math.random` everywhere and no seeded RNG. The
    result is 56 per team, 1,792 rows, ids `player-<abbr>-NNN`, and no free agents.
  - `player_attributes` is never written or read (the simulation derives attributes from OVR at
    runtime).
- **Decision**:
  - A script `db/referenceData/exportReferenceData.ts` runs the existing generators once with
    `Math.random` replaced by the project's seeded RNG (fixed seed, recorded in the script).
  - It writes `supabase/migrations/<ts>_reference_data.sql` with `INSERT … ON CONFLICT DO NOTHING`
    for stadiums, teams and players.
  - The SQL file is committed and reviewed. The script is kept so a future change can produce a
    new migration, never edit this one.
  - `player_attributes` stays empty (spec assumption).
- **Known consequence**: base salaries keep today's inflated values. RED-13 fixes them with a new
  data migration.
- **Alternatives considered**: generating players in the local seeder on every reset. Rejected
  because the rosters would differ per machine and production would get none (spec FR-012).

## R7. Local fixtures (season in progress) apart from migrations

- **Facts**:
  - `seasonsData` depends on the clock: 5 seasons, `season-<year-4>` to `season-<year>`.
  - Past seasons are completed and get random team stats; the current one is regular, at week 1.
  - The schedule generator shuffles with `Math.random` and creates 256 games.
- **Decision**:
  - `seedAll` becomes `seedLocalFixtures()`, which only creates seasons, team stats and the current
    season's schedule.
  - Reference data now comes from migrations, so the stadium, team and player steps are removed.
  - It runs:
    - in `yarn db:reset`, after `supabase db reset`, against `DATABASE_URL`;
    - in `initTestDatabase`, as today.
  - `supabase/config.toml` sets `[db.seed] enabled = false`. There is no `seed.sql`, because the
    fixtures need the TypeScript schedule generator.
  - The fixtures stay non-deterministic, as today. Tests that rely on a specific schedule already
    control their own data (memory: flaky background tests).
- **Deviation from the issue text**: the issue says the `supabase/seed.sql` holds the local test
  data. The plan keeps the fixtures in TypeScript instead, for the reason above. The outcome
  required by spec FR-013 (fixtures apart from migrations, never reaching the real project) is
  unchanged.

## R8. Play order without `rowid`

- **Facts**:
  - `gamesController.ts:142` and `standingsController.ts:389` order plays by `rowid`.
  - 7 tests do too.
  - `plays` has no other order column.
- **Decision**: add `plays.sequence` (`integer generated always as identity`) and order by it. The
  insertion order is the same as today's `rowid`.

## R9. Async I/O: ordering, concurrency and transactions (FR-023)

- **Facts**:
  - Every DB call that is awaited today resolves without real I/O, so async chains never
    interleave.
  - With Postgres, they will. The inventory found:
    - overlapping worker ticks (`workerOrchestrationService.ts:70-72,146-152`: `setInterval` with 0
      or 500 ms and no in-flight guard);
    - double finalize (`gameFinalization.ts:48-51` and `recordGameResult.ts:22-26` check, then
      write);
    - ticks that keep writing after stop;
    - accelerate and sync loops interleaving with ticks;
    - `executeLivePlay` with no per-game guard.
  - Multi-write operations (`finalizeGame`, `recordGameResult`, `advanceWeek`, `resetSeason`) have
    no transaction.
- **Decision**:
  1. **Per-game mutex in the process.** A tiny keyed lock wraps every play execution (background
     tick and live play) and finalization. A worker tick that finds its game locked is skipped.
  2. **Status guard in SQL.** Finalization does `UPDATE games SET status='completed' … WHERE id=?
AND status <> 'completed' RETURNING id` inside the transaction. If no row comes back, the game
     was already finalized, and stats and standings are not touched again.
  3. **Transactions.** `finalizeGame`, `recordGameResult`, `advanceWeek` and `resetSeason` each run
     in one `db.transaction(async tx => …)`, and the repositories accept the transaction.
  4. **Stop and await.** `stopWeekSimulation` and `stopAll` clear intervals, then await in-flight
     ticks before returning, so `advanceWeek` and `resetSeason` never race a running tick.
  5. The two read-after-write spots (`playerStatsTracker.ts:78→101`, `playerDevelopment.ts:155→164`)
     become awaited, in order.
- **Tests**:
  - A test fires two finalizations of the same game at once: one result, standings counted once.
  - A test runs ticks at a 0 ms interval with slow DB calls: no duplicated play.
  - Both are proven to fail without the guards (constitution, principle II).

## R10. Postgres semantics that differ from SQLite

- **Counts and sums** come back as `bigint` strings:
  - `drizzlePlayerRepository.ts:92`;
  - `standingsController.ts:278-289`, `:319` and `:444`. Lines 331 and 346 compare the `:319` and
    `:289` results with `=== 0`.
  - **Decision**: use Drizzle's `count()`, or `sql<number>\`…\`.mapWith(Number)`, at each site.
- **Upsert with an unqualified column** (`drizzlePlayerStatsRepository.ts:120`
  `COALESCE(col,0) + COALESCE(excluded.col,0)`): ambiguous in Postgres. **Decision**: qualify it as
  `player_stats.col`.
- **NULL ordering**: SQLite sorts NULL as the smallest value, and Postgres as the largest.
  - `playerStatsTracker.ts:193` (DESC over a LEFT JOIN) and `drizzlePlayerStatsRepository.ts:68`
    (DESC): Postgres puts NULLs first. Players with no stats would top the leaderboards.
  - `drizzlePlayerRepository.ts:59` (ASC, `depthChartPosition`): Postgres puts NULLs last, where
    SQLite puts them first.
  - **Decision**: keep today's order with an explicit `NULLS LAST` on the two DESC sites and
    `NULLS FIRST` on the ASC site.
- **`||`** (3 sites) works the same way. `.returning()` and composite-PK `onConflict` targets work
  the same way.

## R11. Connection module

- **Decision**: `db/connection.ts` keeps its public names, so callers don't change:
  - `initDatabase(config?)` creates the postgres-js client from `DATABASE_URL`, or takes an injected
    client (tests), and is idempotent.
  - `getDatabase()` is unchanged.
  - `closeDatabase()` becomes `async` and calls `end()`.
  - `getSqlite`, `executeRaw` and `export { db }` are removed (0 runtime importers after R12).
  - The `Database` type exported for repositories becomes `PgDatabase` (`PostgresJsDatabase |
PgliteDatabase`), replacing the better-sqlite3 type in 7 repository files.
- **Pool**: postgres-js defaults, `max: 10`. The Supabase transaction pooler (`prepare: false`) is a
  production concern for RED-6 and the hosting decision (RED-18).

## R12. What is removed

- `db/migrations/migrate.ts` and `schema-check.ts`, the SQLite `.sql` files and `meta/`, and
  `meta-schema.ts` (imported by nothing).
- `db/electron-db-init.ts`, its test, the `@endzone/backend/db/electron-db-init` export, and the
  alias in `packages/frontend/vitest.config.ts:47-49`.
- `routes/database.ts` and its mount (`routes.ts:22`). No caller exists: no frontend, script, e2e
  test or launcher uses it.
- `better-sqlite3`, `@types/better-sqlite3`, and the native-module settings and comments in
  `.yarnrc.yml` and the electron-builder config that exist only for it.
- Yarn scripts `db:migrate*`, `db:check*`, `db:push`, `db:pull` and `db:seed:verify`. The last one
  checks wrong counts anyway.

## R13. Settings and the dev guard

- **Facts**:
  - `server.ts:15` calls `dotenv.config()` with no path, and yarn runs the backend from
    `packages/backend`, where there is no `.env`. So the backend never reads the root `.env` today.
  - Vite reads the root (`envDir`) and loads `.env.development.local` in dev on its own.
- **Decision**:
  - A small `config/loadEnvironment.ts` loads the root `.env`, then `.env.development.local` when
    `NODE_ENV` is not `production`. It is called first in `server.ts`, `drizzle.config.ts` and the
    `db:reset` and reference-data scripts.
  - `config/assertLocalServices.ts` runs before `initDatabase()` in `startServer` (`server.ts:215`)
    and in those scripts. When `NODE_ENV` is not `production`, it throws if the host of
    `SUPABASE_URL` or `DATABASE_URL` is not `localhost`, `127.0.0.1` or `::1`, naming the variable.
  - It does not run under `NODE_ENV=test` (tests use PGlite and never read those variables).
- **Rationale**: the shared `.env` holds the real project's URL today. The development override
  must win, and a missing override must fail loudly (spec FR-006).

## R14. Desktop app (FR-020)

- **Facts**:
  - Dev mode (`electron:dev`) spawns `yarn dev` in `packages/backend` and keeps working.
  - Packaged mode imports `electron-db-init`, which is removed.
- **Decision**:
  - The packaged branch in `packages/frontend/electron/main.ts:617-629` stops importing the
    initializer and shows a message that packaged builds are unsupported until RED-8.
  - The developer docs say so.
  - The unrelated `stopViteDevServer().catch` bug (`main.ts:664`) is left alone (scope rule), and a
    note is added to RED-8.

## R15. RLS on (FR-022)

- **Decision**:
  - Every game table gets `ENABLE ROW LEVEL SECURITY` with no policies. Drizzle's `.enableRLS()`
    emits it in the initial migration.
  - The `league_rules` table (R16) is included.
  - The backend connects as the `postgres` role (local `DATABASE_URL`), which bypasses RLS.
  - The `anon` and `authenticated` roles, used by the data API with the public key or a user's key,
    see nothing and can write nothing.
- **Verification**:
  - With the local stack, a `curl` to `/rest/v1/teams` with the anon key returns an empty list or
    401 (quickstart).
  - An automated test checks that every table in the `public` schema has `relrowsecurity = true`.
- **Rationale**: tables in `public` are exposed by Supabase's data API. Without RLS, the public key
  shipped in the frontend could read and write the whole game once migrations reach the real project
  (RED-6). Per-user policies come with RED-27 and RED-7.

## R16. League rules in the database (FR-021)

- **Decision**: a single-row table `league_rules` (id `'default'`), delivered by a migration with
  today's values. Single row for now; careers can get their own rules later (RED-11).

  | Column                              | Value today | Read today from                                                                                                                 |
  | ----------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
  | `salary_cap`                        | 255400000   | `services/roster/salaryCapService.ts` (`TEAM_CAP`), `helpers.ts:8`, `rosterTransactionService.ts:8`, `rosterService.ts:20`      |
  | `salary_floor`                      | 214650000   | same (`MINIMUM_SPEND`)                                                                                                          |
  | `rookie_minimum_salary`             | 795000      | same                                                                                                                            |
  | `veteran_minimum_salary`            | 1125000     | same                                                                                                                            |
  | `active_roster_limit`               | 53          | `services/roster/helpers.ts:9`, `rosterValidationService.ts:13`, `rosterTransactionService.ts:9`, `tradeValidationService.ts:8` |
  | `practice_squad_limit`              | 16          | same                                                                                                                            |
  | `regular_season_weeks`              | 18          | `seasons.totalWeeks` default                                                                                                    |
  | `playoff_wild_cards_per_conference` | 3           | `domains/standings/standingsCalculatorService.ts:61`, `services/season/playoffHelper.ts:75`                                     |

- **Reading**:
  - A `leagueRulesRepository` loads the row.
  - The salary cap, roster validation and playoff seeding services receive the rules as input
    instead of their constants. Their async functions already await DB calls, so one read per
    operation is enough.
  - New seasons take `totalWeeks` from the rules.
- **Tests**: one test per rule changes the value in the database and checks the service uses it (a
  failing-first proof, since today's constants ignore the database).
- **Found while building it** (tasks.md Q2):
  - No rule reads the rookie and veteran minimum salaries; they are stored and nothing reads them.
  - The playoff bracket is fixed at 7 seeds and the schedule generator at its own number of weeks,
    so `playoff_wild_cards_per_conference` and `regular_season_weeks` are stored but not read
    until the bracket and the schedule can follow them.
