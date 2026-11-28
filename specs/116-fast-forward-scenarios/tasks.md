---
description: 'Task list for RED-116: fast-forward a test career to a scenario'
---

# Tasks: Fast-Forward a Test Career to a Scenario

**Input**: Design documents from `specs/116-fast-forward-scenarios/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/adminFastForwardScenarios.md,
quickstart.md

**Tests**: Required (constitution II). In every phase the tests are written first and seen failing
before the code they cover.

**Organization**: by user story. Paths are from the worktree root
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-116`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 playoff scenarios, US2 fired, US3 out of reach

---

## Phase 1: Setup

**Purpose**: a worktree ready to test, and the baseline SC-003 is checked against

- [x] T001 Check the worktree: `yarn install` done, `yarn build:shared` run, and `.env` plus `.env.development.local` copied from the main checkout into the worktree root (needed for the manual check only)
- [x] T002 Record the baseline before any change: run `yarn workspace @endzone/league run test src/services/backgroundGameSimulation/seededLiveGame.test.ts src/services/job/jobSecurity.simulation.test.ts src/services/news/seasonNews.simulation.test.ts src/services/fastForward` and keep the list of passing tests and the untouched `packages/league/src/services/backgroundGameSimulation/__snapshots__/seededLiveGame.week.json`

---

## Phase 2: Foundational (blocking)

**Purpose**: the seed variation, the rolled-back attempt, the scenario types, the need rules and one
scenario step. Every story builds on them.

### Tests first

- [x] T003 [P] Test in `packages/league/src/services/backgroundGameSimulation/snapSeed/snapSeed.test.ts`: `seedOf(id, snap)` and `seedOf(id, snap, 0)` equal `seedFromGameId(`${id}#${snap}`)`, pinned to today's number for one id; variations 1 and 2 give two other, different seeds (FR-006)
- [x] T004 [P] Test in `packages/league/src/services/backgroundGameSimulation/liveGameStore/situation.test.ts`: a worker with `seedVariation: 3` comes back with it through `toSituation` → `parseSituation` → `applySituation`; a worker without one writes no `seedVariation` key (FR-005, FR-006)
- [x] T005 [P] Test in `packages/league/src/services/backgroundGameSimulation/steer/steeredFinish.test.ts` (new), on a new career's week-1 team game after `executeLiveOpeningKickoff`: (a) `finishLiveGame(id, { seedVariation: 1, keep: () => false })` answers `kept: false` and leaves the game `in_progress` with only the kickoff's plays, no `team_game_stats`, and the same team records, player stats and week's other games' statuses as before the attempt (FR-005, SC-006); (b) the same variation tried twice ends with the same score, and once kept the game's `live_games.situation.seedVariation` holds it; (c) variation 0 rolled back ends with the score a plain `finishLiveGame` then gives (FR-006); (d) among variations 1 to 10 at least one ends with another score than variation 0
- [x] T006 [P] Test in `packages/league/src/services/fastForward/fastForwardWeek/fastForwardWeek.test.ts`: with a `playTeamGame` hook answering `pending`, the step answers `closed: { kind: 'pending', week: 1 }`, the season stays at week 1 and the team's game `in_progress`; a closed week's step carries `dismissal: null`; the existing cases pass unchanged (FR-010, FR-012)
- [x] T007 [P] Test in `packages/league/src/services/fastForward/fastForwardMark/fastForwardMark.test.ts`: `touchMark` with a progress patch writes `steering`, `steeredGames` and `attempts` and refreshes `touchedAt`; without one it writes only `touchedAt` (FR-010)
- [x] T008 [P] Test in `packages/league/src/services/fastForward/scenario/scenarioNeed/scenarioNeed.test.ts` (new): every rule of research D7: fired → `loss`; playoff rounds before R → `win`; round R → `loss` for "eliminated in R", `win` for champion; regular week → `win` for the Divisional, Conference, Super Bowl and champion scenarios; Wild Card scenarios: conference's last regular week → `wildCardSeed`, previous game lost → `win`, win points at or above the conference's best other → `loss`, below → `win` (FR-007)
- [x] T009 [P] Test in `packages/league/src/services/fastForward/scenario/steerTeamGame/steerTeamGame.test.ts` (new), on one kicked-off game with limits `{ perCall: 2, perGame: 3 }`: with a need never met, the first call answers pending with `tried: 2` and the second fails at 3 attempts, and the game's plays are still the kickoff's; with a need met first by variation 1, the game is kept with variation 1, `steered: true`, `attempts: 2`; with a need met by variation 0, `steered: false` (FR-005, FR-010)

### Implementation

- [x] T010 [P] `seedOf(gameId, snap, variation = 0)` in `packages/league/src/services/backgroundGameSimulation/snapSeed/snapSeed.ts` (research D1)
- [x] T011 [P] `seedVariation?: number` on `BackgroundGameWorker` in `packages/league/src/services/backgroundGameSimulation/types.ts`, written above 0 only in `toSituation` and restored by `applySituation` in `packages/league/src/services/backgroundGameSimulation/liveGameStore/situation.ts`, optional in `packages/league/src/services/backgroundGameSimulation/liveGameStore/situationSchema.ts`
- [x] T012 [P] `SteerOptions` in `packages/league/src/services/backgroundGameSimulation/steer/types.ts` and `RejectedAttemptError` in `packages/league/src/services/backgroundGameSimulation/steer/rejectedAttemptError.ts`
- [x] T013 In `packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`: `seedForChange` seeds with `worker.seedVariation`; `finishLiveGame(gameId, steer?)` sets the variation after `applySituation` in `finishInOneChange`, calls `steer.keep(tx, finalScore)` after the flush and the reveal, throws `RejectedAttemptError` to roll back, and answers `kept` (research D2; depends on T010–T012)
- [x] T014 [P] Scenario types in `packages/league/src/services/fastForward/types.ts` (`FastForwardScenario`, the `scenario` target, the mark's `steering` / `steeredGames` / `attempts`, `closed.kind 'pending'`, `TeamWeek.steered`, `FastForwardStep.dismissal`), and in `packages/league/src/services/fastForward/targetReached/targetReached.ts` a scenario target is never a calendar reach nor a calendar refusal, with its case in `packages/league/src/services/fastForward/targetReached/targetReached.test.ts`
- [x] T015 `playTeamGame` hook, pending step and `dismissal` from `advanceSeasonWeek` in `packages/league/src/services/fastForward/fastForwardWeek/fastForwardWeek.ts` (depends on T014)
- [x] T016 [P] `touchMark(db, careerId, adminUserId, now, progress?)` in `packages/league/src/services/fastForward/fastForwardMark/fastForwardMark.ts`
- [x] T017 [P] `MAX_ATTEMPTS_PER_GAME = 40`, `ATTEMPTS_PER_CALL = 10`, `ATTEMPT_TIME_BUDGET_MS = 60_000` in `packages/league/src/services/fastForward/scenario/scenarioAttempts.ts`, and the event value of a scenario in `packages/league/src/services/fastForward/scenario/scenarioKey.ts`
- [x] T018 [P] `scenarioNeed` in `packages/league/src/services/fastForward/scenario/scenarioNeed/scenarioNeed.ts`
- [x] T019 [P] `readScenarioStanding` in `packages/league/src/services/fastForward/scenario/scenarioStanding/readScenarioStanding.ts` with `ScenarioStanding` in `packages/league/src/services/fastForward/scenario/scenarioStanding/types.ts` (data-model.md)
- [x] T020 [P] `needMet(tx, need, game, teamId)` in `packages/league/src/services/fastForward/scenario/needMet/needMet.ts` and `projectedSeed(tx, seasonId, teamId)` in `packages/league/src/services/fastForward/scenario/needMet/projectedSeed.ts`, with `StandingsCalculatorService` on the transaction as `startPlayoffs` does
- [x] T021 `steerTeamGame` in `packages/league/src/services/fastForward/scenario/steerTeamGame/steerTeamGame.ts`: attempts from variation `tried`, stops at the call's count or time budget, fails at the game's limit (depends on T013, T017, T020)
- [x] T022 `scenarioStep` in `packages/league/src/services/fastForward/scenario/scenarioStep/scenarioStep.ts` with `ScenarioStep` in `packages/league/src/services/fastForward/scenario/scenarioStep/types.ts`: reads the standing, computes the need, runs `fastForwardWeek` with `steerTeamGame` as its hook, marks a kept game `steered`, returns the progress and the outcome from `scenarioOutcome` (an empty `scenarioOutcome` in `packages/league/src/services/fastForward/scenario/scenarioOutcome/scenarioOutcome.ts` answering `continue`, filled by each story); and `scenarioRunForTest` in `packages/league/src/testing/scenarioRunForTest.ts`, the action's loop (progress kept between calls) that stops on `reached` or `failed` and prints each step's time and the attempts (depends on T015, T016, T018, T019, T021)

**Checkpoint**: T003–T009 pass; the Phase 1 baseline suites still pass with no snapshot change.

---

## Phase 3: User Story 1 - Take a test career to a playoff scenario (Priority: P1) MVP

**Goal**: the admin picks alive in or eliminated in a round, or champion, on a test career, and the run
stops where that scenario is seen, every team game played by the engine.

**Independent Test**: on a test career at week 1, "eliminated in the Wild Card": the run stops after
the Wild Card round with the team seeded 2 to 7, its Wild Card game lost and its season over.

### Tests for User Story 1

- [x] T023 [P] [US1] Test in `packages/league/src/services/fastForward/scenario/scenarioOutcome/scenarioOutcome.test.ts` (new): reached for "alive in R" (round R's week, seeded, no finish, game scheduled), "eliminated in R" (finish R) and champion (finish `champion`); failures with their reasons: unseeded once the playoffs started, the 1 seed for a Wild Card scenario, eliminated in another round, a dismissal during a playoff scenario (FR-008, FR-009)
- [x] T024 [P] [US1] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/wildCardRun.test.ts` (new): `team-kc` from week 1 to "alive in the Wild Card" (playoffs, Wild Card week, seed 2 to 7, team game scheduled), then "eliminated in the Wild Card" (finish `wild_card`, Wild Card game lost); never two regular-season losses in a row; for every steered game the box score's points (`loadGameBoxScore`) and the scoring plays add up to the final score (SC-002); wins + losses + ties equal the regular games played and only played games have plays (SC-006) (FR-007, FR-013)
- [x] T025 [P] [US1] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/championRun.test.ts` (new): from week 1, "alive in the Divisional", then the Conference, then the Super Bowl, then champion, each stop checked, the champion recorded is the team and the season `completed`; SC-002 and SC-006 checks as T024 (FR-013)
- [x] T026 [P] [US1] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/eliminatedDivisionalRun.test.ts` (new): from week 1 to "eliminated in the Divisional": every earlier playoff game won (or the bye), finish `divisional`, the run stopped right after the round closed
- [x] T027 [P] [US1] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/eliminatedConferenceRun.test.ts` (new): as T026 for the Conference round, finish `conference`
- [x] T028 [P] [US1] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/eliminatedSuperBowlRun.test.ts` (new): as T026 for the Super Bowl, finish `super_bowl`, the other team champion, season `completed`
- [x] T029 [P] [US1] Action test in `packages/website/admin/server/actions/careers/fastForwardScenario.test.ts` (new): a scenario start on an admin career keeps the scenario in the mark; on a player's career it is refused `not_allowed` with and without the right `confirmOwner`, and nothing is marked (FR-002); a career put at the Wild Card (`recordsForTest` + `startPlayoffs`, the team on a 2-to-7 seed) run to "eliminated in the Wild Card" ends `done` with `steeredGames`, the mark cleared, and one event with `target: 'scenario'`, `scenario: 'eliminated_wild_card'`, `steered_games`, `attempts`, `outcome: 'reached'`; with the attempt limits mocked to 1 per call and the first variation missing, a step answers pending, the mark holds `steering` and a fresh `touchedAt`, and the next call keeps the game; a calendar run's event carries `scenario`, `steered_games`, `attempts` as null (FR-012); cancelling while `steering` is set leaves the team game `completed` (research D13)
- [x] T030 [P] [US1] Test in `packages/website/admin/lib/scenarioLabels.test.ts` (new): round labels, scenario labels, stop lines and the reached message (n = 0, 1, 2) as in the contract
- [x] T031 [P] [US1] Screen test in `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.test.tsx`: an admin career shows "Calendário" and the "Cenário" group with its help line; "Eliminado em" + "Divisional" shows "Vai parar logo depois da rodada Divisional." and starts with `{ kind: 'scenario', scenario: { kind: 'eliminated', round: 'divisional' } }`; a steered week carries "resultado escolhido" and the footnote shows; a pending step adds no row; the done step shows "Chegou ao alvo" and "Cenário alcançado: eliminado na rodada Divisional. 2 jogos do time tiveram o resultado escolhido."; a player's career shows only the calendar choices and the board's line (FR-002, FR-011)

### Implementation for User Story 1

- [x] T032 [US1] Playoff cases of `scenarioReached` and `scenarioFailure` in `packages/league/src/services/fastForward/scenario/scenarioOutcome/scenarioOutcome.ts` (research D9)
- [x] T033 [P] [US1] Scenario variant in `packages/website/admin/server/actions/careers/fastForwardTargetSchema.ts`
- [x] T034 [US1] The gate in `packages/website/admin/server/actions/careers/refuseScenarioStart.ts` (new; refuses `not_allowed` when `ownerIsAdmin` is false) and its call in `packages/website/admin/server/actions/careers/startFastForward.ts` before the owner confirmation (FR-002, research D10)
- [x] T035 [P] [US1] `target: 'scenario'`, `scenario`, `steered_games`, `attempts` in `packages/website/lib/analytics/eventProperties.ts`, filled from the mark in `packages/website/admin/server/actions/careers/sendRunEnded.ts` (null on a calendar run)
- [x] T036 [US1] `runScenarioStep` in `packages/website/admin/server/actions/careers/runScenarioStep.ts` (new): runs `scenarioStep` with the mark, writes the progress with `touchMark`, ends a reached run (clear, event); `packages/website/admin/server/actions/careers/fastForwardStep.ts` sends scenario marks there and re-checks `ownerIsAdmin`; the answer carries `steeredGames` when done (depends on T022, T035)
- [x] T037 [US1] `packages/website/admin/server/actions/careers/cancelFastForward.ts` plays out a team game left in progress (`finishTeamGame`) when the mark has `steering`
- [x] T038 [P] [US1] Labels in `packages/website/admin/lib/scenarioLabels.ts` (new) and the scenario case of `targetLabel` in `packages/website/admin/lib/careerLabels.ts`
- [x] T039 [P] [US1] `ScenarioPicker` in `packages/website/admin/screens/careerFastForwardScreen/components/scenarioPicker/scenarioPicker.tsx` with `packages/website/admin/screens/careerFastForwardScreen/components/scenarioPicker/types.ts` (new; board `CareerScenario`), shown by `packages/website/admin/screens/careerFastForwardScreen/components/targetPicker/targetPicker.tsx` under a "Calendário" label when `scenariosAllowed`, else the board `CareerScenarioPlayer` line (`packages/website/admin/screens/careerFastForwardScreen/components/targetPicker/types.ts`)
- [x] T040 [US1] `RunEnd` (reached) in `packages/website/admin/screens/careerFastForwardScreen/components/runEnd/runEnd.tsx` with `packages/website/admin/screens/careerFastForwardScreen/components/runEnd/types.ts` (new; board `CareerScenarioReached`); in `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.tsx` the stop line, the "resultado escolhido" tag and the footnote; `DoneStep.steeredGames` in `packages/website/admin/screens/careerFastForwardScreen/types.ts`; `packages/website/admin/screens/careerFastForwardScreen/useFastForwardRun.ts` does not list pending steps and keeps `steeredGames` (depends on T038, T039)

**Checkpoint**: T023–T031 pass. Mid-build preview for the owner: screenshots of the built screen next to
the four boards, and the plan decisions to confirm (40 attempts, the Wild Card loss rule).

---

## Phase 4: User Story 2 - Take a test career to a dismissal (Priority: P1)

**Goal**: "fired" loses every team game until a dismissal is written and stops at that week.

**Independent Test**: on a test career at week 1, "fired": the run stops at the dismissal's week, and
the owner has an open dismissal with its offers.

### Tests for User Story 2

- [x] T041 [P] [US2] Fired cases in `packages/league/src/services/fastForward/scenario/scenarioOutcome/scenarioOutcome.test.ts`: reached when the step wrote a dismissal, whatever its reason; failure "a temporada regular terminou sem demissão" when the season left the regular stage without one (FR-008, FR-009)
- [x] T042 [P] [US2] Run test in `packages/league/src/services/fastForward/scenario/scenarioStep/firedRun.test.ts` (new): `team-kc` from week 1, every team game lost (no tie), the run stops at the week the dismissal was written (week 7 or later) and no later week is closed; `loadDismissal` answers the open dismissal with at least `OFFERS.MIN` offers; SC-002 and SC-006 checks as T024 (FR-013). The owner's redirect to the fired screen stays covered by `packages/website/game/server/session/verifyPlayer.test.ts` (RED-14)
- [x] T043 [P] [US2] Action test in `packages/website/admin/server/actions/careers/fastForwardScenario.test.ts`: a "fired" step on a test career at week 1 closes the week with the team's game lost; with `scenarioStep` mocked to a reached fired step, the run ends `done` and the event says `scenario: 'fired'`, `outcome: 'reached'`
- [x] T044 [P] [US2] Screen test in `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.test.tsx`: "Demitido" shows "Vai parar na semana da demissão." and the done step "Cenário alcançado: técnico demitido."

### Implementation for User Story 2

- [x] T045 [US2] Fired cases of `scenarioReached` and `scenarioFailure` in `packages/league/src/services/fastForward/scenario/scenarioOutcome/scenarioOutcome.ts` (research D5, D8)

**Checkpoint**: T041–T044 pass, with US1's tests still green.

---

## Phase 5: User Story 3 - A scenario out of reach is said so (Priority: P2)

**Goal**: refusals before the run, and runs that stop with the week and the reason, leaving the career
at its last closed week with no game in progress and the mark lifted.

**Independent Test**: on a career whose team is already out of the playoffs, "Campeão" is refused
with where the career stands, and no week is played.

### Tests for User Story 3

- [x] T046 [P] [US3] Test in `packages/league/src/services/fastForward/scenario/scenarioRefusal/scenarioRefusal.test.ts` (new): each case of research D9 with its message (open dismissal, season completed, "fired" outside the regular season, eliminated, unseeded, round already played, 1 seed for a Wild Card scenario, "alive in R" already reached), and null for a reachable scenario (regular week 1; playoffs with the team alive before R) (FR-009, SC-005)
- [x] T047 [P] [US3] Action test in `packages/website/admin/server/actions/careers/fastForwardScenario.test.ts`: every refusal of T046 through `startFastForward` answers `invalid_input` with the message, the mark stays null, the season's week and every game's status are unchanged (SC-005); the open dismissal set with `dismissCareerForTest`
- [x] T048 [P] [US3] Action test in `packages/website/admin/server/actions/careers/fastForwardScenario.test.ts`: with the game limit mocked to 2 and the need never met, the run answers `not_allowed` with "O avanço parou na semana 1: o jogo do time não terminou como o cenário pedia depois de 2 tentativas. …", the team game is `completed` (none in progress), the mark is null, the season still at week 1, and the event says `outcome: 'failed'` with the scenario and `attempts: 2`; with `scenarioStep` mocked to an unseeded failure, the message names it
- [x] T049 [P] [US3] Screen test in `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.test.tsx`: a refused scenario start shows the message under the buttons and no week; a failed scenario run shows the chip "Parado" and the failure message (board `CareerScenarioUnreachable`)

### Implementation for User Story 3

- [x] T050 [US3] `scenarioRefusal` in `packages/league/src/services/fastForward/scenario/scenarioRefusal/scenarioRefusal.ts` (new)
- [x] T051 [US3] `packages/website/admin/server/actions/careers/refuseScenarioStart.ts` reads `readScenarioStanding` and refuses `invalid_input` with `scenarioRefusal`'s message (depends on T034, T050)
- [x] T052 [US3] Failure path in `packages/website/admin/server/actions/careers/runScenarioStep.ts`: `finishTeamGame`, `clearMark`, event `failed`, `AdminRefusal('not_allowed', …)` with the week and the reason (contract)
- [x] T053 [US3] Failed state of `RunEnd` in `packages/website/admin/screens/careerFastForwardScreen/components/runEnd/runEnd.tsx` and its use in `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.tsx` for a scenario run (calendar failures stay as RED-96 shows them, FR-012)

**Checkpoint**: all stories pass their tests.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T054 Revert check (constitution II), one by one, each test seen failing with its change reverted and passing with it back: the variation in `snapSeed.ts` (T003, T005d), the situation field (T004), the rollback in the facade (T005a), the hook (T006), the mark progress (T007), the need rules (T008), the attempt limits (T009), each outcome case (T023, T041), each refusal (T046, T047), the gate (T029), the failure path (T048), the event properties (T029, T043), the screen pieces (T031, T044, T049); record the result per test in the PR's "How it was tested"
- [x] T055 SC-003: rerun the Phase 1 baseline command; same passing list and no change under `packages/league/src/services/backgroundGameSimulation/__snapshots__/`
- [x] T056 SC-004: read the step times and attempts printed by the six run tests; the slowest call on PGlite times the production ratio of research D4 (about 11) stays under 100 s; write the measured figures into `specs/116-fast-forward-scenarios/research.md` (D4, D12)
- [x] T057 [P] Measurement (constitution VI): `admin_career_fast_forwarded`'s new properties are typed in `packages/website/lib/analytics/eventProperties.ts`, sent only through `captureServerEvent` (`sendRunEnded.ts`), tested in T029, T043 and T048; the event stays `offDashboard` in `packages/website/lib/analytics/eventCatalog.ts`, so no chart changes and no `/sync-dashboards`; `catalogCoverage.test.ts` passes
- [x] T058 [P] Style check (constitution III): services under 150 lines, components under 200, `useFastForwardRun.ts` under 100, no `index` file, types in `types.ts`, comments only for a non-obvious why; every hunk maps to a task
- [ ] T059 Full suites at the tip: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [ ] T060 Run `specs/116-fast-forward-scenarios/quickstart.md`: the automated block, then the manual steps in the Orca browser, with a screenshot of each screen next to its board, and every deviation from the boards listed as intended (with the contract line) or a gap to fix

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1): none.
- Foundational (Phase 2): after Setup; blocks every story.
- US1 (Phase 3): after Foundational.
- US2 (Phase 4): after Foundational. T043 and T044 extend files US1 creates (`fastForwardScenario.test.ts`, the screen), so they follow T029 and T031; the league part (T041, T042, T045) only needs Foundational.
- US3 (Phase 5): after Foundational; T051 needs T034, T052 needs T036, T053 needs T040.
- Polish (Phase 6): after the stories.

### Within Each Story

- Tests first, seen failing; then the code until they pass.
- League before website; actions before the screen.
- `scenarioOutcome.ts` is edited by T032 and T045 in turn (same file, no [P]).

### Parallel Opportunities

- T003–T009 together; T010, T011, T012, T014, T016–T020 together.
- US1's tests T023–T031 together; T033, T035, T038, T039 together.
- The six run tests are separate files, so Vitest runs them in parallel.

## Parallel Example: User Story 1

```bash
Task: "Run test wildCardRun.test.ts"          # T024
Task: "Run test championRun.test.ts"          # T025
Task: "Run test eliminatedDivisionalRun.test.ts"  # T026
Task: "Screen test careerFastForwardScreen.test.tsx"  # T031
```

## Implementation Strategy

### MVP First (User Story 1)

1. Phases 1 and 2.
2. Phase 3; stop and show the owner the built screen next to the boards.
3. Phases 4 and 5, then Polish.

## Task count

| Phase        | Tasks |
| ------------ | ----- |
| Setup        | 2     |
| Foundational | 20    |
| US1          | 18    |
| US2          | 5     |
| US3          | 8     |
| Polish       | 7     |
| Total        | 60    |

## Evidence (2026-11-28)

- Revert check (T054): each change reverted on its own, its tests run, the file restored. All 47
  reverts were caught.

| Id  | Change reverted                                                    | Result | First failing line                                                                                                                                                                                                |
| --- | ------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R01 | seed variation ignored (T010)                                      | FAILS  | expected 337079863 not to be 337079863 // Object.is equality                                                                                                                                                      |
| R02 | situation drops seedVariation (T011)                               | FAILS  | expected undefined to be 3 // Object.is equality                                                                                                                                                                  |
| R03 | rejected attempt not rolled back (T013)                            | FAILS  | expected true to be false // Object.is equality                                                                                                                                                                   |
| R04 | pending hook answer ignored (T015)                                 | FAILS  | Error: Cannot advance past week 1: 16 game(s) of that week are not completed.                                                                                                                                     |
| R05 | step drops the dismissal (T015)                                    | FAILS  | expected { kind: 'failed', …(1) } to deeply equal { kind: 'reached' }                                                                                                                                             |
| R06 | touchMark ignores progress (T016)                                  | FAILS  | expected { target: { kind: 'superBowl' }, …(5) } to deeply equal { …(9) }                                                                                                                                         |
| R07 | fired needs a win (T018)                                           | FAILS  | expected 'win' to be 'loss' // Object.is equality                                                                                                                                                                 |
| R08 | Wild Card rule: no win after a loss (T018)                         | FAILS  | expected 'loss' to be 'win' // Object.is equality                                                                                                                                                                 |
| R09 | no attempts-per-call limit (T021)                                  | FAILS  | expected { kind: 'exhausted', tried: 3, …(1) } to deeply equal { kind: 'pending', tried: 2, …(1) }                                                                                                                |
| R10 | targetReached judges a scenario by the calendar (T014)             | FAILS  | expected undefined to be false // Object.is equality                                                                                                                                                              |
| R11 | alive reached ignores the game status (T032)                       | FAILS  | expected true to be false // Object.is equality                                                                                                                                                                   |
| R12 | eliminated never reached (T032)                                    | FAILS  | expected false to be true // Object.is equality                                                                                                                                                                   |
| R13 | champion never reached (T032)                                      | FAILS  | expected false to be true // Object.is equality                                                                                                                                                                   |
| R14 | unseeded is no failure (T032)                                      | FAILS  | expected null to be 'o time não se classificou para os pla…' // Object.is equality                                                                                                                                |
| R15 | 1 seed is no failure (T032)                                        | FAILS  | expected null to be 'o time terminou com a 1ª posição, que…' // Object.is equality                                                                                                                                |
| R16 | eliminated elsewhere is no failure (T032)                          | FAILS  | expected null to be 'o time foi eliminado na rodada Wild C…' // Object.is equality                                                                                                                                |
| R17 | dismissal is no failure (T032)                                     | FAILS  | expected null to be 'o técnico foi demitido na semana 9' // Object.is equality                                                                                                                                    |
| R18 | fired never reached (T045)                                         | FAILS  | expected false to be true // Object.is equality                                                                                                                                                                   |
| R19 | fired never fails (T045)                                           | FAILS  | expected null to be 'a temporada regular terminou sem demi…' // Object.is equality                                                                                                                                |
| R20 | needMet loss means a win (T020)                                    | FAILS  | expected { kind: 'failed', …(1) } to deeply equal { kind: 'reached' }                                                                                                                                             |
| R21 | standing never sees the team game (T019)                           | FAILS  | Error: The scenario run went past its season                                                                                                                                                                      |
| R22 | refusal: open dismissal (T050)                                     | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R23 | refusal: fired past the regular season (T050)                      | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R24 | refusal: eliminated (T050)                                         | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R25 | refusal: unseeded (T050)                                           | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R26 | refusal: season completed (T050)                                   | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R27 | refusal: 1 seed (T050)                                             | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R28 | refusal: round already played (T050)                               | FAILS  | expected null to deeply equal { kind: 'unreachable', …(1) }                                                                                                                                                       |
| R29 | refusal: alive already reached (T050)                              | FAILS  | expected null to deeply equal { kind: 'reached', …(1) }                                                                                                                                                           |
| R30 | start does not read the refusal (T051)                             | FAILS  | expected { ok: true, data: { …(5) } } to deeply equal { ok: false, …(2) }                                                                                                                                         |
| R31 | no admin-only gate at start (T034)                                 | FAILS  | expected { ok: false, …(2) } to deeply equal { ok: false, …(2) }                                                                                                                                                  |
| R32 | no admin re-check in the step (T036)                               | FAILS  | expected { ok: true, data: { …(5) } } to deeply equal { ok: false, …(2) }                                                                                                                                         |
| R33 | failure ends like a reached run (T052)                             | FAILS  | expected { ok: true, data: { …(6) } } to deeply equal { ok: false, …(2) }                                                                                                                                         |
| R34 | cancel leaves the game in progress (T037)                          | FAILS  | expected 'in_progress' to be 'completed' // Object.is equality                                                                                                                                                    |
| R35 | event without the scenario (T035)                                  | FAILS  | expected [ { …(13) } ] to deeply equal [ ObjectContaining{…} ]                                                                                                                                                    |
| R36 | event without steered games and attempts (T035)                    | FAILS  | expected [ { …(13) } ] to deeply equal [ ObjectContaining{…} ]                                                                                                                                                    |
| R37 | event attempts missing (T035)                                      | FAILS  | expected [ { …(13) } ] to deeply equal [ ObjectContaining{…} ]                                                                                                                                                    |
| R38 | calendar event without the null fields (T035)                      | FAILS  | expected [ { …(12) } ] to deeply equal [ { …(13) } ]                                                                                                                                                              |
| R39 | schema has no scenario target (T033)                               | FAILS  | expected { ok: false, …(2) } to match object { ok: true, data: { week: 1 } }                                                                                                                                      |
| R40 | pending steps listed (T040)                                        | FAILS  | expected [ <li …(1)>…(2)</li>, …(2) ] to have a length of 2 but got 3                                                                                                                                             |
| R41 | no scenario group on an admin career (T039)                        | FAILS  | TestingLibraryElementError: Unable to find an element with the text: Calendário. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your tex          |
| R42 | scenario group on a player's career (T039)                         | FAILS  | expected document not to contain element, found <p                                                                                                                                                                |
| R43 | no stop line (T040)                                                | FAILS  | TestingLibraryElementError: Unable to find an element with the text: Vai parar logo depois da rodada Divisional.. This could be because the text is broken up by multiple elements. In this case, you ca          |
| R44 | no steered tag (T040)                                              | FAILS  | TestingLibraryElementError: Unable to find an element with the text: resultado escolhido. This could be because the text is broken up by multiple elements. In this case, you can provide a function for          |
| R45 | fired label (T038)                                                 | FAILS  | expected 'demitido' to be 'técnico demitido' // Object.is equality                                                                                                                                                |
| R46 | steered count sentence (T038)                                      | FAILS  | expected 'Cenário alcançado: eliminado na rodad…' to be 'Cenário alcançado: eliminado na rodad…' // Object.is equality                                                                                            |
| R47 | no failed RunEnd (T053)                                            | FAILS  | TestingLibraryElementError: Unable to find an element with the text: Parado. This could be because the text is broken up by multiple elements. In this case, you can provide a function for your text ma          |
| R48 | new start leaves a lapsed run's game in progress (review 1)        | FAILS  | expected { ok: false, …(2) } to match object { ok: true, data: { week: 1 } }                                                                                                                                      |
| R49 | run tests without perGame 400 (review 2)                           | n/a    | not revertable to a deterministic failure: the exhaustion depends on random game ids; the run tests now pass `{ perGame: 400 }` and the helper's step bound is 600 (400/10 calls per steered game, up to 4 games) |
| R50 | `ScenarioKey` hand-copied union in `eventProperties.ts` (review 4) | n/a    | type-only import from `scenarioKey.ts`; `yarn typecheck` fails when the event's `scenario` and `scenarioKey()` disagree                                                                                           |

- SC-003 (T055): the Phase 1 command passes as before (9 files, 33 tests), now inside a 24-file,
  82-test run; `__snapshots__/seededLiveGame.week.json` unchanged (sha1 `1193d66e…` before and after).
- SC-004 (T056): figures in research.md D4. Slowest call 7.9 s on PGlite under parallel load, about
  87 s at the production ratio.
- T059: `yarn typecheck`, `yarn lint` and prettier on the changed files pass; the full `yarn test`
  is left to `yarn ci:local`.
- T060: the automated block ran green; the manual steps were not run: needs the owner (shared local
  stack).

- Review 3: `fastForwardScenario.test.ts` no longer asserts `>= 0` on the steered games (now `[0, 1]`
  must contain it, and the event's `steered_games` equals it). The "fired" reached case (plumbing with
  a stubbed step) tests the action's wiring only; the real stop at the dismissal is covered by
  `firedRun.test.ts`.
