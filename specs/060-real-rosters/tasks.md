---
description: 'Task list for the real 2026 rosters'
---

# Tasks: Real 2026 Rosters with Names, Teams and OVR

**Input**: Design documents from `specs/060-real-rosters/`

**Prerequisites**: plan.md, spec.md, research.md (D1–D10), data-model.md,
contracts/realRostersCommand.md, quickstart.md

**Tests**: requested. Each import rule gets a unit test on a small fixture, written first and seen
failing. The two roster-read fixes (D8) each ship with a test shown to fail without the fix.

Paths are relative to the repository root; `RR` stands for `packages/backend/src/db/realRosters`.
The approved source files are in the session scratchpad folder `nflverse-2026-10-12` (owner's ok,
2026-10-12).

## Phase 1: Setup

- [x] T001 Add the `db:real-rosters` script (`tsx src/db/realRosters/exportRealRosters.ts`) to
      `packages/backend/package.json` and `db:real-rosters` (`yarn workspace @endzone/backend run
db:real-rosters`) to the root `package.json`. `hyparquet@1.31.2` is already a backend
      devDependency.
- [x] T002 Create `RR/types.ts`: `SourceRosterRow`, `DepthSlot`, `PlayerSignals`,
      `ImportedPlayer` (the `players` columns of data-model.md), `SlotBorrow`, `ImportReport`.

## Phase 2: Foundational (reading the files)

- [x] T003 [P] Write `RR/readCsvGz.test.ts`: quoted fields, commas and newlines inside quotes,
      doubled quotes, empty fields, a header row, a gzip buffer. Then `RR/readCsvGz.ts` returning
      rows as records.
- [x] T004 [P] Write `RR/teamIds.test.ts`: all 32 source codes map to the game ids, `LA` →
      `team-lar`, `NE` → `team-nep`, an unknown code throws `Unknown team code: <code>`. Then
      `RR/teamIds.ts`.
- [x] T005 [P] Write `RR/readContracts.test.ts` for the pure part: from plain contract records,
      pick each `gsis_id`'s latest active contract (`is_active`, highest `year_signed`). Then
      `RR/readContracts.ts`, with a thin `hyparquet` reader around it (`asyncBufferFromFile`,
      `parquetReadObjects`, the columns of D5 only).

## Phase 3: User Story 1 - A coach finds the real players on their team (P1)

**Goal**: the 32 real rosters, with names, positions, numbers, ages, colleges and statuses, reach
the database through a migration.

**Independent Test**: build the database from the migrations and compare a team's roster with the
source; every starting slot has an active player.

- [x] T006 [P] [US1] Write `RR/currentRoster.test.ts` (D1):
  - each team's latest week is taken, including a team on bye a week behind;
  - CUT, RET, TRD and TRT rows are dropped;
  - ACT and INA become `active`, RES becomes `injured_reserve`, DEV becomes `practice_squad`, EXE
    becomes `inactive`.
- [x] T007 [US1] Implement `RR/currentRoster.ts`.
- [x] T008 [P] [US1] Write `RR/positionMapping.test.ts` (D2):
  - QB, RB, FB, WR and TE map directly; OL slots come from the latest depth chart;
  - a T or G off the chart takes the side with fewer players on the team;
  - 4-3 front: LDE and RDE → DE, LDT and RDT → DT, NT → NT, WLB and SLB → OLB, MLB → MLB;
  - 3-4 front: WLB and SLB → DE, LDE and RDE → DT, NT → NT, LILB → MLB, RILB → OLB;
  - LCB, RCB and NB → CB; FS and SS stay; K, P and LS stay; KR and PR are ignored;
  - off-chart fallbacks by `depth_chart_position` and base defense;
  - the latest snapshot per team is the one with the highest `dt`.
- [x] T009 [US1] Implement `RR/positionMapping.ts`.
- [x] T010 [P] [US1] Write `RR/fillStartingSlots.test.ts`:
  - a full team is left untouched;
  - a team without an active C borrows its best active G and reports the borrow;
  - FS and SS fill each other;
  - a slot with no candidate throws `<team> has no active player for <slot>`.
- [x] T011 [US1] Implement `RR/fillStartingSlots.ts`.
- [x] T012 [P] [US1] Write `RR/buildPlayerRow.test.ts` (data-model.md):
  - age from the birth date on the source date, or 22 + years when the date is missing;
  - the first school of a list, and `None` when empty;
  - jersey 0 when empty;
  - position medians for a missing height or weight;
  - id `espn-<id>` when the `gsis_id` is empty.

  Then `RR/buildPlayerRow.ts`.

- [x] T013 [P] [US1] Write `RR/buildRealRostersSql.test.ts` on PGlite built from the migrations
      (contract, migration contents):
  - after the SQL, no `player-%` id and no stats of one remain, and the real rows are in;
  - running it twice changes nothing;
  - a second snapshot that moves one player to another team keeps his id;
  - a player missing from the second snapshot becomes `free_agent` with no team, and his stats
    stay;
  - statements are separated by `--> statement-breakpoint`.
- [x] T014 [US1] Implement `RR/buildRealRostersSql.ts` (D6), reusing `formatSqlValue` from
      `packages/backend/src/db/referenceData/`.

**Checkpoint**: US1's rules pass on fixtures.

## Phase 4: User Story 2 - Ratings reflect each player's real level (P1)

**Goal**: an OVR per player that orders players by real level, with the game's own rating
multiset per position, depth-chart starters starting, and only active players in games.

**Independent Test**: on the migrated database, the star list rates 85 or higher and every team
fills every slot; the realism tests stay within their bands.

- [x] T015 [P] [US2] Write `RR/playerSignals.test.ts` (D3):
  - depth role values 1.0, 0.6, 0.35 and 0.15;
  - snap share as 0.6 × 2026 + 0.4 × 2025, and special teams share for K, P and LS;
  - production per game for each position group;
  - draft percentile from pick 1 to the last pick, and 0 for undrafted;
  - weights renormalized over the signals present, with the rookie weights for players in their
    first two seasons;
  - ties broken by id.
- [x] T016 [US2] Implement `RR/playerSignals.ts` (snaps joined by `pfr_id`, stats and contracts by
      `gsis_id`).
- [x] T017 [P] [US2] Write `RR/generatedRatings.test.ts`: for each game position, the multiset
      equals the ratings the seeded generator (`REFERENCE_DATA_SEED`, `generateAllPlayers`)
      produces for it, and two calls return the same result.
- [x] T018 [US2] Implement `RR/generatedRatings.ts`, restoring `Math.random` afterwards as
      `buildReferenceDataSql.ts` does.
- [x] T019 [P] [US2] Write `RR/assignRatings.test.ts` (D4):
  - the best N players of a position get exactly the generated multiset, best score to best
    rating;
  - players beyond N fall from one below the generated minimum to a floor of 45;
  - within a team and slot group (RB/FB, DT/NT, MLB/ILB), ratings follow depth-chart rank by
    swapping only;
  - `is_starter` and `depth_chart_position` follow the final order.
- [x] T020 [US2] Implement `RR/assignRatings.ts`.
- [x] T021 [P] [US2] Write a failing test in
      `packages/backend/src/services/backgroundGameSimulation/__tests__/workerActivePlayers.integration.test.ts`:
      a team with an injured-reserve QB rated above its starter and more than 53 players. The
      worker's player map picks the active starter, and no injured or practice squad player.
- [x] T022 [US2] Fix `loadPlayersForWorker` in
      `packages/backend/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`:
      filter on `status = 'active'` and drop the arbitrary `limit(53)` (D8). Show T021 failing
      before and passing after.

  **Done**: the test crowds a roster like a real one (benched players first, ball carriers past row 53); without the fix 28 live plays had no player name, with it none.

- [x] T023 [P] [US2] Write a failing test next to `packages/backend/src/services/hub/hubSnapshotService.ts`
      (or extend the hub controller integration test): an injured-reserve star does not raise the
      HQ lineup strength, own or opponent's. The roster summary's payroll still counts him.
- [x] T024 [US2] Fix `hubSnapshotService.ts`: load `status` with the players and give the lineup
      strength only active players (D8). Show T023 failing before and passing after.

  **Not needed (research D8)**: the HQ lineup strength counts the players marked `is_starter`, and the import marks only active ones. No hub code changed.

**Checkpoint**: ratings and the two fixes pass; the game cannot start an injured player.

## Phase 5: User Story 3 - Payrolls look like real ones (P2)

**Goal**: real 2026 cap numbers and years left.

**Independent Test**: a sample of players matches the contract file; every payroll falls within
70–120% of the game's cap.

- [x] T025 [P] [US3] Write `RR/contractTerms.test.ts` (D5):
  - salary is the 2026 `cap_number` in dollars;
  - `apy` is used when 2026 is absent;
  - years are `year_signed + years − 2026`, at least 1;
  - a player without a contract gets the rookie or veteran minimum from `league_rules` by
    experience, for 1 year.
- [x] T026 [US3] Implement `RR/contractTerms.ts`.

## Phase 6: User Story 4 - The owner refreshes the rosters later (P2)

**Goal**: one command turns a folder of downloaded files into a new migration, with a report.

**Independent Test**: run the command on the approved folder; it writes one migration and prints
the report; a missing file stops it with the contract's message.

- [x] T027 [P] [US4] Write `RR/exportRealRosters.test.ts` for the folder check and the report:
  - a missing file gives `Missing file: <name>` and no write;
  - the report lists players per team and status, borrows, the share of depth-chart starters in
    the top half per position, the star list with ratings, and payroll shares.
- [x] T028 [US4] Implement `RR/exportRealRosters.ts`:
  - read the folder given on the command line;
  - chain T007, T009, T011, T013, T016, T018, T020 and T026;
  - validate the rules of data-model.md;
  - write `supabase/migrations/<timestamp>_real_rosters.sql` with `wx`, with a header naming the
    files, each file's update date and the counts;
  - print the report.

  The star list holds 2025 All-Pro and Pro Bowl level players present on 2026 rosters, chosen from
  the source when the command first runs and recorded in research.md.

- [x] T029 [US4] Stop exporting players in `yarn db:reference-data` (D7):
      `packages/backend/src/db/referenceData/buildReferenceDataSql.ts`, its header in
      `exportReferenceData.ts`, and `buildReferenceDataSql.test.ts` (32 stadiums and 32 teams, no
      players).
- [x] T030 [US4] Run `yarn db:real-rosters <scratchpad>/nflverse-2026-10-12` and keep the
      migration. Record the report's numbers under this task.

  **Done**: `20261012221505_real_rosters.sql` (written again after the rookie-deal and name changes). Report: 2,536 players, 73 to 87 a team, 1,738 active, 308 injured reserve, 487 practice squad, 3 exempt; no borrow; 734 of 776 depth-chart starters (94.6%) in the top half; all 32 starting QBs in the top 32; every star at 85 or higher.

- [x] T031 [US4] **Mid-build checkpoint**: show the owner, in pt-BR, the report:
  - the top 5 per position;
  - the star list with ratings;
  - every slot borrow;
  - the lowest and highest payroll share;
  - a few backups and rookies.

  Ask for the ok before anything touches the local database. Apply changes they ask for before
  going on.

  **Done**: the owner kept the OVR weights (Nacua leaves the star list), moved the cap to 2026 ($301.1M) and raised the limits to 55 active and 17 practice squad: `20261012221242_league_rules_2026.sql` (research D11, spec FR-016, SC-006 amended).

- [x] T032 [US4] Write `packages/backend/src/db/realRostersMigration.test.ts` on PGlite from all
      migrations:
  - 32 teams, each with an active player for every starting slot;
  - no `player-%` id;
  - every rating between 45 and its position's generated maximum;
  - every star at 85 or higher;
  - every team's payroll within 70–120% of `league_rules.salary_cap`;
  - the starting QB of three named teams as the source says.
- [x] T033 [US4] Update the tests that counted the 1,792 generated players:
      `db/referenceData/referenceDataMigration.test.ts`,
      `db/demoLeague/applyDemoLeague.test.ts` and `db/demoLeague/demoPlayerNames.test.ts`. They now
      count the real players, or check the reference migration on its own.

## Phase 7: User Story 5 - The demo league still makes the site's print (P3)

**Goal**: the demo league renames real players, and no demo name matches any of them.

**Independent Test**: on the migrated database, loading the demo league renames everyone and finds
no match.

- [x] T034 [P] [US5] Write a failing test in `db/demoLeague/applyDemoLeague.test.ts`: a real name in
      the database that is on neither athlete list is never produced as a demo name (D10).
- [x] T035 [US5] In `packages/backend/src/db/demoLeague/applyDemoLeague.ts`, add the database's
      current player names to the athlete index before renaming.

  **Changed (research D10)**: no code change. `athleteNames.txt` already holds every nflverse display name; players now carry their `full_name`, and `realRostersMigration.test.ts` checks every active name is on the list (22 were not with `first_name`/`football_name`).

## Phase 8: Polish, checks on the owner's stack, delivery

- [x] T036 Run the full backend suite. The realism and background tests now run on the real
      rosters. A band that moves is investigated (rosters, slot borrows, ratings) and never
      loosened; record the result here.

  **Done**: backend 1,549 passed and 3 skipped on the real rosters, realism and background tests included; only tests tied to the generated roster or the old rules needed updates (T033, `leagueRules.test.ts`).

- [x] T037 [P] Document `yarn db:real-rosters` and the download step in `CLAUDE.md` and
      `README.md` (database commands), and that `yarn db:reference-data` exports stadiums and teams
      only.
- [x] T038 [P] Record RED-56's publish (its T024) in `specs/056-launch-marketing/tasks.md`:
  - merge `ca000d7`, published 18:55:49 UTC by the `main` run;
  - `/partners`, `/supporters` and `/privacy` answer 200 with the header and the footer;
  - `/play` and `/jogar` answer 404, the sitemap lists the three pages, and robots disallows
    `/play`;
  - worktree and branch removed.
- [x] T039 With the owner's ok, `supabase migration up --local`, then the quickstart step 3
      queries. Ask the owner to check `/play/roster` and simulate a week on their stack (step 4).

  **Done (part)**: applied on 2026-10-12; 2,536 players, none generated, 1,738 active; cap 301,100,000 and limits 55/17. The owner checks `/play/roster` on their stack after restarting the backend.

- [ ] T040 With the owner's ok, `yarn db:demo-league` (quickstart step 5); then the owner runs
      `yarn db:reset` to bring the real rosters back.

  **Not run**: the owner was not asked before the merge. `realRostersMigration.test.ts` checks every active name against the athlete lists the demo league avoids; the local run waits for the next HQ print.

- [x] T041 Gates: install, `yarn test` (all workspaces), `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`, and
      `git diff origin/main -- supabase/migrations` showing only the real-rosters migration.

  **Done (2026-10-12)**: install, typecheck, lint, `lint:arch`, Prettier, build and tests exit 0: backend 1,549 passed and 3 skipped, shared 937, website 1,084. `db:check-migrations` against `origin/main`: OK, 2 new migrations; `yarn db:generate` leaves no change.

- [x] T042 Self-review `git diff origin/main -M`: a scope map (file → FR or D) under this task, no
      tool folders, and comments only for non-obvious whys.

  **Done**: 63 files, no tool folder, no temporary file, every source file under 150 lines (`positionMapping.ts` split into `positionTables.ts`). Scope map:
  - FR-001–FR-012, FR-014: `packages/backend/src/db/realRosters/*` and its tests, the `db:real-rosters` scripts, `hyparquet`, `20261012221505_real_rosters.sql`.
  - FR-016: `20261012221242_league_rules_2026.sql` and `meta/`, `leagueRules.test.ts`.
  - FR-003 (D8): `backgroundGameSimulationFacade.ts`, `workerActivePlayers.integration.test.ts`.
  - D7: `db/referenceData/*`.
  - FR-015, SC-004, SC-006: `realRostersMigration.test.ts`; the real counts in `applyDemoLeague.test.ts` and `referenceDataMigration.test.ts`.
  - FR-013: `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/DATABASE_MIGRATIONS.md`.
  - Records: `specs/060-real-rosters/`, and RED-56's publish in `specs/056-launch-marketing/tasks.md`.

- [x] T043 Push and open the PR "RED-60: Elencos reais da temporada 2026: jogadores com nomes, times
      e OVR reais". The body covers:
  - what changed;
  - the owner's answers;
  - the report's numbers;
  - the scope map;
  - the validation;
  - the athlete-name risk accepted on 2026-10-11.

  Watch CI until green.

  **Done (2026-10-13)**: three pushes stopped on 30 s test timeouts while the machine ran at a load of about 20 (each test passed alone, as fast as on `main`); after rebasing on `main` (#24) the push passed the full suite at a load of about 4. PR #25; its checks passed (lint, migrations, build, the three test suites).

- [x] T044 After the owner merges, watch the `main` run and the Supabase deployment, record it on
      the next branch, then `/finish-issue RED-60`.

  **Done (2026-10-13, recorded on RED-63's branch)**: merged as `495f8a4` (PR #25). The `main` run passed and published the site; the Supabase check on the merge commit passed. In the real project's SQL Editor the owner saw both migrations (`20261012221505`, `20261012221242`), 2,536 players with none generated, and the cap 301,100,000 with limits 55/17. `/finish-issue RED-60` removed the worktree and the local branch; the issue stays in Done in Linear (no API key to delete it).

---

## Dependencies

- T001–T005 first. T003 and T005 come before any reading.
- US1: T006 → T007, T008 → T009, T010 → T011 (needs T009), T012, T013 → T014.
- US2 needs T009 (positions): T015 → T016, T017 → T018, T019 → T020 (needs T016 and T018).
- T021 → T022 and T023 → T024 are independent of the import.
- US3: T025 → T026 (needs T005).
- US4: T027 → T028 needs US1 to US3; T029 is independent; then T030 → T031 → T032, T033.
- US5: T034 → T035, any time; its integration check runs on the migration (after T030).
- T036 to T044 last, in order.

## Parallel Opportunities

- T003, T004 and T005.
- The test-writing tasks T006, T008, T010, T012 and T013.
- T015, T017 and T019.
- T021/T022 with T023/T024.
- T029 and T037 and T038 at any time.

## Implementation Strategy

1. Reading and US1 rules on fixtures, then US2 ratings and the two fixes: the MVP that a migration
   can be written from.
2. US3 contracts and the US4 command; write the migration and stop at the checkpoint (T031) for
   the owner.
3. Migration tests, demo league, realism run, the owner's checks, gates, PR.
