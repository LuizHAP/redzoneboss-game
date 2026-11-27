---
description: 'Task list for RED-119: AI teams always have a kicker and a punter after the offseason'
---

# Tasks: AI Teams Always Have a Kicker and a Punter After the Offseason

**Input**: Design documents from `specs/119-ai-kicker-after-offseason/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/planRequiredPositions.md, quickstart.md

**Tests**: Required (constitution II and CLAUDE.md's bug-fix policy). Each story's tests are written first and seen failing before its code, and the Polish phase proves every one of them fails with the fix reverted.

**Organization**: grouped by user story. Paths are from the repository root; `L/` stands for `packages/league/src/`. Tests run with `yarn workspace @endzone/league run test <path relative to packages/league>`. Add no comment that narrates a task or cites an FR or task ID (the owner's rule); a comment is only for a non-obvious why. Never run the site's dev server. Do not commit. Do not touch `L/services/instantGame/determineStarters.ts`, `L/services/draft/readyForWeekOne.ts`, `L/domains/market/weekOneShortfall/`, `L/domains/market/planAiSignings/` or the coach's team.

**Note on shared files**: T009, T016 and T020 all edit `L/domains/market/planRequiredPositions/planRequiredPositions.ts`, so they run in order, not in parallel.

## Format: `- [X] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline before code

- [x] T001 Run `yarn workspace @endzone/league run test src/services/draft src/services/market src/domains/market src/domains/draft src/services/fastForward` and `yarn typecheck` for a green baseline; `git status` shows only `specs/119-ai-kicker-after-offseason/`
- [x] T002 [P] Re-read `L/services/draft/completeDraft.ts`, `L/services/draft/trimTeams.ts` and `L/services/market/runAiMarket.ts` to confirm the plan's order (market, trim, then the new step) and the payroll and pool code the service mirrors; if any of it changed since 2026-11-27, stop and tell the owner

**Checkpoint**: baseline green, plan's anchors confirmed

---

## Phase 2: Foundational

**Purpose**: the small pieces every story's planner and service use

- [x] T003 [P] Add `export const AI_REQUIRED_POSITIONS = ['K', 'P'] as const;` to `L/domains/market/marketThresholds/marketThresholds.ts`
- [x] T004 [P] Export the value function of `L/domains/draft/rosterTrim/planTrim.ts` as `trimValue` (rename `value`, export it; no other change); `L/domains/draft/rosterTrim/planTrim.test.ts` stays green untouched
- [x] T005 [P] Create `L/domains/market/planRequiredPositions/types.ts` with `RosterEntry`, `RequiredPositionTeam` and `RequiredPositionPlan` as in `data-model.md` (reusing `AiSigning`, `PoolPlayer` and `RosterLimits` from their files)
- [x] T006 [P] Create `L/repositories/market/activatePlayers.ts`: `activatePlayers(tx, careerId, playerIds)` sets `status = 'active'` on those `career_players` rows of the career and nothing else; returns at once for an empty list

**Checkpoint**: constants, shapes and the one new repository function exist; nothing calls them yet

---

## Phase 3: User Story 1 - Every AI team starts the season with a real kicker and punter (Priority: P1)

**Goal**: after the draft completes, no AI team lacks an active K or P, over many careers and years.

**Independent Test**: `L/services/draft/requiredPositionsAfterDraft.test.ts` passes, and fails with the `completeDraft` call removed.

### Tests for User Story 1 (write first, see them fail)

- [x] T007 [P] [US1] Write `L/services/draft/requiredPositionsAfterDraft.test.ts`: one `createTestDatabase()`; 12 careers (`careerSeasonForTest(db, 'team-gb')`), each through 5 consecutive offseasons (`status = 'completed'` on the current season, `runOffseason(db, career.id, seasonId, { coachRenewals: 'automatic' })`, then `db.transaction((tx) => autoCompleteDraft(tx, career.id, next.seasonId))`, the next season becomes the current one). After every draft, read `readLeaguePlayers`, and for every team but the coach's assert an active K and an active P, at most `rules.activeRosterLimit` active and `rules.practiceSquadLimit` practice squad players. Collect every failure as `career <n> year <n>: <team> has no active <K|P>` and assert the list is empty. Timeout 300_000. Run it on the unchanged code and confirm it fails with that list (probe: about 10% of offseasons fail); keep the output for the pull request Measured: 20 careers x 5 offseasons took 49 s, so it was cut to 12 careers x 5 offseasons (about 30 s alone and 70 s while the whole league suite runs in parallel). Without the fix 11 of 20 careers failed in the first run and 3 of 12 in the final one (`career 4 year 5: team-tb has no active P` and others), so all 12 passing by luck without the fix is roughly 0.01% to 3% (from the per-career rates 11/20 and 3/12), not negligible but small.
- [x] T008 [P] [US1] Write `L/domains/market/planRequiredPositions/planRequiredPositions.test.ts` with these cases (helper builders for a team, a roster entry and a pool player, as in `planAiSignings.test.ts`): a team without an active K gets the best affordable free agent K (highest overall, id tie-break); a team without a P gets a P; a team without both gets both and the same free agent is never used for two teams; a team with a K and a P produces an empty plan; a K on injured reserve is not in `roster` and does not count; a position with a custom `positions` argument (`['K']`) ignores P. Run it and see it fail (the module does not exist yet)

### Implementation for User Story 1

- [x] T009 [US1] Create `L/domains/market/planRequiredPositions/planRequiredPositions.ts` with the free agent path only: teams in `teamId` order, positions in the given order, a missing position is filled by the best free agent (overall descending, `playerId`) whose `askSalary` fits the team's remaining `space`, the pool shrinks as signings are planned, the plan's `signings` have `squad: 'active'`; no promotion and no release yet. T008's free agent cases pass
- [x] T010 [US1] Create `L/services/draft/fillRequiredPositions.ts` (at most 150 lines): `fillRequiredPositions(tx, careerId, rules, coachTeamId)` reads `readLeaguePlayers` and `readFreeAgents`, skips the coach's team, builds each team's `roster` (active and practice squad only, with `ceiling` from `playerCeiling`) and `space` (`rules.salaryCap` minus the payroll of every player of the team, as `runAiMarket` does), maps the pool with `askingContract` as `runAiMarket` does, calls the planner with `{ active: rules.activeRosterLimit, practiceSquad: rules.practiceSquadLimit }`, then applies `releases` with `freePlayers`, `promotions` with `activatePlayers` and `signings` with `signPlayers`; returns the number of moves
- [x] T011 [US1] In `L/services/draft/completeDraft.ts`, call `await fillRequiredPositions(tx, draft.careerId, rules, coachTeamId);` right after `trimTeams(...)` and before the draft is marked complete (one import and one line)
- [x] T012 [US1] Run `requiredPositionsAfterDraft.test.ts` and `planRequiredPositions.test.ts`; both pass. Note the run time of the first in the pull request notes (about 30 s at 12 careers) Run time: 50 s at 20 careers, about 30 s at 12.
- [x] T013 [P] [US1] In `L/services/fastForward/fastForwardWeek/fastForwardAfterStart.test.ts`, in the test "completes the draft the coach left open, then plays week 1", assert after the fast forward that every team but `TEAM` has an active K and an active P (read through `readLeaguePlayers`). If it also passes without the fix for that career, say so in the pull request: the multi-offseason test is the one that proves the fix It also passes without the fix for that career; the multi-offseason test is the one that proves the fix.

**Checkpoint**: US1 complete: the fix works for the free agent path across many seeds

---

## Phase 4: User Story 2 - A kicker on the practice squad moves up first (Priority: P2)

**Goal**: a K or P on the practice squad moves up before any free agent is signed.

**Independent Test**: the promotion cases of `planRequiredPositions.test.ts` and `fillRequiredPositions.test.ts` pass, and fail with the promotion branch removed.

### Tests for User Story 2 (write first, see them fail)

- [x] T014 [P] [US2] Add to `L/domains/market/planRequiredPositions/planRequiredPositions.test.ts`: a team with no active K and a K on the practice squad gets a promotion and no signing even when a better free agent K exists; with two practice squad Ks the higher overall is promoted (tie by `playerId`); a team with a P on the practice squad but no K in the squad signs a K and promotes the P. Run and see the cases fail
- [x] T015 [P] [US2] Create `L/services/draft/fillRequiredPositions.test.ts` (one `createTestDatabase()` in `beforeAll`, a `careerSeasonForTest(db, 'team-gb')` career per case, the rules from `DrizzleLeagueRulesRepository`): move `team-atl`'s active K to `practice_squad` in the database; call `db.transaction((tx) => fillRequiredPositions(tx, career.id, rules, 'team-gb'))`; assert the K is `active` again, no free agent became a `team-atl` player, `team-atl` has one fewer practice squad player, and every other row of `career_players` for the career is unchanged (compare a snapshot taken before). Run and see it fail

### Implementation for User Story 2

- [x] T016 [US2] In `planRequiredPositions.ts`, add the promotion branch before the free agent branch: the best practice squad player at the missing position (overall descending, `playerId`) is promoted; the plan's `promotions` carry team and player. T014 passes
- [x] T017 [US2] Confirm the service applies `promotions` through `activatePlayers` (T010 wired it); T015 passes

**Checkpoint**: US1 and US2 work independently

---

## Phase 5: User Story 3 - The fix respects roster limits, the cap and the seed (Priority: P2)

**Goal**: a full roster, a short cap or an empty market never breaks a league rule, and the result is repeatable.

**Independent Test**: the limit, cap and determinism cases of both test files pass, and fail when the matching rule is removed.

### Tests for User Story 3 (write first, see them fail)

- [x] T018 [P] [US3] Add to `L/domains/market/planRequiredPositions/planRequiredPositions.test.ts`: a team at `limits.active` with no K and a K on the practice squad releases its lowest-value non-starter (value `trimValue`, so a young high-ceiling player outlasts an older one of the same overall) and promotes; the release never picks a starter, the best active K or P, or the player being promoted; no eligible release leaves the team without a move and without a release; a full roster plus a free agent path releases before signing; a team whose `space` is below every ask and has no eligible release gets no move (the emergency kicker case); a release whose salary covers the cap gap is used, and one that does not is not; the plan applied to a team never ends above either limit or over the cap; nobody available (empty pool, no practice squad K) gives an empty plan; the same input gives the same plan twice and with `teams`, `pool` and every `roster` reversed; a team already over the cap gets no signing. Run and see the new cases fail
- [x] T019 [P] [US3] Add to `L/services/draft/fillRequiredPositions.test.ts`: (a) `team-atl` with a full active roster (fill it to `rules.activeRosterLimit` by promoting its practice squad players and moving extras from free agents) and no K: afterwards it has a K, at most `activeRosterLimit` active players, a payroll at or under `rules.salaryCap`, and exactly one player released; (b) the coach's team `team-gb` with no K or P: no row changed; (c) a second call with nothing missing returns 0 and changes no row; (d) the same crafted start run on two careers of the same database gives the same set of moves for the same team (compare players by position and overall, not by id). Run and see the new cases fail

### Implementation for User Story 3

- [x] T020 [US3] In `planRequiredPositions.ts`, add the release logic: eligible victim (not `isStarter`, not the best active player at a required position, not the player being promoted or signed), lowest `trimValue` first, ties by `playerId`; active only when the reason is a full active roster, any squad when the reason is cap space; the free agent branch tries without a release first and then with one (`space + victim.salary >= askSalary`); no victim or no candidate leaves the team without a move for that position and without a release; the plan's `releases` list the victims. T018 passes
- [x] T021 [US3] Confirm the service computes `trimValue` input (`ceiling`) per entry and applies `releases` first (T010 wired it); T019 passes. Keep the service at or under 150 lines

**Checkpoint**: all three stories work; the rule respects limits, cap and the seed

---

## Phase 6: Polish and Cross-Cutting

**Purpose**: the proof, the full suites and the browser check

- [x] T022 Revert check as in `quickstart.md` section 2: remove the `completeDraft` call and watch `requiredPositionsAfterDraft.test.ts` fail with teams listed; break each branch of the planner in turn (no promotion, no free agent, no release, ignore the cap, ignore the limit) and watch a named test fail for each; restore everything and re-run green. Record the failing output of each for the pull request Results: with the `completeDraft` call removed the multi-offseason test fails (`career 4 year 5: team-tb has no active P`, `career 4 year 5: team-atl has no active K`, `career 10 year 5: team-pit has no active K`, `career 12 year 5: team-sf has no active P`, `career 12 year 5: team-sea has no active P`). Planner branches broken in turn, each failing named tests: no promotion (5 failed, e.g. `promotes the practice squad kicker instead of signing a better free agent` and the service's `moves the practice squad kicker up before signing anyone`); no free agent (12 failed, e.g. `signs the best affordable free agent kicker for a team without one`); no release (5 failed, e.g. `releases before signing when the roster is full`); ignore the cap (4 failed, e.g. `signs nobody a team over the cap cannot afford`); ignore the limit (5 failed, e.g. `never releases a starter, the best kicker or punter, or anyone when no one is eligible`). The coach team skip removed fails `never touches the coach team`; the sorts removed fail `plans the same whatever the order of the input`. All restored and green.
- [x] T023 [P] Style check on the diff: every new file is camelCase with no `index`, `fillRequiredPositions.ts` is at most 150 lines, types are in `types.ts`, no comment narrates a change or cites an FR, task or issue, and `git diff --stat` touches only the files of the scope map in `plan.md`; measurement (constitution VI): the spec declares no event or chart, so nothing under `packages/website/lib/analytics` changes and `/sync-dashboards` is not needed after the merge
- [x] T024 Run the full suites at the tip: `yarn workspace @endzone/league run test`, `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; all green
- [x] T025 Run `quickstart.md` section 3 in the Orca browser against the running site and the local database, with the screenshots for the pull request; record pass or fail per step. If the site does not serve `.worktrees/red-119`, say so and do not start a server
  - Not run in the browser (2026-11-27): no site was serving `.worktrees/red-119` and the owner's dev server is not started by agents. The hole needs several consecutive offseasons to appear (never in a first offseason in the probes), so one manual season would not show it; the multi-offseason test is the evidence.
- [ ] T026 Pull request notes: title `RED-119: Mercado: time da IA fica sem kicker depois da offseason`, body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested with the revert check output and the test run times, Migrations: none); then `yarn ci:local` on the pushed head (owner's gate, after the push)

---

## Dependencies and Execution Order

- Setup, then Foundational (T003 to T006, all [P]), which block every story.
- US1 (T007 to T013) is the MVP. T007 and T008 first, then T009, T010, T011 in order, T012, T013.
- US2 and US3 start after T009 and T010 exist; their test tasks (T014, T015, T018, T019) are [P] with each other, but T016 and T020 edit the same planner file after T009, in that order. The service already applies promotions and releases (T010), so T017 and T021 are confirmations.
- Polish after every story.

## Task count

| Phase        | Tasks         |
| ------------ | ------------- |
| Setup        | 2 (T001-T002) |
| Foundational | 4 (T003-T006) |
| US1          | 7 (T007-T013) |
| US2          | 4 (T014-T017) |
| US3          | 4 (T018-T021) |
| Polish       | 5 (T022-T026) |
| Total        | 26            |
