---
description: 'Task list for RED-35, the current season by migration and no local seed'
---

# Tasks: Current Season by Migration, No Local Seed

**Input**: Design documents from `specs/035-season-by-migration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the constitution (Principle II) requires a test for every rule, written first and seen
failing. The season builder (FR-001, FR-002, SC-005) and the test harness (FR-005) get tests. The
local reset and the real project are checked with the quickstart.

**Organization**: tasks are grouped by user story. FR-004 is split by what each story proves: the
one-step reset sits with US1, the seeder's removal with US3, whose test is the suite passing
without it.

**Rechecked after the rebase on `origin/main` at `8ee4e01`** (RED-9 merged), on 2026-10-08:

- RED-9 added two suites on `initTestDatabase({ seed: false, referenceData: true })`
  (`hubController.integration.test.ts`, `advanceWeekByNumber.integration.test.ts`). They insert
  their own season (`hub-season`, `advance-by-week-season`) with year 2026 and point
  `game_settings` at it. `seasons.year` is unique, so they need the harness to delete the
  migration's season when `seed` is false (T010).
- Still 7 suites with invented season ids, all on `seed: false`; no new seeder importer.
- Two developer docs the plan missed mention the seed: `docs/RUNNING_PROJECT_GUIDELINES.md` and
  `docs/OVR_SYSTEM_IMPLEMENTATION.md` (plan.md now lists them).
- The generator gives 256 games in weeks 1 to 16, 16 per team, not 17; data-model.md and plan.md
  are corrected.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

**Purpose**: a baseline to compare against.

- [x] T001 Record the baseline in `.worktrees/red-35`: `node_modules`, `.env` and
      `.env.development.local` are present (copy them from the main checkout if not, then
      `yarn install`); `yarn test` passes, with the per-workspace counts noted here. If a suite
      fails, run it alone three times and note whether it is a known flake
      (`backgroundPlayCalling.integration.test.ts` "keeps QB sneaks for short yardage" fails about
      1 run in 30 on main).

  Done: `.env` copied from the main checkout; `node_modules` and `.env.development.local` were there. `yarn test` passes: backend 178 files, 1,427 tests and 3 skipped; frontend 90 files, 892; shared 3 files, 39.

---

## Phase 2: Foundational

**Purpose**: the shared SQL writer both builders use (research R3).

- [x] T002 Move the private `insertStatement` and its `SKIPPED_COLUMNS` out of
      `packages/backend/src/db/referenceData/buildReferenceDataSql.ts` into a new
      `packages/backend/src/db/referenceData/insertStatement.ts` (exported, same body), and import
      it in `buildReferenceDataSql.ts`. No behavior change: write `buildReferenceDataSql()` to the
      scratchpad before the move and after it, and the two files are identical;
      `buildReferenceDataSql.test.ts` passes unchanged.

  Done: the scratchpad dumps before and after the move are byte-identical; the reference data tests pass (11).

**Checkpoint**: the reference data builds the same SQL through the shared writer.

---

## Phase 3: User Story 1 - A local reset gives a playable season in one step (Priority: P1) 🎯 MVP

**Goal**: the 2026 season, its 32 standings rows and its 256 games come from a migration, and
`yarn db:reset` alone builds them.

**Independent Test**: `yarn db:reset` on a local database holding the old seeded seasons leaves
only `season-2026` at week 1, 256 games and 32 standings rows (quickstart step 2).

### Tests for User Story 1

- [x] T003 [US1] Write `packages/backend/src/db/currentSeason/buildCurrentSeasonSql.test.ts`,
      modelled on `buildReferenceDataSql.test.ts`, and see it fail (the module does not exist):
  - two builds return the same string (SC-005);
  - `Math.random` is the same function after a build;
  - the SQL names no `created_at` or `updated_at` column, so it holds no clock value;
  - loaded statement by statement (split on `--> statement-breakpoint`) into
    `initTestDatabase({ seed: false, referenceData: true })`:
    - `seasons` holds exactly one row: `season-2026`, "2026 NFL Season", year 2026, `regular`,
      week 1 of 18, `2026-09-07` to `2027-02-09` (FR-001);
    - `team_stats` holds 32 rows for `season-2026`, one per team, wins, losses, ties, points for
      and against all 0, both ranks null;
    - `games` holds 256 rows for `season-2026`; every team plays 16 of them, at most one a week;
      weeks run 1 to 16; each game is `scheduled`, 0-0, quarter 0, `15:00`, at its home team's
      stadium; the ids are unique and UUID-shaped.

  Done: 8 tests, failing first on the missing module.

### Implementation for User Story 1

- [x] T004 [US1] Write `packages/backend/src/db/currentSeason/buildCurrentSeasonSql.ts` (≤150
      lines, types in `currentSeason/types.ts` if any) per research R2:
  - export `CURRENT_SEASON_SEED` (a fixed integer, with the same one-line _why_ comment as
    `REFERENCE_DATA_SEED`) and `buildCurrentSeasonSql(): string`;
  - the season row with the values in data-model.md and the 32 zeroed standings rows, one per
    team of `teamsData` (`@/db/seeds/data/teams`);
  - the schedule from `groupTeamsByDivision(teamsData)` and
    `createNFLSchedule(grouped, 'season-2026', '2026-09-07')`, with `Math.random` replaced by
    `createRandomGenerator(CURRENT_SEASON_SEED)` and restored in a `finally`;
  - each game id replaced, in schedule order, by a version-4 UUID built from the same generator's
    draws;
  - three `insertStatement` calls (seasons, team_stats, games) joined with
    `\n--> statement-breakpoint\n`, ending in a newline, like `buildReferenceDataSql`.

  T003 passes.

  Done: `CURRENT_SEASON_SEED = 20261008`; ids through `uuidv4({ random })` fed by the seeded generator. The 8 tests pass. Mutations checked: ids from `uuidv4()` or the shuffle left on `Math.random` each fail the same-SQL test. Game dates are asserted by calendar day only, which holds in any time zone.

- [x] T005 [US1] Write `packages/backend/src/db/currentSeason/exportCurrentSeason.ts`, mirroring
      `referenceData/exportReferenceData.ts`: header naming the script and the seed, file
      `<UTC timestamp>_current_season.sql` in `supabase/migrations`, written with `flag: 'wx'`.
      Add `"db:current-season": "TZ=UTC tsx src/db/currentSeason/exportCurrentSeason.ts"` to
      `packages/backend/package.json` (`TZ=UTC` because `createNFLSchedule` adds weeks in local
      time; research R2).
- [x] T006 [US1] Generate the migration once: `yarn workspace @endzone/backend run db:current-season`.
      Check that the new file sorts after `20261008132059_signup_creates_valid_username.sql`. Run
      the script a second time (a second later), `diff` the two files' bodies (identical, SC-005),
      then delete the second file. Commit only the first.

  Done: `supabase/migrations/20261009023329_current_season.sql`, 44.1 KB, 289 rows (1 + 32 + 256). The second run's file was byte-identical and was deleted. Home games per team: 7 for 6 teams, 8 for 20, 9 for 6.

- [x] T007 [US1] Make the root `package.json` script `db:reset` run `supabase db reset` alone
      (FR-004).
- [x] T008 [US1] Ask the user before running it, because it wipes the shared local database and
      its accounts: `yarn db:reset`, then the quickstart step 2 query through `psql` on
      `DATABASE_URL` from `.env.development.local`. Expect `season-2026:regular:w1`, 32, 256;
      record the `games_fingerprint` here for US2.

  Done on 2026-10-09, with the user's go-ahead: `yarn db:reset` applied the 6 migrations with no
  other step. Query result: `season-2026:regular:w1 | 32 | 256`, games fingerprint
  `76fce0d4fb3611ae1f5a6336722aa4fb`.

**Checkpoint**: a local reset holds the 2026 season and nothing else. Do not commit yet: until
T009 lands, the default test database runs the seeder on top of the migration's season, and the
`seed: false` suites cannot delete their teams under the migration's games. US1 and T009 go in
the same commit.

---

## Phase 4: User Story 3 - Tests run without the seeder (Priority: P2)

Placed before US2 because the full suite is red between the migration (T006) and the harness
change (T010).

**Goal**: the test database gets the season from the migrations; `seed: false` is still empty;
the seeder is gone.

**Independent Test**: the whole suite passes with the seeder's code removed (SC-004).

### Tests for User Story 3

- [x] T009 [US3] Add to `packages/backend/src/tests/testDatabase.test.ts`, and see each fail
      against the current harness:
  - the default database holds `season-2026` and no other season, 256 games and 32 standings
    rows (fails while the seeder adds 2022 to 2025);
  - `seed: false` holds no season, game or standings row (fails while the harness keeps the
    migration's rows);
  - `seed: false, referenceData: true` keeps the 32 teams and holds no season, game or standings
    row (the mode the RED-9 hub suites use).

  Done: against the old harness all three fail with the expected symptom: five seasons on the default database; `teams` cannot be deleted under the migration's `team_stats` with `seed: false`; one season left with `seed: false, referenceData: true`.

### Implementation for User Story 3

- [x] T010 [US3] In `packages/backend/src/tests/testDatabase.ts` (FR-005): drop the
      `seedDatabase` import and call; when `seed` is false, delete `games`, `team_stats` and
      `seasons`, in that order and before `players`, `teams` and `stadiums`, so the foreign keys
      hold; rewrite the `seed` line of the docblock to say it keeps the migrations' season. T009
      passes.

  Done: the harness tests, the builder and the reference data tests pass (24).

- [x] T011 [US3] Remove the seeder (FR-004, research R5): `packages/backend/src/db/seed.ts`, and in
      `packages/backend/src/db/seeds/` the files `run-seed.ts`, `seeder.ts`, `seeder.test.ts`,
      `seeds.ts`, `seedCurrentSeasonSchedule.ts`, `data/seasons.ts`, `data/seasons.test.ts` and
      `data/data.ts`. Keep `data/players.ts`, `data/stadiums.ts`, `data/teams.ts`. Remove the
      `export * from './seeds/seeds';` line from `packages/backend/src/db/db.ts`, the `db:seed`
      script from `packages/backend/package.json` and the `db:seed` script from the root
      `package.json`. `yarn typecheck` passes.

  Done: `yarn typecheck` passes.

- [x] T012 [US3] Run the suites most exposed to the change, then the full backend suite three
      times (FR-006):
  - the 7 suites with invented season ids (`standingsCalculatorService`, `game`, `season`,
    `drizzlePlayerStatsRepository`, `drizzleTeamStatsRepository`, `scheduleGenerator`,
    `seasonManagementService` tests), the two RED-9 hub suites and
    `seasonIntegrity.integration.test.ts`;
  - `yarn workspace @endzone/backend run test`, three times.

  Game ids are now fixed, so background-game suites play the same game every run (research R4):
  a failure that repeats on all three runs is caused by this change. Fix it inside that test by
  controlling the rolls, as earlier background-test fixes did, never by loosening an assertion,
  and record which suite and why here. A failure that does not repeat is compared with T001.

  Done: the 10 exposed suites pass (112 tests). Three full backend runs passed 1,432 tests each;
  their one failure was `migrationFiles.test.ts` finding a `.claude-flow` folder that a local tool
  hook had dropped in `supabase/migrations`, removed. `referenceDataMigration.test.ts` (RED-5) said
  the migrations bring no season; with `seed: false` it still passed while asserting the harness,
  so it now reads the default database and asserts the reference data plus the 2026 season and no
  play. It fails with the season migration moved aside. The default-database case left
  `testDatabase.test.ts`, which keeps the two `seed: false` cases, to avoid testing it twice.

  Research R4's consequence does not hold: the background games still vary between runs.
  `backgroundPlayCalling` "keeps QB sneaks for short yardage" failed once in the quality-gate run
  and passed 5 of 5 alone and in the 3 runs above. It is the flake already measured on main
  (about 1 in 30), not caused by this change, and left as it is.

**Checkpoint**: commit US1 and US3 together. The suite is green with no seeder.

---

## Phase 5: User Story 2 - The real project gets the same season (Priority: P1)

**Goal**: the first deployment after the merge creates the same season in the real project.

**Independent Test**: the quickstart step 2 query in the real project's SQL Editor returns the
same counts and fingerprint as T008 (SC-002).

- [x] T013 [P] [US2] Run `yarn workspace @endzone/backend run db:check-migrations origin/main`;
      expect `Migration rules: OK (1 new migration(s)).`

  Done: `Migration rules: OK (1 new migration(s)).` on `4242b07`; `yarn db:generate` prints `No schema changes`.

- [x] T014 [US2] Before the merge, ask the user to run in the real project's SQL Editor
      `select (select count(*) from public.seasons), (select count(*) from public.games), (select count(*) from public.team_stats);`
      and confirm all three are 0 (spec assumption, research R6). Any row there would make
      `ON CONFLICT DO NOTHING` skip part of the migration: stop and report instead of merging.

  Done on 2026-10-09: the user ran it in the real project's SQL Editor; all three counts are 0.

- [x] T015 [US2] After the merge and the deployment, hand the user the quickstart step 5 query
      and the T008 fingerprint; record their result here (SC-002, SC-003). The agent never runs it
      (constitution V).

  Done on 2026-10-09: PR #11 merged as `0b62c0d`, and Supabase's deployment check passed at 11:26
  UTC. The user ran the step 2 query in the real project's SQL Editor: `season-2026:regular:w1`,
  32 standings, 256 games, fingerprint `76fce0d4fb3611ae1f5a6336722aa4fb`, the same as the local
  resets, and no other season.

---

## Phase 6: User Story 4 - No made-up history, and docs that match (Priority: P3)

**Goal**: no environment holds the invented seasons, and no developer doc mentions a seed step.

**Independent Test**: quickstart step 4's `git grep` finds nothing; the local setup in the docs is
the local stack, the settings file and one reset.

- [x] T016 [P] [US4] `README.md`: the sentence before `yarn db:reset` says the reset builds the
      database from the migrations, including the 2026 season at week 1, instead of "its test
      data".
- [x] T017 [P] [US4] `CLAUDE.md`: the `yarn db:reset` comment drops ", then seed"; the
      `yarn db:seed` line goes; "The backend and the seeder refuse" becomes "The backend
      refuses"; "Teams, stadiums and players come from a migration; `yarn db:seed` only adds the
      local season data." says that teams, stadiums, players and the 2026 season come from
      migrations.

  Done: `AGENTS.md` holds the same command list as `CLAUDE.md` and mentioned `yarn db:seed` too; it got the same change.

- [x] T018 [P] [US4] `docs/DATABASE_MIGRATIONS.md` line 32: "The backend and the seeder refuse"
      becomes "The backend refuses".
- [x] T019 [P] [US4] `docs/RUNNING_PROJECT_GUIDELINES.md`: the `yarn db:reset` comment drops
      ", then seed" and the `yarn db:seed` line goes.
- [x] T020 [P] [US4] `docs/OVR_SYSTEM_IMPLEMENTATION.md` lines 401 and 402: the dead
      `db:seed:fresh` step becomes `yarn db:reset`, with its Portuguese comment saying it rebuilds
      the local database from the migrations.
- [x] T021 [US4] Run quickstart step 4's grep:
      `git grep -n -E "db:seed|seedDatabase|seedLocalFixtures" -- . ':!specs' ':!docs/archive'`;
      expect no match. Also `git grep -n "season-202[2-5]" -- packages ':!*.test.ts'` finds no
      code that creates those seasons (FR-003).

  Done: both greps find nothing.

- [x] T022 [US4] Browser check (quickstart step 3) after T008, once the user has restarted the
      backend (agents never restart it): sign up a local test account through the admin API as
      the RED-9 checks did, open the HQ; the week 1 game is offered; the standings team details
      show only the 2026 season. Screenshots in the scratchpad, results here.

  Done: on 2026-10-09, after the user restarted the backend and T030's reset, signed in as the user's local account in a headless browser at 1440 px. The HQ shows Week 1 · 2026 Regular Season, the GB @ TB game with Play, the week's 16 games scheduled, and "No games played yet". `/api/standings/seasons` lists only `season-2026`, and the Packers' team details (`/api/standings/team/team-gb/stats`) hold one season row, 2026 at 0-0. Screenshots: `red35-hq.png`, `red35-team-details.png` in the scratchpad. Seen and left as they are, since they predate this change: a team's game history lists unplayed games as "0-0 T", and the generator gives some teams the same opponent twice outside their division (GB: ATL weeks 5 and 7, BUF weeks 4 and 13).

---

## Phase 7: User Story 5 - The developer's account survives a reset (Priority: P3)

Added on 2026-10-09 at the user's request (spec Clarifications, FR-008). T025 still runs last.

**Goal**: `yarn db:reset` ends with the developer's local account ready to sign in.

**Independent Test**: with `LOCAL_ACCOUNT_EMAIL` and `LOCAL_ACCOUNT_PASSWORD` in
`.env.development.local`, `yarn db:reset`, then sign in with them in the app.

- [x] T026 [US5] Write `packages/backend/src/db/localAccount/createLocalAccount.test.ts` and see
      it fail (no module): with both variables set it calls the admin `createUser` once with the
      email, the password and `email_confirm: true` and returns `created`; an `email_exists`
      error returns `exists`; with either variable unset it calls nothing and returns `skipped`;
      any other error rejects with the email and the error's message.
- [x] T027 [US5] Write `packages/backend/src/db/localAccount/types.ts` (the admin's `createUser`
      shape and the outcome) and `createLocalAccount.ts`. T026 passes.
- [x] T028 [US5] Write `packages/backend/src/db/localAccount/setUpLocalAccount.ts`:
      `loadEnvironment()`, `assertLocalServices()`, a service-role client on `SUPABASE_URL`, then
      `createLocalAccount` and one line per outcome. Add `"db:local-account"` to
      `packages/backend/package.json` and make the root `db:reset`
      `supabase db reset && yarn workspace @endzone/backend run db:local-account`.
- [x] T029 [P] [US5] Docs (FR-007): `.env.example` names the two variables in its local-values
      comment; `README.md`, `CLAUDE.md` and `AGENTS.md` say the reset creates that account.
- [x] T030 [US5] Put `LOCAL_ACCOUNT_EMAIL` and `LOCAL_ACCOUNT_PASSWORD` with the values the user
      gave in `.env.development.local` of the main checkout and of this worktree (git-ignored, never
      committed). Run `yarn db:reset`; check the quickstart step 2 query again, that the account
      signs in through `/auth/v1/token?grant_type=password`, that `public.users` holds its row, and
      that a second `db:local-account` run prints that the account is already there.

  Done: `yarn db:reset` printed `Local account ready: lpansarini@gmail.com` right after the migrations, with no retry needed. The password grant signs in; `public.users` holds `lpansarini@gmail.com|lpansarini`; a second `db:local-account` prints `Local account already there`. The step 2 query again gives `season-2026:regular:w1 | 32 | 256` and the same fingerprint, `76fce0d4fb3611ae1f5a6336722aa4fb`.

  Done: README, CLAUDE.md, AGENTS.md and `.env.example`.

  Done: `yarn typecheck` and the backend lint pass.

  Done: the 6 tests pass. `exactOptionalPropertyTypes` needs `code?: string | undefined` for supabase-js's `AuthError` to fit.

  Done: 6 tests, failing first on the missing module.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T023 Quality gates on the final tree: `yarn test`, `yarn typecheck`,
      `npx tsc --noEmit -p .` in `packages/frontend`, `yarn lint`, `yarn prettier --check .`.

  Done on `4242b07`: typecheck, frontend `tsc`, lint pass. `yarn test` passes (backend 177 files, 1,432 tests and 3 skipped; frontend 892; shared 39). `prettier --check .` flags only the untracked local tool folders (`.claude-flow`, `.swarm`, `.claude/proven-config.json`), which a CI checkout does not have; every changed file passes.

  Again on the final tree, after US5: typecheck, frontend `tsc`, lint and prettier on every changed
  file pass; `yarn test` passes (backend 178 files, 1,438 tests and 3 skipped; frontend 892; shared
  39). One earlier full run lost `advanceWeekByNumber` "does not advance twice when the same week is
  sent again" to a 403 on its first request, a status no backend code returns; the suite passed 5
  of 5 alone and in the next full run.

- [x] T024 Self-review the diff: every hunk maps to an FR or a task here; no comment narrates the
      change; `buildCurrentSeasonSql.ts` ≤150 lines; no barrel added.

  Done: `buildCurrentSeasonSql.ts` is 69 lines; one _why_ comment on the seed; no barrel; the untracked tool folders stay out of the commit.

- [x] T025 Mark the quickstart steps run, with evidence, in this file; open the PR titled
      `RED-35: Temporada atual por migration e fim do seed local`, listing T014 and T015 as the
      user's steps around the merge.

  Done: quickstart steps 1 (T003, T006), 2 (T008, T030), 3 (T022) and 4 (T021, T023) ran, each
  recorded under its task; step 5 is T015, after the merge. `yarn lint:arch` passes (1,012 modules,
  no violation). PR opened as `RED-35: Temporada atual por migration e fim do seed local`.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002)** → **US1 (T003–T008)** → **US3 (T009–T012)**.
- **US1 and US3 are one commit**: the migration breaks the old harness, and the new harness
  needs the migration's season.
- **US2 (T013–T015)** needs the migration file (T006); T013 can run any time after it. T014 is
  before the merge, T015 after.
- **US4 (T016–T022)**: the docs (T016–T020) depend on nothing and can run in parallel with any
  phase; T021 needs T011; T022 needs T008 and a backend restart by the user.
- **US5 (T026–T030)** after US3. T022 then runs on the account T030 creates.
- **Polish (T023–T025)** last.

### Within Each User Story

- Tests (T003, T009) are written and seen failing before the code they cover.

### Parallel Opportunities

- T016, T017, T018, T019 and T020 touch different files and can run together.
- T013 runs alongside the US3 tasks.

## Parallel Example: User Story 4

```bash
Task: "T016 README.md seed sentence"
Task: "T017 CLAUDE.md commands and Local Supabase section"
Task: "T018 docs/DATABASE_MIGRATIONS.md line 32"
Task: "T019 docs/RUNNING_PROJECT_GUIDELINES.md scripts"
Task: "T020 docs/OVR_SYSTEM_IMPLEMENTATION.md dead seed step"
```

## Implementation Strategy

### MVP First

1. T001, T002.
2. US1 (T003–T008) and US3 (T009–T012), one commit: the season comes from the migration and the
   suite is green without the seeder.
3. **Stop and validate**: quickstart steps 1, 2 and 4.

### Incremental Delivery

1. MVP as above.
2. US4 docs and the browser check.
3. US2 around the merge: T013 in the PR, T014 before merging, T015 after the deployment.
