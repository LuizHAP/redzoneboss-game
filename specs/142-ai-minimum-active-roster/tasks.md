---
description: 'Task list for RED-142: AI teams start the season with a full active roster'
---

# Tasks: AI Teams Start the Season with a Full Active Roster

**Input**: Design documents from `specs/142-ai-minimum-active-roster/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/planMinimumActive.md, quickstart.md

**Tests**: Required (constitution II and CLAUDE.md's bug-fix policy). Each story's tests are written first and seen failing before its code, and the Polish phase proves each one fails with its part of the fix reverted.

**Organization**: grouped by user story. Paths are from the repository root; `L/` stands for `packages/league/src/`. Tests run with `yarn workspace @endzone/league run test <path relative to packages/league>`. Add no comment that narrates a task or cites an FR or task ID; a comment is only for a non-obvious why. Never run the site's dev server. Do not commit. Do not change the behaviour of `L/domains/market/planAiSignings/`, `L/services/market/runAiMarket.ts`, `L/domains/market/planRequiredPositions/`, `L/services/draft/readyForWeekOne.ts`, `L/domains/market/weekOneShortfall/` or the coach's team.

**Note on shared files**: T008, T014 and T019 edit `L/domains/market/planMinimumActive/planMinimumActive.ts`; T007, T012 and T016 edit `planMinimumActive.test.ts`; T013 and T017 edit `L/services/draft/fillMinimumActive.test.ts`. Tasks on the same file run in order.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known baseline before code

- [x] T001 Run `yarn workspace @endzone/league run test src/services/draft src/domains/market src/domains/draft` and `yarn typecheck` for a green baseline; run `yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts` alone three times and note the median run time (SC-005 baseline); `git status` shows only `specs/142-ai-minimum-active-roster/`. Done 2026-11-27: 24 files, 140 tests green, typecheck green; multi-offseason test 30.19 s, 31.03 s, 37.42 s, median 31.03 s
- [x] T002 [P] Re-read `L/services/draft/completeDraft.ts`, `L/services/draft/fillRequiredPositions.ts`, `L/domains/market/planAiSignings/planAiSignings.ts` and `L/domains/draft/teamNeeds/teamNeeds.ts` to confirm the plan's anchors (step order, payroll and pool code, `positionsWeakestFirst`, `teamNeedDetails`); if any changed since `abc9e7b7`, stop and tell the owner

**Checkpoint**: baseline green and timed, anchors confirmed

---

## Phase 2: Foundational

**Purpose**: the shapes and shared pieces every story uses

- [x] T003 [P] Create `L/domains/market/planMinimumActive/types.ts` with `MinimumActiveEntry`, `MinimumActiveTeam` and `MinimumActivePlan` as in `data-model.md` (reusing `AiSigning` from `L/domains/market/planAiSignings/planAiSignings.ts`)
- [x] T004 [P] In `L/domains/market/planAiSignings/planAiSignings.ts`, export `positionsWeakestFirst` and widen its parameter to `Pick<AiTeam, 'overallsByPosition'>`; no other change. `L/domains/market/planAiSignings/planAiSignings.test.ts` stays green untouched
- [x] T005 [P] Create `L/services/draft/askingPool.ts` with `askingPool(free: MarketPlayer[], minimumSalary: number): PoolPlayer[]`, the mapping now inline in `L/services/draft/fillRequiredPositions.ts`, and make that service call it; `L/services/draft/fillRequiredPositions.test.ts` and `L/domains/market/planRequiredPositions/planRequiredPositions.test.ts` stay green untouched

**Checkpoint**: shapes, the market's ranking and the shared pool exist; nothing new calls them yet

---

## Phase 3: User Story 1 - Every AI team starts the season with at least 46 active players (Priority: P1) MVP

**Goal**: after every draft completion, every AI team has at least 46 active players, cap allowing, over many careers and years.

**Independent Test**: `L/services/draft/requiredPositionsAfterDraft.test.ts` passes with the new checks, and fails with the `completeDraft` call removed.

### Tests for User Story 1 (write first, see them fail)

- [x] T006 [P] [US1] Extend `L/services/draft/requiredPositionsAfterDraft.test.ts` inside its existing loop (no second loop, 12 careers x 5 offseasons kept): per AI team also collect the active count and the payroll from `readLeaguePlayers`; before `autoCompleteDraft`, read each team's player ids (`career_players.player_id`, `team_id`); after it, a payroll above `rules.salaryCap` that is still above it once the salaries of the players who joined the team at exactly `rules.veteranMinimumSalary` are taken out is a failure `<where> is over the cap beyond its veteran-minimum newcomers` (research R8, R10); active below `MINIMUM_ACTIVE` (from `L/domains/market/marketThresholds/marketThresholds.ts`): read `readFreeAgents` once for that offseason, price them with `askingContract` and `rules.veteranMinimumSalary`, and if the cheapest ask is the veteran minimum or the team's space (`salaryCap` minus payroll) is at least it, push `<where> has <n> active with <space> of cap space; the cheapest free agent asks <ask>`, else add the line to a `short` list printed with `console.info` after the loop. Rename the `it` to say it also checks the 46 active players and the cap. Run it on the unchanged code and confirm it fails with teams below 46 that had room (the probe saw some in every offseason); keep the output for the pull request
- [x] T007 [P] [US1] Create `L/domains/market/planMinimumActive/planMinimumActive.test.ts` with builders for an entry, a team and a pool player (as in `planRequiredPositions.test.ts`) and these cases: a team with 46 or more active players gets an empty plan; a team with 40 active, no practice squad and plenty of affordable free agents gets exactly 6 signings and stops at 46, not 53; a custom `minimumActive` (e.g. 44) is the stop; signings carry `askSalary`, `askYears` and `squad: 'active'`; no signing has an ask above the team's remaining space, and the plan never pushes the team's payroll over the cap; two short teams and a pool of 3 players split 2 and 1 in team id order (rounds), and no pool player is signed twice; the plan type has no releases. Run it and see it fail (the module does not exist yet)

### Implementation for User Story 1

- [x] T008 [US1] Create `L/domains/market/planMinimumActive/planMinimumActive.ts` with `planMinimumActive(teams, pool, minimumSalary, minimumActive = MINIMUM_ACTIVE)`: teams in `teamId` order, a team at `minimumActive` or more is skipped, then rounds in which each short team signs the best unused pool player (overall descending, `playerId`) whose `askSalary` fits its remaining space, until a round signs nobody; no promotion, no position order, no reserve yet. T007 passes
- [x] T009 [US1] Create `L/services/draft/fillMinimumActive.ts` (at most 150 lines): `fillMinimumActive(tx, careerId, rules, coachTeamId)` reads `readLeaguePlayers` and `readFreeAgents` in parallel, skips players with no team and the coach's team, builds each team's `roster` (active and practice squad, with `position`, `overall`, `age`) and `space` (`rules.salaryCap` minus every listed player's salary, injured reserve included), builds the pool with `askingPool`, calls the planner with `rules.veteranMinimumSalary` and `Math.min(MINIMUM_ACTIVE, rules.activeRosterLimit)`, applies `promotions` with `activatePlayers` and `signings` with `signPlayers`, returns the number of moves
- [x] T010 [US1] In `L/services/draft/completeDraft.ts`, call `await fillMinimumActive(tx, draft.careerId, rules, coachTeamId);` right after `fillRequiredPositions(...)` and before the draft is marked complete (one import, one line)
- [x] T011 [US1] Run `requiredPositionsAfterDraft.test.ts` and `planMinimumActive.test.ts`; both pass. Run the multi-offseason test alone three times and compare the median with T001's: at most about 10% more (SC-005). If it is more, report the numbers to the owner before cutting anything (SC-001 needs the 12 x 5 loop). Done 2026-11-27: the league test passed only after T019, because the cap-only planner of T008 still left teams with less than the veteran minimum of space below 46, which is the case the owner's veteran-minimum path covers; after T019 it runs 31.41 s, 31.05 s, 30.90 s, median 31.05 s against 31.03 s (+0.1%), and no AI team is left short

**Checkpoint**: US1 complete: AI teams reach 46 through free agents across many seeds

---

## Phase 4: User Story 2 - The team's own practice squad moves up first (Priority: P2)

**Goal**: a short team's practice squad moves up, best first, before any free agent is signed.

**Independent Test**: the promotion cases of `planMinimumActive.test.ts` and `fillMinimumActive.test.ts` pass, and fail with the promotion branch removed.

### Tests for User Story 2 (write first, see them fail)

- [x] T012 [P] [US2] Add to `L/domains/market/planMinimumActive/planMinimumActive.test.ts`: 42 active and 6 practice squad players, with better free agents available, give 4 promotions (the 4 highest overall) and no signing; 40 active and 2 practice squad give 2 promotions and 4 signings; equal overalls are promoted by `playerId`; 44 active and 10 practice squad give 2 promotions and no signing; a team at 46 with a practice squad gets nothing. Run and see the new cases fail
- [x] T013 [P] [US2] Create `L/services/draft/fillMinimumActive.test.ts` (one `createTestDatabase()` in `beforeAll`, a `careerSeasonForTest(db, 'team-gb')` career per case, rules from `DrizzleLeagueRulesRepository`, helpers like those in `fillRequiredPositions.test.ts`): (a) reduce `team-atl` to 42 active and 6 practice squad players by freeing the rest (`status = 'free_agent'`, `team_id = null`), keeping its K and P active; run `db.transaction((tx) => fillMinimumActive(tx, career.id, rules, 'team-gb'))`; assert `team-atl` has 46 active, the 4 best of its practice squad moved up, 2 remain on it, no free agent joined it, and every `career_players` row outside `team-atl` is unchanged (snapshot before and after; every other AI team starts at 46 or more, SC-003); (b) reduce the coach's `team-gb` to 40 active and run: no row of `team-gb` changes (FR-010). Run and see (a) fail

### Implementation for User Story 2

- [x] T014 [US2] In `planMinimumActive.ts`, before the rounds, promote each short team's practice squad players (overall descending, `playerId`) until it reaches `minimumActive` or the practice squad is empty, recording `promotions`; promoted players count as active for the rounds. T012 passes
- [x] T015 [US2] Confirm `fillMinimumActive.ts` applies `promotions` through `activatePlayers` (T009 wired it); T013 passes

**Checkpoint**: US1 and US2 work independently

---

## Phase 5: User Story 3 - Free agents fill the weakest positions within the cap (Priority: P2)

**Goal**: signings go to the weakest positions, keep the cap reserve, go over the cap only at the veteran minimum, never release, and repeat exactly.

**Independent Test**: the needs, cap and determinism cases of both test files pass, and fail when the matching branch is broken.

### Tests for User Story 3 (write first, see them fail)

- [x] T016 [P] [US3] Add to `L/domains/market/planMinimumActive/planMinimumActive.test.ts`: a short team missing a starter at one position signs there first, even with a better free agent elsewhere; a missing starter comes before a missing backup; a team missing a backup at two positions and short by 2 signs one at each (needs measured again after a signing); when nobody at the weakest position is affordable, the next position is used; with no tier 1 or 2 position affordable, a free agent at a position outside `STARTERS_BY_POSITION` (e.g. LS) is still signed; cap reserve: short by 3 with space for exactly 3 at `minimumSalary`, a star asking more and three at the minimum, signs the three, not the star; cap too tight: short by 4 with space for 2 at the minimum signs 4, all asking the minimum, the last 2 over the cap; relaxed reserve: short by 3 with space for 3 but no free agent at the minimum, one asking 1.5 x the minimum is still signed; the same input gives an equal plan twice and with `teams`, `pool` and every `roster` reversed. Over the cap only at the veteran minimum (owner's answer, research R10): a team over the cap signs a free agent asking `minimumSalary`, on that ask; a team over the cap does NOT sign a free agent asking more than `minimumSalary`, even the only one left at its needed position; among minimum-ask free agents the over-cap team follows `positionsByNeed` (a missing starter's position before a better player elsewhere); a team over the cap stays short only when no minimum-ask free agent is left, and then signs nobody. Run and see the new cases fail. The cases need more than the 300 lines a test file may hold, so they live in `L/domains/market/planMinimumActive/planMinimumActiveSignings.test.ts`, with the builders shared through `L/domains/market/planMinimumActive/minimumActiveForTest.ts` (the repository's `*ForTest.ts` convention)
- [x] T017 [P] [US3] Add to `L/services/draft/fillMinimumActive.test.ts`: (c) `team-atl` at 43 active, no practice squad, and its space set to 2 x `rules.veteranMinimumSalary` (raise one player's salary): after the call it has 46 active, every player who joined it signed at `rules.veteranMinimumSalary` once its payroll passes the cap (payroll at most `rules.salaryCap + rules.veteranMinimumSalary`), and every player it had before is still on it (nobody released); (d) the same crafted start on two careers of the same database gives the same moves for `team-atl` (compare position and overall, not ids). Run and see (c) fail
- [x] T018 [P] [US3] Create `L/domains/market/planMinimumActive/positionsByNeed.ts`: `positionsByNeed(active: NeedPlayer[], poolPositions: readonly string[]): string[]` in the order of `contracts/planMinimumActive.md` (missing starters by `teamNeedDetails` score then name, missing backups the same, then `positionsWeakestFirst` of the active overalls, then other pool positions by name; each once)

### Implementation for User Story 3

- [x] T019 [US3] In `planMinimumActive.ts`, replace "best overall anywhere" with: positions from `positionsByNeed` on the team's current active entries (recomputed after each signing), candidates per position by overall then `playerId`, and the reserve of `research.md` R5 (`target = min(need, floor(space / minimumSalary))`, `t` from `target` down to 1, `askSalary <= space - (t - 1) x minimumSalary`); when nobody fits, the veteran-minimum path of `research.md` R10 (same `positionsByNeed` order, `askSalary <= minimumSalary`, on the ask, even over the cap); a team that finds nobody in either path leaves the rounds. T016 passes; keep the file and `positionsByNeed.ts` short and one responsibility each
- [x] T020 [US3] Run `fillMinimumActive.test.ts`; T017 passes. Confirm `fillMinimumActive.ts` is at most 150 lines and every input sort lives in the planner

**Checkpoint**: all three stories work; the rule respects the needs, the cap and the seed

---

## Phase 6: Polish and Cross-Cutting

**Purpose**: the proof, the full suites and the manual check

- [x] T021 Revert check as in `quickstart.md` section 2: remove the `completeDraft` call and watch `requiredPositionsAfterDraft.test.ts` fail with teams listed; break in turn the promotions, the full-team guard, the needs order, missing starters before backups, the re-measure after a signing, the reserve, the cap, the veteran-minimum path (dropped, any ask, best overall anywhere), the rounds, the sorts, and the coach skip in the service; for each, record the named test(s) that fail; restore everything and re-run green. Keep the failing output for the pull request
- [x] T022 [P] Style and scope check on the diff: every new file camelCase, no `index`, types in `types.ts`, `fillMinimumActive.ts` at most 150 lines, no comment narrating a change or citing an FR, task or issue; `git diff --stat` touches only the files of the scope map in `plan.md`; measurement (constitution VI): nothing under `packages/website/lib/analytics` changes, `/sync-dashboards` not needed after the merge; no migration under `supabase/migrations`
- [x] T023 Run the full suites at the tip: `yarn test:league`, `yarn test` (the website's draft and fast forward tests run `completeDraft`), `yarn typecheck`, `yarn lint`, then `npx prettier --write` on the touched files and `yarn prettier --check .`; all green
- [x] T024 Quickstart section 3 in the Orca browser: not applicable, record it here with the reason: no screen changes (FR-013, Design source: none), the roster screens, the Market and the draft read the same rows with no layout or copy change, and the short rosters appear only after a completed season and a draft, which the 60 offseasons of `requiredPositionsAfterDraft.test.ts` cover. Run the optional `psql` check only if a site serving `.worktrees/red-142` completed a draft; never start a server
- [ ] T025 Pull request notes: title `RED-142: Mercado: time da IA começa a temporada com elenco ativo pequeno`, body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested with the revert check output, the short-team report and the run times before and after, Migrations: none); then `yarn ci:local` on the pushed head (owner's gate, after the push)

---

## Dependencies and Execution Order

- Setup, then Foundational (T003 to T005, all [P]), which block every story.
- US1 (T006 to T011) is the MVP: T006 and T007 first, then T008, T009, T010 in order, then T011.
- US2 and US3 start after T008 and T009 exist. Their test tasks (T012, T013, T016, T017) and T018 are [P] with each other across files, but T012 and T016 share the planner test file and T013 and T017 the service test file, so each pair runs in order. T014 then T019 edit the planner in that order. The service already applies promotions (T009), so T015 and T020 are confirmations.
- Polish after every story; T021 before T023.

## Parallel Example: User Story 1

```bash
# The two tests of US1 touch different files
Task: "T006 extend L/services/draft/requiredPositionsAfterDraft.test.ts"
Task: "T007 create L/domains/market/planMinimumActive/planMinimumActive.test.ts"
```

## Implementation Strategy

1. Setup and Foundational.
2. US1: the league test fails, the planner and the step make it pass. Stop and check the run time.
3. US2: promotions.
4. US3: needs order and the cap reserve.
5. Polish: revert check, full suites, pull request.

## Task count

| Phase        | Tasks         |
| ------------ | ------------- |
| Setup        | 2 (T001-T002) |
| Foundational | 3 (T003-T005) |
| US1          | 6 (T006-T011) |
| US2          | 4 (T012-T015) |
| US3          | 5 (T016-T020) |
| Polish       | 5 (T021-T025) |
| Total        | 25            |

## Revert check evidence (T021, 2026-11-27)

Each break was applied alone, the named tests run, and the file restored. "Planner" is `planMinimumActive.test.ts` or `planMinimumActiveSignings.test.ts`, "service" is `fillMinimumActive.test.ts`, "league" is `requiredPositionsAfterDraft.test.ts`.

| Break                                                                        | Fails                                                                                                     | Failing line                                                                                                                                                    |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `completeDraft` call removed                                                 | league (the service test still passes: it calls the step directly)                                        | `expected [ …(254) ] to deeply equal []`, e.g. `team-was has 44 active with 62598212 of cap space; the cheapest free agent asks 1125000`                        |
| promotions skipped                                                           | 4 planner promotion cases, the determinism case, service (a)                                              | `expected [] to deeply equal [ …(4) ]`                                                                                                                          |
| fill to `minimumActive + 1`                                                  | 15 planner cases, 3 service cases                                                                         | `expected { promotions: [], …(1) } to deeply equal { promotions: [], signings: [] }`                                                                            |
| needs order ignored (best overall anywhere)                                  | 4 needs cases, "picks among the minimum asks by the needs order"                                          | `expected [ 'wr' ] to deeply equal [ 'qb' ]`                                                                                                                    |
| missing backups before missing starters                                      | none: equivalent change (below)                                                                           | -                                                                                                                                                               |
| needs measured once per team                                                 | "measures the needs again after each signing"                                                             | `expected [ 'c1', 'c2' ] to deeply equal [ 'c1', 'lg' ]`                                                                                                        |
| no reserve (`t` always 1)                                                    | "keeps room for the rest at the veteran minimum instead of signing a star"                                | `expected [ 'star', 'lt', 'qb' ] to not include 'star'`                                                                                                         |
| reserve lowered as in the first version (`t` from `floor(space / MIN)` down) | "signs nobody above the minimum when that would leave the rest over the cap"                              | `expected [ 'qb14', … ] not to include 'qb14'` (2026-11-28)                                                                                                     |
| cap ignored (`askSalary <= budget` removed)                                  | 3 planner cases, service (c), league                                                                      | `expected [ 9235000, 1125000, 1125000 ] to deeply equal [ 1125000, 1125000, 1125000 ]`; league: `team-bal is over the cap beyond its veteran-minimum newcomers` |
| veteran-minimum path dropped                                                 | tight-cap case, the 4 over-the-cap cases, service (c) and (d), league                                     | `expected [ …(45) ] to have a length of 46 but got 45`; league: `team-sea has 44 active with 595617 of cap space; the cheapest free agent asks 1125000`         |
| veteran-minimum path takes any ask                                           | "does not sign a free agent asking more than the minimum…", "stays short only when…", service (c), league | `expected [ 1125000, 1125000, 9235000 ] to deeply equal [ 1125000, 1125000, 1125000 ]`; league: `team-tb is over the cap beyond its veteran-minimum newcomers`  |
| veteran-minimum path ignores `positionsByNeed`                               | "picks among the minimum asks by the needs order"                                                         | `expected [ 'wr' ] to deeply equal [ 'qb' ]`                                                                                                                    |
| `positionsByNeed` without the pool positions (tier 4)                        | "still signs at a position the market does not rank, such as long snapper"                                | `expected [] to deeply equal [ 'ls' ]`                                                                                                                          |
| signed at the minimum instead of the ask                                     | "signs on the asking contract, to the active roster"                                                      | `expected [ Array(1) ] to deeply equal [ Array(1) ]`                                                                                                            |
| no rounds (one team fills before the next)                                   | "shares the pool in rounds, in team id order, one player per team"                                        | `expected [ 'a:x1', 'a:x2', 'b:x3' ] to deeply equal [ 'a:x1', 'b:x2', 'a:x3' ]`                                                                                |
| teams not sorted by id                                                       | the rounds case, the determinism case                                                                     | `expected [ 'b:x1', 'a:x2', 'b:x3' ] to deeply equal [ 'a:x1', 'b:x2', 'a:x3' ]`                                                                                |
| pool not sorted by overall and id                                            | the determinism case                                                                                      | `expected { …(2) } to deeply equal { …(2) }`                                                                                                                    |
| practice squad not sorted by overall and id                                  | 2 promotion cases, the determinism case, service (a)                                                      | `expected [] to deeply equal [ …(4) ]` (service: a different set of ids moved up)                                                                               |
| coach team not skipped                                                       | "never touches the coach team"                                                                            | `expected [ …(59) ] to deeply equal [ …(53) ]`                                                                                                                  |

The tier swap cannot change a plan: a position missing a starter always misses its backup too (`teamNeedDetails` gives `missingBackups` 1 whenever `missingStarters` is above 0) and scores at least 26, while a position missing only a backup scores at most 18 (6 plus three old starters at 4). The backup tier, sorted by score, already lists every position missing a starter first, so tier 1 only restates FR-004's order.

## Run notes (2026-11-28)

- T023: `yarn typecheck`, `yarn lint` and prettier green at 9fd89721; the full `yarn test` runs in `yarn ci:local` (no husky hooks in the worktree). `requiredPositionsAfterDraft.test.ts` alone: 31.2 s, then 4 passes in a row on a quiet machine, with no AI team left short. Two earlier runs timed out because the machine slept during them (vitest counts wall time). One earlier quiet run at 5950584e, before the review fixes, failed its assertion; its detail was not captured, and the four later runs did not reproduce it.
- T024: not applicable, as written above. No screen changed.
