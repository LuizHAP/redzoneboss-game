---
description: 'Task list for RED-6, migrations applied by CI on main'
---

# Tasks: Migrations Applied by CI on Main

**Input**: Design documents from `specs/006-ci-applies-migrations/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ci-checks.md,
quickstart.md

**Tests**: the constitution (Principle II) requires a test for every rule, written first and seen
failing. The order, edit and atomicity rules get unit tests. The workflow's behavior is proven on
real pull requests (quickstart steps 4 and 5).

**Organization**: tasks are grouped by user story. FR-008 and FR-009 (the order and edit rules) sit
with US3, since they are part of a pull request proving that its migrations will apply.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

**Purpose**: a baseline to compare against.

- [x] T001 Record the baseline in the RED-6 worktree: `yarn test` passes,
      `actionlint .github/workflows/ci.yml` passes, and `yarn db:generate` prints
      `No schema changes` and leaves `git status -- supabase/migrations` clean. Note PR #5's CI
      timings (backend tests about 7.5 minutes) for SC-007.

  Done: `yarn test` passes (backend 1,325 and 3 skipped, frontend 813, shared 35), `actionlint` passes and `yarn db:generate` writes nothing. PR #5's backend tests took 7 min 28 s.

---

## Phase 2: Foundational

**Purpose**: the `migrations` job that US1 waits for and US2 and US3 fill.

- [x] T002 Add the `migrations` job ("Migrations") to `.github/workflows/ci.yml`, after `lint` and
      in parallel with `test`, on every pull request and push. Its steps so far:
  - `actions/checkout@v4` with `fetch-depth: 2`;
  - `corepack enable`, `actions/setup-node@v4` with `.nvmrc` and the yarn cache;
  - `yarn install --immutable`;
  - `supabase/setup-cli@v3` with `version: 2.117.0` (research R6).

**Checkpoint**: `actionlint` passes; the job only installs.

---

## Phase 3: User Story 1 - A merge to main brings the real database up to date (Priority: P1) 🎯 MVP

**Goal**: every push to main applies the pending migrations to the real project, through
Supabase's GitHub integration, with no credential in GitHub.

**Independent Test**: quickstart steps 6, 7 and 8 (after the merge, with the user).

- [x] T003 [US1] ~~Add the `migrate` job ("Apply migrations to Supabase") to
      `.github/workflows/ci.yml`~~, with the repository secrets, `supabase link` and
      `supabase db push`.

  Dropped on 2026-10-07: built and committed in `3066236`, then replaced at the user's request by
  Supabase's GitHub integration (spec, Clarifications; research R10). T022 removes it.

- [x] T022 [US1] Remove the `migrate` job from `.github/workflows/ci.yml` and every reference to a
      Supabase secret (FR-005, SC-004).

  Done: `ci.yml` has no `secret` left, and `actionlint` passes.

- [x] T004 [US1] Run quickstart step 6: `grep -n -i 'secret' .github/workflows/ci.yml` finds
      nothing, and `actionlint` passes.

  Done after T022: no match. (Before T022 the three `secrets.` references sat in the `migrate`
  job's `env`.)

- [x] T005 [US1] ⚠️ **User action**, before connecting the integration: quickstart step 1 in
      `specs/006-ci-applies-migrations/quickstart.md` (Postgres version and row counts of the real
      project, read-only). If the version is not 17, stop and replan.

  Done by the user on 2026-10-08: `users = 2`, `newsletter_signups = 2`. The dump's header carried
  no server version; the integration deploys with the project's own Postgres either way.

- [x] T006 [US1] ⚠️ **User action**, after T005: quickstart step 2 in
      `specs/006-ci-applies-migrations/quickstart.md` (connect Supabase's GitHub integration with
      "Deploy to production" on `main`). From then on every push to main deploys.

  Done on 2026-10-08, with two detours:
  - the integration was first connected to another repository, `LuizHAP/endzone-manager`, whose
    `supabase/migrations` holds `001_initial_schema.sql` and `002_seed_data.sql`. Nothing was
    pushed there while it was connected, and the real project shows none of its tables;
  - the real project already had a migration history: 10 versions from 2024 and 2025
    (`20240101000001_create_enums_and_users` to `20250101000003_fix_user_rls_policies`) that are
    in no file of this repository, so every deployment would stop with
    `Remote migration versions not found in local migrations directory.` Their tables were dropped
    long ago, and what is left of them is in `20261007210000_remote_schema.sql`. The user copied
    the history to `supabase_migrations.schema_migrations_backup_20261008` and deleted the 10 rows
    (`remaining = 0`), the same as `supabase migration repair --status reverted`.

  First deployment, after the push of `28aebee` to main at 13:04:59 UTC on 2026-10-08: the real
  project's history lists `20261007112601_initial_schema`, `20261007122718_reference_data`,
  `20261007125153_league_rules` and `20261007210000_remote_schema`. Counts read by the user right
  after: `users = 2` (as before), `users` with a `favorite_team_id` = 0, `newsletter_signups = 2`
  (as before), `teams = 32`, `players = 1792`, `league_rules = 1` (SC-001, SC-005).

**Checkpoint**: nothing reaches the real project until the integration is connected and main
receives a push.

---

## Phase 4: User Story 2 - A pull request that changes the schema without its migration fails (Priority: P1)

**Goal**: the schema check of FR-006.

**Independent Test**: quickstart step 5, first row.

- [x] T007 [US2] Add the step "Schema matches its migrations" to the `migrations` job in
      `.github/workflows/ci.yml`: `timeout-minutes: 3`, `yarn db:generate`, then fail with the
      contract's `::error::` line and the `git status --porcelain -- supabase/migrations` output
      when it is not empty (research R5).

**Checkpoint**: the step passes on this branch, where the schema and the migrations agree.

---

## Phase 5: User Story 3 - A pull request proves that every migration applies from zero (Priority: P2)

**Goal**: the from-zero check (FR-007) and the order, edit and atomicity rules (FR-004, FR-008,
FR-009).

**Independent Test**: quickstart step 5, rows 2 to 5.

### Tests for User Story 3 (write first, see them fail)

- [x] T008 [P] [US3] Write
      `packages/backend/src/db/migrationChanges/findMigrationProblems.test.ts` against the
      data-model's problem kinds and the contract's messages:
  - no change gives no problem;
  - `M` or `D` on a `.sql` file that is on main gives `changedOnMain`;
  - `M` on `meta/_journal.json` or a snapshot gives nothing;
  - an added file whose version equals or is below the newest on main gives `outOfOrder`, and one
    above it gives nothing;
  - an added file with a statement starting with `CREATE INDEX CONCURRENTLY`,
    `CREATE UNIQUE INDEX CONCURRENTLY`, `REINDEX … CONCURRENTLY`, `VACUUM`, `ALTER SYSTEM` or
    `CLUSTER`, in any case and after `--> statement-breakpoint`, gives `notTransactional`;
  - the word "Cluster" inside an `INSERT` value gives nothing;
  - each problem's message matches `contracts/ci-checks.md`.

  Run it and record that it fails because the module does not exist.

- [x] T009 [P] [US3] Write
      `packages/backend/src/db/migrationChanges/readMigrationChanges.test.ts` against a throwaway
      git repository in a temporary folder:
  - a base commit with two migrations and `meta/_journal.json`;
  - a head commit that changes one migration, adds one, removes none and touches the journal;
  - the reader returns the base's migration names, the changes with their status (renames as `D`
    plus `A`), and the added files' contents;
  - a base ref that does not exist makes it throw with git's message.

  Run it and record that it fails because the module does not exist.

  Done: both test files (T008 and T009) failed with `Cannot find module` before the code existed.

### Implementation for User Story 3

- [x] T010 [US3] Create `packages/backend/src/db/migrationChanges/types.ts` (`MigrationChange`,
      `MigrationProblem`) and `findMigrationProblems.ts`, a pure function that makes T008 pass.

  Done: 13 tests pass. Breaking each rule on purpose fails its tests: `<` instead of `<=` (1 test), no `meta/` exemption (1), no statement scan (6). A first version also checked that a changed file was on main; no test could fail without it, because a diff against main only changes files main has, so it was removed.

- [x] T011 [US3] Create `packages/backend/src/db/migrationChanges/readMigrationChanges.ts`, which
      runs `git diff --name-status --no-renames <base> HEAD -- supabase/migrations` and
      `git ls-tree --name-only <base> supabase/migrations/`, and makes T009 pass.

  Done: 4 tests pass. The first commit attempt ran these tests from the pre-commit hook, which
  sets GIT*DIR and GIT_INDEX_FILE to the repository being committed. Those variables beat `cwd`, so
  the throwaway repository's `git init` and commits hit the real one: five stray commits on this
  branch and `core.bare=true` in the shared config, which stopped every worktree. Both were undone
  (`core.bare` back to false, the branch reset to `57dcd05` with the files untouched, nothing
  pushed). The reader and the test's own git calls now drop every `GIT*` variable. The new test
  "reads the repository it is given inside a git hook" fails without that and passes with it, and
  the suite run with GIT_DIR pointed at a stand-in repository left that repository with no commit.

- [x] T012 [US3] Create `packages/backend/src/db/migrationChanges/checkMigrationChanges.ts`, the
      command of `contracts/ci-checks.md` (base ref argument defaulting to `HEAD^1`; exit 0, 1 or
      2; `::error file=…::` lines). Add the script `db:check-migrations`, which runs that file
      with `tsx`, to `packages/backend/package.json`.
- [x] T013 [US3] Run `yarn workspace @endzone/backend run db:check-migrations HEAD~1` locally on
      this branch and record the output: no migration changed since the previous commit, so it
      prints `Migration rules: OK (0 new migration(s)).` and exits 0.

  Done: `HEAD~1` prints `Migration rules: OK (0 new migration(s)).` and exits 0; `49feb0a~1`, before RED-5, prints `OK (3 new migration(s))`; `no-such-ref` prints git's `fatal: Not a valid object name no-such-ref` and exits 2.

- [x] T014 [US3] Add the step "Pull request keeps the migration rules" to the `migrations` job in
      `.github/workflows/ci.yml`, with `if: github.event_name == 'pull_request'`, running
      `yarn workspace @endzone/backend run db:check-migrations`.
- [x] T015 [US3] Add the step "Migrations apply from zero" to the `migrations` job in
      `.github/workflows/ci.yml` (research R6): copy `supabase/config.toml` into
      `$RUNNER_TEMP/fresh/supabase/` next to an empty `migrations` folder, run
      `supabase db start --workdir "$RUNNER_TEMP/fresh"`, then from the repository root
      `supabase db push --db-url postgresql://postgres:postgres@127.0.0.1:54422/postgres --yes`.

  Done, and run locally before CI on a throwaway database (another `project_id`, port 55422):
  - `db start` on the empty folder took 19 s, and `db push` applied the three migrations (1,792 players, 32 teams, three history rows);
  - `--db-url` asks for SSL by default and the local database has none, so the URL carries `sslmode=disable`;
  - a migration that creates a table and then reads a missing one failed naming the file, and left neither the table nor a history row (FR-004);
  - a migration dated before the newest applied one was refused with `Found local migration files to be inserted before the last migration on remote database.` (research R2).

**Checkpoint**: T008 and T009 pass; `actionlint` passes.

---

## Phase 6: User Story 4 - The migration rules are written where developers look (Priority: P3)

**Goal**: FR-010.

**Independent Test**: someone who has not read the spec finds how to add a column, how to remove
one and what to do when the run on main fails.

- [x] T016 [US4] Write `docs/DATABASE_MIGRATIONS.md`:
  - creating a migration: `yarn db:generate`, `drizzle-kit generate --custom` for SQL drizzle-kit
    cannot express, or a data-only file with a 14-digit timestamp outside drizzle-kit's journal;
  - the rules: never edit a migration on main; remove a column or table in two steps, and why; no
    non-transactional statements (research R2);
  - each CI check, what it guards and how to fix its failure (`contracts/ci-checks.md`);
  - how the real project receives migrations (Supabase's GitHub integration), how it is set up and
    where its deployments show, and that no developer machine applies migrations to it;
  - what to do when the run on main fails, including the late ordering conflict of the spec's Edge
    Cases.
- [x] T017 [P] [US4] Point to `docs/DATABASE_MIGRATIONS.md` from the database section of
      `CLAUDE.md` (the **Migrations** bullet) and from the local Supabase section of `README.md`,
      one line each.

**Checkpoint**: the doc covers every FR-010 item.

---

## Phase 6b: Baseline of the real project (FR-011)

**Goal**: local, tests and CI start from the tables the real project already has.

**Independent Test**: after `yarn db:reset`, `\dt public.*` lists the newsletter tables next to the
game's, and `realProjectTables.test.ts` still passes.

- [x] T023 ⚠️ **User action**: dump the real project's `public` schema, read-only, into
      `/tmp/endzone-prod-schema.sql`.

  Done by the user on 2026-10-07 (`supabase db dump --schema public`, 771 lines). Besides `users`
  and `newsletter_signups` it holds a view (`newsletter_signups_analytics`), 5 enum types, 13
  functions (most for an older leagues and trades design whose tables no longer exist), username
  rules on `users`, a foreign key from `users.id` to `auth.users`, triggers and 9 policies.

- [x] T024 Write `supabase/migrations/20261007210000_remote_schema.sql` from that dump, every
      statement guarded or idempotent (FR-011). Platform defaults (schema owner, default
      privileges, grants that match them) are left out.

  Dated after RED-5's migrations instead of before, so the pull request passes its own order check
  (spec FR-011, amended).

- [x] T025 Stub the Supabase roles and auth schema for PGlite in
      `packages/backend/src/tests/supabasePlatformStubs.ts`, used by `initTestDatabase` and
      `realProjectTables.test.ts`, whose copy of the real project now follows the dump.

  Done: without the stubs the database tests failed with `schema "auth" does not exist`, and the old
  copy of the real project failed with `column "created_at" does not exist` (its newsletter table
  was not the real one). `remoteSchemaMigration.test.ts` applies the migration twice and finds no
  catalog change; with one guard removed it fails with `relation "idx_users_email" already exists`.

- [x] T026 Prove it on a real Supabase database (FR-011, SC-008).

  Done on throwaway local databases:
  - empty database: the four migrations apply; `public` holds the game's tables, the newsletter
    table and view, 9 policies and the username rules;
  - the real dump restored with 2 users and 1 newsletter row, then `supabase db push`: the four
    migrations apply, both users and the newsletter row stay (`favorite_team_id` emptied), 1,792
    players arrive, and the 9 policies and 13 functions are untouched.

- [x] T027 Make usernames follow the real project's rules (FR-012):
      `packages/backend/src/services/usernameRules/usernameRules.ts` used by `userSyncService`,
      `updateProfile` (refuses an invalid username) and `createUser` (normalizes it, and requires
      the Supabase id and the email).

  Done test-first. Before the fix: `POST /api/users` with `luiz.henrique.pansarini` failed on
  PGlite with `violates check constraint "username_format"`; without an id it failed with
  `invalid input syntax for type uuid` (since RED-5 made `users.id` a uuid); the user sync made
  `luiz_henrique_pansarini_831365` (30 characters); `updateProfile` accepted `luiz.pansarini`. All
  pass after it.

---

## Phase 7: Polish & Validation

- [x] T018 Run the full gates in the RED-6 worktree: `yarn test`, `yarn typecheck`,
      `npx tsc --noEmit -p .` in `packages/frontend`, `yarn lint`, `yarn prettier --check .` and
      `actionlint .github/workflows/ci.yml`.

  Done: all pass. `yarn test`: backend 1,342 and 3 skipped (17 new), frontend 813, shared 35.

- [x] T019 With the user's approval, push the branch and open the pull request titled
      `RED-6: Aplicar as migrations no Supabase real pelo CI da main`. Run quickstart step 4 and
      record the `Migrations` job's duration against PR #5's backend tests (SC-007).

  Done: draft PR #6. Run 37685467540: `Migrations` passed in 2 min 11 s, in parallel with the
  backend tests (7 min 25 s), so the wait did not grow (SC-007). Its log shows
  `No schema changes, nothing to migrate`, `Migration rules: OK (0 new migration(s)).`, the three
  RED-5 migrations applied and `Finished supabase db push.`

- [ ] T020 With the user's approval, run quickstart step 5 on a throwaway branch and draft pull
      request: one commit per case, each check failing with the contract's message. Record the run
      links in this file, then close the draft and delete the branch.
- [x] T021 Record the evidence of steps 4 to 6 in the pull request's description, plus what stays
      for after the merge: quickstart steps 7 and 8, which the user watches, and the counts from
      step 1 to compare.

---

## Dependencies & Execution Order

- **Setup (T001)** first.
- **Foundational (T002)** blocks US2 and US3, which add steps to the `migrations` job.
- **US1 (T022, T004)** needs nothing in this repository but the removal. **T005, then T006**, are
  the user's, and T006 starts the deployments.
- **US2 (T007)** needs only T002.
- **US3**: T008 and T009 first and failing; T010 after T008; T011 after T009; T012 after T010 and
  T011; T013 after T012; T014 after T012; T015 needs only T002.
- **US4 (T016, T017)** can start any time; T016 cites the contract, so it is easiest after US3.
- **Polish** after all stories.

### Parallel Opportunities

- T008 and T009 (different test files).
- T017 alongside T016's review.
- T007, T014, T015 and T022 all edit `ci.yml`, so they run one after another.

## Implementation Strategy

1. T001 and T002, then US1: the MVP is Supabase's integration applying migrations on main (T006),
   with this repository holding no credential (T022, T004).
2. US2 (T007): the issue's second definition-of-done item.
3. US3 test-first (T008 to T015).
4. US4 (T016, T017).
5. Polish (T018 to T021). The first deployment happens on the first push to main after T006.
