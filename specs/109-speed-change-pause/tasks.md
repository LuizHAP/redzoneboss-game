# Tasks: Changing the Live Game's Speed Never Stops the Game

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/liveGameEngine.md](./contracts/liveGameEngine.md),
[contracts/snapNumber.md](./contracts/snapNumber.md), [quickstart.md](./quickstart.md)

**Tests**: required (constitution II, FR-009). Each story's tests come first and are seen failing
before its fix; each fix is then reverted once to show its tests fail and restored (quickstart §2).
Tests marked "guard" cover a path the plan does not change (research R7 to R10); they pass before
and after and are not part of a revert check.

**Organization**: one phase per user story. No screen change, no event, no migration.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2 or US3 from spec.md
- Paths are from the repository root

---

## Phase 1: Setup

**Purpose**: a green baseline in the worktree before any change

- [x] T001 Run the engine suites the change touches and record that they pass before any change: `yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngine game/lib/gamePlay/executePlayAsync.test.ts game/hooks/useCoinTossCeremony` (packages/website)
  - Baseline 2026-11-28: 11 files, 61 tests passed.

---

## Phase 2: Foundational

**Purpose**: the fake server with the real snap rule and the live-game harness every story's tests use

**⚠️ CRITICAL**: no story test can be written before this phase is done

- [x] T002 [P] Write the snap-checking fake server in `packages/website/game/__tests__/mocks/snapCheckingServer.ts` per [contracts/snapNumber.md](./contracts/snapNumber.md): installs implementations on `kickoff`, `playSnap` and `readLiveState` from `packages/website/game/__tests__/mocks/gameActions.ts`; keeps `current`; plays the current number, replays the previous one, refuses any other with `{ ok: false, error: 'stale_snap', currentSnap }`; records `requests` (action, snap, playType, tacticalDecision, fake time) and `refusals`; a script of answers by snap (routine play, highlight, score, kick, a play leaving the user's team on 4th down in field-goal range, a failure); `hold()` / `release()`; `moveOn(n)`; `readFails(times)`
  - Written as a folder, `packages/website/game/__tests__/mocks/snapCheckingServer/` (`snapCheckingServer.ts`, `scriptedPlays.ts`, `types.ts`): one file came to 310 lines, and the style guide wants types in `types.ts`. A field-goal or punt call is answered as that kick. `heldAnswers()` was added so a test can check that a play really is in flight.
- [x] T003 Write `packages/website/game/__tests__/mocks/snapCheckingServer.test.ts`: the current number plays and moves `current` on, the previous one gets the same answer again, an older and a newer one are refused with `current`, a held answer resolves only on `release()`, `moveOn(2)` makes the browser's next number stale, `readFails(1)` rejects once then answers with `nextSnap: current` (depends on T002)
  - `snapCheckingServer/snapCheckingServer.test.ts`, 8 tests pass.
- [x] T004 [P] Write the live-game harness in `packages/website/game/__tests__/mocks/liveGameHarness.ts`: renders `useGameEngine` plain or inside `StrictMode`, under `vi.useFakeTimers`; `initializeGame` with two teams and the user's team, the coin toss choice, `proceedToKickoff`, `proceedToGamePlay`; `advance(ms)` through `act` and `vi.advanceTimersByTimeAsync`; `shownPlays()` with the fake time each play appeared; `waitUntil(predicate, maxMs)`; the expected wait of a speed and highlights from `replayPause` in `packages/website/game/lib/gamePlay/replayLength.ts` and the delays 500 / 4000 ms
  - Steps of 25 ms, because React renders, and so updates `stateRef`, only when an `act()` ends. A play counts as shown when `lastPlayOutcome` changes; `pausedAt` records every pause.

**Checkpoint**: T003 passes; the harness starts a game against the fake server and shows its first play

---

## Phase 3: User Story 1 - Change the speed mid-game and keep watching (Priority: P1) 🎯 MVP

**Goal**: a speed change at any moment of a running game keeps it going, the next snap waits the
new speed's delay, and each snap is asked for once (FR-001, FR-002, FR-003)

**Independent Test**: `yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineSpeedChange.test.ts`
passes, plain and under `StrictMode`, with no refusal recorded by the fake server

### Tests for User Story 1 (write first, see them fail)

- [x] T005 [US1] In `packages/website/game/lib/gamePlay/useGameEngineSpeedChange.test.ts`, plain and under `StrictMode`: at fast, switch to detailed between two plays; the next play shows no sooner than 4000 ms plus the last play's replay after the switch and no later than that plus 200 ms; the game is never paused; no refusal (fails today: the wait is 500 ms plus the replay, Finding 1)
- [x] T006 [US1] In `packages/website/game/lib/gamePlay/useGameEngineSpeedChange.test.ts`: at detailed, switch to fast between two plays; the next play shows 500 ms plus the replay after the switch, within 200 ms (fails today: it waits 4000 ms)
- [x] T007 [US1] In `packages/website/game/lib/gamePlay/useGameEngineSpeedChange.test.ts`, `it.each` over both directions and both wrappers: switch while a play's answer is held by the fake server (`hold()`), while the snap asked for ahead is out, during a highlight's replay, during the coach's Replay (`holdForReplay`), right after a score and right after a kick; each time the game keeps playing for the next three plays, every snap number is asked once and in order (`requests`), the fake records no refusal, the answer asked ahead is shown without a second request, and the play after the switch's wait follows the new speed (the Replay case: not before the Replay ends)
- [x] T008 [US1] In `packages/website/game/lib/gamePlay/useGameEngineSpeedChange.test.ts`: five switches within 300 ms; the game keeps playing at the last speed chosen, the next play waits that speed's delay from the last switch, and each snap is asked for once

### Implementation for User Story 1

- [x] T009 [US1] In `packages/website/game/lib/gamePlay/useGameEngine.ts`, `setSimulationSpeed` writes the new speed into `stateRef.current` before it clears the timer and calls `scheduleNextPlay` (research R2, [contracts/liveGameEngine.md](./contracts/liveGameEngine.md)); T005 to T008 pass
  - T005 to T008: 30 of 30 pass, plain and under `StrictMode`.
- [x] T010 [US1] Revert check (quickstart §2): drop T009's `stateRef` write, run `useGameEngineSpeedChange.test.ts`, record in this file which of T005 to T008 fail and the assertion they fail on, restore T009 and run it green
  - Revert check (the `stateRef.current = { ...stateRef.current, speed }` line dropped): 26 of 30 fail, plain and under `StrictMode`:
  - T005: `expected 1700 to be greater than or equal to 5200` (the wait after fast to detailed was fast's).
  - T006: `expected 5200 to be less than or equal to 1900`.
  - T007, snap asked ahead / highlight replay / score / kick: `expected -3500 to be greater than or equal to 0` (from fast) and `expected 3500 to be less than or equal to 200` (from detailed); Replay: `expected -300 ...` / `expected 300 ...`.
  - T008: `expected 1700 to be greater than or equal to 5200`.
  - T007, answer held (4 runs): passes with and without the fix. The play in flight ends after the switch's render and schedules the next wait from the speed already rendered (research R3, R7), so this case guards against a second request (FR-003). It does not test the fix.
  - Restored: 30 of 30 pass.

**Checkpoint**: User Story 1 works on its own; the speed changes never pause the game in the engine

---

## Phase 4: User Story 2 - Continue always resumes a paused game (Priority: P1)

**Goal**: every pause, with or without a speed change during it, resumes with the coach's way to
continue, at the speed last chosen; PLAY during a 4th-down decision no longer fakes a resume; Try
again after a failed read never resends a refused snap (FR-004, FR-005, FR-007)

**Independent Test**: `yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineContinue.test.ts game/lib/gamePlay/executePlayAsync.test.ts`
passes, plain and under `StrictMode`

### Tests for User Story 2 (write first, see the non-guard ones fail)

- [x] T011 [US2] Guard, in `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`: the coach pauses, switches the speed, 10 s pass with no request and `isPaused` true (US2 scenario 7); PLAY (`resumeGame`) brings the next play after the new speed's delay plus the replay (US2 scenario 1, SC-003)
  - Guard: passes before and after the fix, plain and under `StrictMode`.
- [x] T012 [US2] Guard, in `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`: a play fails (the fake's scripted failure), the banner's message is set and the game paused; the coach switches the speed, then Try again (`resumeGame`) sends the same snap number once more and the game goes on at the new speed (US2 scenario 2, Finding 5)
  - Guard: passes before and after; snap 3 is asked twice (`[1, 2, 3, 3, 4]`), with no refusal.
- [x] T013 [US2] Guard, in `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`, plain and under `StrictMode`: a 4th down of the user's team waits; the coach switches the speed, then decides field goal; the call is sent once with its decision and the following play comes at the new speed (US2 scenario 3, Findings 6 and 10)
  - Guard: passes before and after, plain and under `StrictMode`; one request carries `field_goal`, at snap 4.
- [x] T014 [US2] In `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`, at detailed: a 4th down of the user's team waits; PLAY (`resumeGame`) leaves `isAwaitingDecision` true, the `tacticalPrompt` set and `isPaused` true, and no request is sent for 10 s; a decision afterwards plays the call (US2 scenario 4; fails today: the prompt is cleared, the game unpaused, and after the wait the same prompt comes back, Finding 11)
  - Before the fix: `expected { gameId: 'user-game', …(26) } to match object { isAwaitingDecision: true, …(1) }` (the prompt was cleared and the game unpaused).
- [x] T015 [US2] Guard, in `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`: the fake moves the game on (`moveOn(3)`) during a wait; the next snap is refused once, the game shows where the server has it, paused, with no banner; PLAY sends the server's number and the game goes on with no further refusal (US2 scenario 5, Finding 4's first half)
  - Guard: passes before and after; refusals `[4]`, then PLAY sends 7 and 8. The test checks the clock the server reports (760 s) to show the game is where the server has it.
- [x] T016 [P] [US2] In `packages/website/game/lib/gamePlay/executePlayAsync.test.ts`, in "when another window moved the game on": after a refused snap whose read fails, the next run with `resyncRef` set reads the game before any request; on success it applies the server's game unpaused, takes its `nextSnap`, clears `resyncRef` and drops a snap asked for ahead, sending no play request in that run; when the read fails again the banner stays and nothing is sent (fails today: the run resends the refused number)
  - Two cases. Before the fix both fail with `expected "spy" to be called 1 times, but got 2 times`: the run sends the refused number again, or asks for the snap after a prefetched one.
  - Superseded in the review round (T035): the re-read moved from the start of the run into `scheduleNextPlay`, so these two `executePlayAsync.test.ts` cases were removed; their behaviour is checked in `useGameEngineContinue.test.ts` (Try again after a failed read; Try again that cannot read either).
- [x] T017 [US2] In `packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts`: `moveOn(3)` and `readFails(1)`; the banner "This game moved on in another window. Reload the page to continue." shows; Try again sends no snap the fake refused before, the game goes on from the server's number without a second PLAY, and the fake records exactly one refusal (US2 scenario 6; fails today: Try again resends the refused number and the fake records a second refusal)
  - Before the fix: `expected [ 4, 4 ] to deeply equal [ 4 ]` (Try again resent the refused number).

### Implementation for User Story 2

- [x] T018 [US2] In `packages/website/game/lib/gamePlay/useGameEngine.ts`, `resumeGame` returns without a state change or a schedule while `stateRef.current.isAwaitingDecision` and `stateRef.current.tacticalPrompt` are set (research R5); T014 passes, T011 to T013 still pass
  - T014 passes; T011 to T013 still pass. The early return checks `stateRef.current`, as the task says.
- [x] T019 [US2] Create `packages/website/game/lib/gamePlay/catchUpLiveGame.ts` with `catchUpLiveGame(ctx, game, after)` per [contracts/liveGameEngine.md](./contracts/liveGameEngine.md): reads through `readLiveGame`, applies `reopenedGameState` (unpaused for `after: 'playing'`), takes `nextSnap`, clears `prefetchRef` and `resyncRef`; on a failed read sets the banner and `resyncRef` and sends nothing (research R6, R12)
- [x] T020 [US2] In `packages/website/game/lib/gamePlay/executePlayAsync.ts`, add `resyncRef?: MutableRefObject<boolean>` to `EnginePlayContext`; replace the stale branch with `catchUpLiveGame(..., 'paused')`; after the paused and waiting checks, when `resyncRef?.current` is true, call `catchUpLiveGame(..., 'playing')` and return its result's highlights (`[]` on success, nothing on failure) without a play request (depends on T019)
  - `executePlayAsync.ts` goes from 433 to 429 lines.
  - Revised in the review round (T035): the re-read at the start of the run is gone; the stale branch also writes the pause into `stateRef`.
- [x] T021 [US2] In `packages/website/game/lib/gamePlay/useGameEngine.ts`, create `resyncRef`, pass it to `runPlayAsync`, reset it to `false` in `initializeGame` and `resetGame` (depends on T020); T015 to T017 pass
  - T015 to T017 pass. `useGameEngine` suites, `executePlayAsync.test.ts` and `useCoinTossCeremony`: 13 files, 105 tests pass.
  - Revised in the review round (T038): the reset in `resetGame` was removed, since no test can tell it apart (a new game always passes through `initializeGame`, which resets the ref).
- [x] T022 [US2] Revert check (quickstart §2): drop T018's early return and run T014; drop T020's re-read and run T016 and T017; record each failing assertion in this file, restore both and run `useGameEngineContinue.test.ts` and `executePlayAsync.test.ts` green
  - Revert check:
  - (a) T018's early return dropped: T014 fails plain and under `StrictMode` with `expected { gameId: 'user-game', …(26) } to match object { isAwaitingDecision: true, …(1) }`.
  - (b) T020's re-read (`if (ctx.resyncRef?.current === true) …`) dropped: both T016 cases fail with `expected "spy" to be called 1 times, but got 2 times`; T017 fails plain and under `StrictMode` with `expected [ 4, 4 ] to deeply equal [ 4 ]`.
  - Restored: `useGameEngineContinue.test.ts` and `executePlayAsync.test.ts`, 49 of 49 pass.
  - (b) superseded by T035's revert rows R3a, R3b and R7.

**Checkpoint**: User Stories 1 and 2 work on their own; every continue resumes

---

## Phase 5: User Story 3 - A speed chosen before the kickoff only sets the starting pace (Priority: P2)

**Goal**: a speed change during the coin toss or the kickoff result asks for no play; the plays
start with `proceedToGamePlay`, at the speed chosen (FR-006, SC-005)

**Independent Test**: `yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineCeremonySpeed.test.ts`
passes, plain and under `StrictMode`

### Tests for User Story 3 (write first, see them fail)

- [x] T023 [US3] In `packages/website/game/lib/gamePlay/useGameEngineCeremonySpeed.test.ts`, plain and under `StrictMode`: after `initializeGame` and the coin toss choice, switch to detailed and let 4 s pass; no `playSnap` request; then the kickoff goes with snap 0; after `proceedToGamePlay` the first play is asked with the kickoff's `nextSnap` and shows no sooner than 4000 ms plus the opening kickoff's replay; the fake records no refusal (US3 scenarios 1 and 2; fails today: a play with snap 0 is asked for during the toss, Finding 7)
  - Before the fix: `expected [ +0, 1 ] to deeply equal []` (snap 0 was asked during the toss, and snap 1 ahead), plain and under `StrictMode`.
- [x] T024 [US3] In `packages/website/game/lib/gamePlay/useGameEngineCeremonySpeed.test.ts`: with the kickoff served (`ceremonyPhase` `kickoff_result`), switch the speed and let 6 s pass before `proceedToGamePlay`; no play request until then, and afterwards one request per snap in order (fails today: the loop asks for a play before the game starts)
  - Before the fix: `expected [ 1, 2 ] to deeply equal []`, plain and under `StrictMode`.

### Implementation for User Story 3

- [x] T025 [US3] In `packages/website/game/lib/gamePlay/useGameEngine.ts`, `scheduleNextPlay` returns without a timer unless `isPlaying` is true and `ceremonyPhase` is `'none'`; `proceedToGamePlay` writes `ceremonyPhase: 'none'`, `isPlaying: true`, `isPaused: false` into `stateRef.current` (only when a `gameState` exists, as its updater) before it calls `scheduleNextPlay` (research R4); T023 and T024 pass, and `useGameEngineReplayPause.test.ts` ("waits for the opening kickoff's replay before the first snap") still passes
  - The started flags are written into `stateRef.current` before the `setState` call, under the same `gameState` check as the updater, not inside the updater: React does not always run an updater before the next line, and `scheduleNextPlay` is called right after it. T023, T024 and `useGameEngineReplayPause.test.ts` pass (7 of 7). Suites under `game/lib/gamePlay`, `game/hooks`, `game/components/liveGameUi`, `game/lib/__tests__` and `game/__tests__/mocks`: 93 files, 674 tests pass.
  - With only that write dropped, the game never starts: the three `useGameEngineReplayPause.test.ts` tests fail (`expected NaN to be greater than or equal to 1200`) and T023 / T024 time out (`Still waiting after 15000 ms`).
- [x] T026 [US3] Revert check (quickstart §2): drop T025's `isPlaying` / `ceremonyPhase` check, run T023 and T024, record the failing assertions in this file, restore it and run green
  - Revert check (`!currentState.isPlaying || currentState.ceremonyPhase !== 'none'` dropped): T023 fails with `expected [ +0, 1 ] to deeply equal []` and T024 with `expected [ 1, 2 ] to deeply equal []`, plain and under `StrictMode` (4 of 4 fail). Restored: 7 of 7 pass, with `useGameEngineReplayPause.test.ts`.

**Checkpoint**: all three stories work on their own

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T027 Review the diff: every hunk maps to T002 to T025 or FR-002, FR-005, FR-006, FR-007; no comment narrates the change; `useGameEngine.ts` grows by about 15 lines at most and `executePlayAsync.ts` does not grow (plan, Complexity Tracking); no change under `components/`, `lib/analytics/` or `supabase/migrations/`
  - Every product hunk maps to T009 (speed into `stateRef`), T018 (`resumeGame` during a decision), T019 to T021 (`catchUpLiveGame`, `resyncRef`) or T025 (scheduler guard, started flags); every test hunk maps to T002 to T024. No change under `components/`, `lib/analytics/` or `supabase/migrations/`. `executePlayAsync.ts` shrinks from 433 to 429 lines. `useGameEngine.ts` grows by 18 lines, against "about 15": prettier spreads the started flags written into `stateRef` in `proceedToGamePlay` over 6 lines. Three new comments, each explaining a reason: the scheduler runs before the render (`proceedToGamePlay`), only a decision resumes a 4th down (`resumeGame`), and the read before any snap (`catchUpLiveGame`).
  - Review round: `useGameEngine.ts` now grows by 39 lines (998), recorded in plan.md Complexity Tracking; `executePlayAsync.ts` is at 406 lines.
- [x] T028 Full gates at the tip: `yarn test:website`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` (quickstart §1); record the result here
  - At the tip (f4eb8f43 plus this file): `yarn typecheck` passes, `yarn lint` passes, `yarn lint:arch` passes (no dependency violations, 3080 modules), and `npx prettier --check` passes on the changed files and this folder. ESLint passes on the changed files. `yarn test:website` was not run here, by the owner's instruction (battery, another heavy job running); the owner runs the full suites through `yarn ci:local`. Run instead: the feature's suites (`useGameEngineSpeedChange`, `useGameEngineContinue`, `useGameEngineCeremonySpeed`, `executePlayAsync`, `snapCheckingServer`), 5 files and 91 tests passing, and every suite under `game/lib/gamePlay`, `game/hooks`, `game/components/liveGameUi`, `game/lib/__tests__` and `game/__tests__/mocks`, 93 files and 674 tests passing.
- [ ] T029 Browser check by the `browser-qa` agent in the Orca browser against the running dev server (never started or restarted): quickstart §3, scenarios B1 to B15, after T028; record pass or fail per scenario with screenshots where something looks wrong, and what the field did on a mid-play switch (Finding 2) and how long a resume at detailed waited (Finding 3). If either looks like the owner's pause, stop and draft a spec amendment for the owner (FR-010) instead of changing code
- [ ] T030 Production build check (FR-008, SC-001), quickstart §4: only with the owner's go-ahead; otherwise record that the plain and `StrictMode` runs of the engine suites stand in for it
  - Not run: it needs a second server, so the owner decides. Until then the plain and `StrictMode` runs of the engine suites stand in for it (research R11).
- [x] T031 Record here, for each of the spec's twelve Findings, its verdict: fixed (Findings 1, 4, 7, 11, with the test and revert-check task) or shown not to stall the game (Findings 2, 3, 5, 6, 8, 9, 10, 12, with the guard test or browser scenario); Measurement: no event added, `live_speed_changed` and `live_paused` unchanged, no `/sync-dashboards` needed
  - Verdicts:
  - Finding 1 (first wait uses the old speed): fixed. T005 to T008; revert check T010.
  - Finding 2 (field redraws the current play at the new speed): no change (FR-010); browser scenario in T029, not yet run.
  - Finding 3 (a resume at detailed waits 4 s): no change (FR-010, the speed's own delay). Guard T011 shows the wait is the speed's delay plus the replay; browser timing in T029, not yet run.
  - Finding 4 (Try again after "Reload the page to continue" resends the refused snap): fixed. T016, T017; revert check T022 (b).
  - Finding 5 (a failed play pauses with a banner): does not stall the game. Guard T012 (Try again resends the same number and goes on at the new speed).
  - Finding 6 (a 4th-down decision pauses): does not stall the game. Guard T013 (the call goes out once after a speed change, plain and under `StrictMode`).
  - Finding 7 (a speed change in the ceremony starts the play loop): fixed. T023, T024; revert check T026.
  - Finding 8 (keyboard): no change; browser check in T029, not yet run (research R10: jsdom can't stand in for it).
  - Finding 9 (FAST SIM pauses to ask): no change; browser check in T029, not yet run.
  - Finding 10 (strict mode runs updaters twice): does not stall the game. Every new engine suite runs plain and under `StrictMode`, and both pass.
  - Finding 11 (PLAY during a 4th-down decision resumes, then pauses again): fixed. T014; revert check T022 (a).
  - Finding 12 (the snap asked for ahead): does not stall the game. T007's "snap asked ahead" and "answer held" cases show each number asked once, in order, with no refusal.
  - Measurement: no event added. `live_speed_changed` and `live_paused` are unchanged (`resumeGame`'s early return sends nothing), so no `/sync-dashboards` is needed.

---

## Phase 7: Review fixes (judge's review at 1ed69ae6)

- [x] T032 Move `EnginePlayContext` and `PrefetchedSnap` to `packages/website/game/lib/gamePlay/enginePlayContext.ts`, so `catchUpLiveGame.ts` no longer imports from `executePlayAsync.ts`; move the harness to `packages/website/game/__tests__/mocks/liveGameHarness/` with its `LiveSpeed` and `LiveGameHarness` types in `types.ts` (no behaviour change; suites green)
- [x] T033 The fake server holds reads too while `hold()` is on and counts them (`reads`); its own test gains a case (9 of 9 pass)
- [x] T034 A pause made while Try again reads the game stands: `catchUpLiveGame` with `after: 'playing'` keeps `prev.isPaused` instead of forcing `false`. Test in `useGameEngineContinue.test.ts`, "stays paused when the coach pauses while Try again reads the game" (refused snap, failed read, Try again, pause during the held read, read answers: paused and no request; PLAY then plays snap 7)
- [x] T035 Try again after a failed read waits once: the re-read happens in `scheduleNextPlay` before the wait (one wait of the speed's delay plus the last replay after it), not at the start of the next run; the stale branch of `executePlayAsync.ts` writes the pause into `stateRef`, so the loop does not read the game on its own before Try again. Tests in `useGameEngineContinue.test.ts`: "waits once between Try again after a failed read and the next play, at detailed" and "keeps the reload message and sends nothing when Try again cannot read the game either"
- [x] T036 A speed change keeps the wait's start (`waitRef`): the timer is re-armed for the new speed's delay plus the replay counted from when the wait began, at once if that has passed (research R3 revised; contract and data model updated). T005, T006 and T008 now switch 1000 ms into the wait and measure from the shown play; new test "keeps the plays coming while the speed switches every 400 ms" (25 switches, 10 s: at least 3 plays, no pause, each snap once)
- [x] T037 Try again is not a no-op when a banner shows over a 4th-down decision: `resumeGame`'s early return applies only with no `playError` (smaller than clearing `playError` in `submitDecision`). Test "lets Try again clear a banner shown over a 4th-down decision" (a failed Sim to End over the prompt; Try again clears the banner, the 4th down asks again)
- [x] T038 Test that `initializeGame` resets `resyncRef`: "starts a new game without reading the old one after a failed read". The reset in `resetGame` was removed: it cannot be observed, since plays never run between `resetGame` and the `initializeGame` that starts the next game
- [x] T039 Docs: plan.md (file tree, scale, Complexity Tracking with the line counts), research R3 and R6, contracts (`liveGameEngine.md`, `snapNumber.md`), data-model.md and quickstart.md (paths of the fake server and the harness; §1's first command runs: 9 tests pass; revert table rows)
- [x] T040 Revert checks for T034 to T038, each fix taken out alone, its tests run, then restored byte for byte:
  - R1, `isPaused: prev.isPaused` back to `false`: "stays paused when the coach pauses while Try again reads the game" fails plain and under `StrictMode` with `expected false to be true // Object.is equality`.
  - R3a, the re-read put back at the start of the next run (the previous design): "waits once … at detailed" fails plain and under `StrictMode` with `expected 9200 to be less than or equal to 5400`.
  - R3b, no re-read at all: "goes on from the server on Try again after a refused snap whose read failed" fails with `expected [ 4, 4 ] to deeply equal [ 4 ]`; "keeps the reload message … cannot read the game either" with `expected [ { action: 'kickoff', …(2) }, …(5) ] to have a length of 5 but got 6`; "stays paused …" and "waits once …" time out (`Still waiting`); 8 failed, plain and under `StrictMode`.
  - R7, the pause into `stateRef` after a refused snap dropped: 10 tests fail in `useGameEngineContinue.test.ts` (the banner never stays: `Still waiting after 10000 ms`; "cannot read the game either": `expected { gameId: 'user-game', …(26) } to match object { isPaused: true, …(1) }`).
  - R4, `setSimulationSpeed` back to `scheduleNextPlay()`: 8 failed in `useGameEngineSpeedChange.test.ts`, plain and under `StrictMode`: `expected 6200 to be less than or equal to 5400` (fast to detailed), `expected 2700 to be less than or equal to 1900` (detailed to fast), `expected 6500 to be less than or equal to 5400` (five switches), `expected 0 to be greater than or equal to 3` (every 400 ms).
  - R5, `&& playError === null` dropped: "lets Try again clear a banner shown over a 4th-down decision" fails plain and under `StrictMode` with `expected 'Could not finish the game' to be null`.
  - R6, the reset in `initializeGame` dropped: "starts a new game without reading the old one after a failed read" fails plain and under `StrictMode` with `expected 1 to be +0 // Object.is equality`.
  - Restored: the feature suites (`useGameEngineSpeedChange`, `useGameEngineContinue`, `useGameEngineCeremonySpeed`, `executePlayAsync`, `snapCheckingServer`) 5 files, 102 tests pass; `game/lib/gamePlay`, `game/hooks`, `game/components/liveGameUi`, `game/lib/__tests__`, `game/__tests__/mocks` 93 files, 685 tests pass.
- [x] T041 Gates at the tip: `yarn typecheck` passes, `yarn lint` passes, `yarn lint:arch` passes (no dependency violations, 3082 modules), `npx prettier --check` passes on the changed files and this folder. `yarn test:website` not run here, by the owner's instruction; the owner runs it through `yarn ci:local`

---

## Phase 8: Second review (judge's review at 6f4faf9d)

- [x] T042 The fake server can hold reads alone (`holdReads()`) and let them through one at a time (`releaseRead()`); a read is answered with the game as it was when asked. Its own test gains a case (10 of 10 pass)
- [x] T043 One read of a refused game at a time: `scheduleNextPlay` keeps the read in flight in `resyncReadRef`, and a call during it joins it. Tests in `useGameEngineContinue.test.ts`, from the judge's probes: E "reads once when the speed changes during the read, so a failing second read cannot pause the game", F "reads once when the coach pauses and resumes during the read, so a late answer cannot rewind the game", G "reads once when the speed changes twice during the read, so a late answer cannot rewind the game". Before the fix: E `expected { gameId: 'user-game', …(26) } to match object { isPaused: false, playError: null }`, F `expected 4 to be 2`, G `expected 5 to be 2`
- [x] T044 `catchUpLiveGame` with `after: 'playing'` ignores an answer that arrives after `resyncRef` was cleared. Test "ignores a read that answers after a new game started"; before the fix: `expected [ 7 ] to deeply equal []` (the old game's read rewound the new game to snap 7, which its server refused)
- [x] T045 Sim to End waits for an in-flight re-read (`await resyncReadRef.current`). Test "lets Sim to End wait for the read Try again started, so the game ends finished"; before the fix: `expected 'normal_play' to be 'game_over'` (the late read reopened the finished game)
- [x] T046 The "snap asked ahead" case of T007 now holds the prefetched answer, so it is still out at the switch (`heldAnswers()` is 1), then releases it 100 ms later
- [x] T047 Revert checks, each fix taken out alone, then restored byte for byte; every row fails plain and under `StrictMode`:
  - R8, `??=` back to `=` (a read per call): E `expected 3 to be 2`, F `expected 3 to be 2`, G `expected 4 to be 2` (6 failed).
  - R9, the late-answer check in `catchUpLiveGame` dropped: "ignores a read that answers after a new game started" fails with `expected [ 7 ] to deeply equal []`.
  - R10, `await resyncReadRef.current` in Sim to End dropped: "lets Sim to End wait …" fails with `expected 'normal_play' to be 'game_over' // Object.is equality`.
  - T009 again, on the held "snap asked ahead" case: `expected -3500 to be greater than or equal to -25` (from fast) and `expected 3500 to be less than or equal to 200` (from detailed).
  - Restored: the feature suites (`useGameEngineSpeedChange`, `useGameEngineContinue`, `useGameEngineCeremonySpeed`, `executePlayAsync`, `snapCheckingServer`) 5 files, 113 tests pass; `game/lib/gamePlay`, `game/hooks`, `game/components/liveGameUi`, `game/lib/__tests__`, `game/__tests__/mocks` 93 files, 696 tests pass.
- [x] T048 Docs: the engine contract (one read at a time, late answers ignored, Sim to End waits), the snap contract (`holdReads`, `releaseRead`), data-model.md (`resyncReadRef`), plan.md (`useGameEngine.ts` at 1004 lines, +45)
- [x] T049 Gates at the tip: `yarn typecheck`, `yarn lint`, `yarn lint:arch` and `npx prettier --check` on the changed files and this folder pass. `yarn test:website` not run here, by the owner's instruction

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: none
- **Foundational (T002 to T004)**: after T001; T003 after T002; blocks every story's tests
- **User Story 1 (T005 to T010)**: after Phase 2
- **User Story 2 (T011 to T022)**: after Phase 2; independent of US1 in behaviour, but T018 and T021 edit `useGameEngine.ts` like T009, so run them after T009 to avoid conflicting edits
- **User Story 3 (T023 to T026)**: after Phase 2; T025 edits `useGameEngine.ts`, so after T009 and T021
- **Polish (T027 to T031)**: after the stories; T029 after T028; T030 after T029; T031 last

### Within Each User Story

- Tests first, seen failing (guards seen passing), then the fix, then the revert check
- US2: T019 → T020 → T021; T018 independent of them

### Parallel Opportunities

- T002 and T004 (different files)
- T016 (`executePlayAsync.test.ts`) alongside T011 to T015 and T017 (`useGameEngineContinue.test.ts`)
- The three stories' test files can be written in parallel once Phase 2 is done; their fixes in `useGameEngine.ts` go one after another

---

## Parallel Example: User Story 2

```bash
Task: "T016 refused snap, failed read and re-read in packages/website/game/lib/gamePlay/executePlayAsync.test.ts"
Task: "T011-T015, T017 in packages/website/game/lib/gamePlay/useGameEngineContinue.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 and Phase 2: baseline and the fake server
2. Phase 3: the speed change that the owner reported, proven with the fake server
3. Stop and check the US1 suite plain and under `StrictMode`

### Incremental Delivery

1. US1 (speed read at once)
2. US2 (continue resumes: the decision, the refused snap)
3. US3 (the ceremony)
4. Polish: gates, the browser check, the Findings' verdicts

---

## Notes

- Task count: Setup 1, Foundational 3, US1 6, US2 12, US3 4, Polish 5; 31 in all
- Tests assert what the coach sees (plays shown and when, the pause, the prompt, the banner) or
  what the server receives (snap numbers, refusals), never intermediate refs alone
- Do not commit until T028 passes; commit and PR follow the constitution's workflow
