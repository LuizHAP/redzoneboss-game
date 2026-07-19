---
phase: 04-monolithic-context-splitting
plan: 04
subsystem: frontend-state
tags: [react, context, refactor, game-simulation]
requires:
  - 04-02 (lib/gamePlay/types.ts — the 5 slice interfaces + GameActionsValue)
provides:
  - useGameEngine() — the full game-play runtime as a reusable hook returning { state, actions }
  - GameEngineState + initialState (engineState.ts) — the flat store shape the composing provider slices
  - executePlayAsync / engineActions / aiDecisionMaker — extracted async orchestration modules
  - Engine-owned copies of executeBackendPlay, generateMockPlay, formatTime, getOrdinalSuffix
affects:
  - 04-05 (composing provider consumes useGameEngine and slices state into the 5 contexts)
  - 04-07 (atomic cutover; deletes lib/gamePlay.tsx, which this plan no longer depends on)
tech-stack:
  added: []
  patterns:
    - Single useState + stateRef mirror retained inside the engine (cross-slice actions)
    - useMemo-stabilized actions object (divergence from auth.tsx/franchise.tsx inline spread)
    - Dependency injection as a test seam (executeBackendPlay) instead of module mocking
key-files:
  created:
    - packages/frontend/src/lib/gamePlay/useGameEngine.ts
    - packages/frontend/src/lib/gamePlay/engineState.ts
    - packages/frontend/src/lib/gamePlay/executePlayAsync.ts
    - packages/frontend/src/lib/gamePlay/executePlayAsync.test.ts
    - packages/frontend/src/lib/gamePlay/engineActions.ts
    - packages/frontend/src/lib/gamePlay/aiDecisionMaker.ts
    - packages/frontend/src/lib/gamePlay/executeBackendPlay.ts
    - packages/frontend/src/lib/gamePlay/generateMockPlay.ts
    - packages/frontend/src/lib/gamePlay/formatTime.ts
    - packages/frontend/src/lib/gamePlay/getOrdinalSuffix.ts
  modified: []
decisions:
  - Engine keeps ONE useState rather than five; splitting the store would change React update batching and the interleaving of cross-slice transitions
  - Ported the monolith's module-level helpers into gamePlay/ rather than importing them from gamePlay.tsx, so the engine has zero dependency on the file deleted in 04-07
  - executeBackendPlay injected via EnginePlayContext (optional, defaults to the real call) purely as a test seam
metrics:
  duration: ~50m
  completed: 2026-07-18
---

# Phase 04 Plan 04: Engine Extraction (useGameEngine) Summary

Ported the entire monolithic `GamePlayProvider` runtime — one `useState`, the `stateRef` mirror, all four timer/ref handles, seven internal effects, the play loop, background-game polling and all 13 actions — into `useGameEngine()` returning `{ state, actions }`, with a `useMemo`-stabilized actions object and a deterministic play-delta test guarding the extraction.

## What Was Built

**`useGameEngine.ts` (1615 lines)** — the game-play runtime. Owns `useState<GameEngineState>`, `stateRef`, `playIntervalRef`, `playCountRef`, `liveStatusIntervalRef`, `backgroundGamesResumedRef`, every internal `useEffect` (state-change logging, the empty-play-log diagnostic, ceremonyPhase logging, AI auto-decide, background pause/resume, polling teardown, two unmount cleanups), the sync `executePlay` mock loop, `scheduleNextPlay`, and all 13 actions. Returns `{ state, actions }`.

**`engineState.ts`** — `GameEngineState` (the intersection `GameStaticState & GameLiveState & GamePlaysState & GameUiState`, 25 fields, exactly matching the monolith's `GamePlayState`) plus `initialState` ported verbatim. Lives in its own module so `executePlayAsync.ts` can type its context without a circular import back through the hook.

**`executePlayAsync.ts` (499 lines)** — the play-resolution loop, taking an `EnginePlayContext` (`setState` + the five refs). Every `setState` call, its ordering relative to the awaited backend call, and every `fetch()` are unchanged.

**`engineActions.ts`** — `loadGameInitialization(gameId)` (season lookup → in-progress reset → week games → per-game team fetches) and `buildInitialTeamStats(teamId, gameId)`. Pure async I/O with no React state access, so the move cannot affect update timing. The `setState` sequencing around it stayed in the hook because its ordering relative to the `playCountRef`/`backgroundGamesResumedRef` resets is load-bearing.

**`aiDecisionMaker.ts`** — `resolveAiDecisionOnToggle` (no try/catch, matching the monolith's toggle and `submitDecision('auto')` paths) and `autoDecideTacticalPrompt` (try/catch with first-option fallback, matching the effect path). The two error-handling behaviors were deliberately kept distinct rather than unified.

**Ported helpers** — `executeBackendPlay`, `generateMockPlay`, `formatTime`, `getOrdinalSuffix`.

**`executePlayAsync.test.ts`** — 6 characterization tests.

## Key Decisions

**One `useState`, not five.** The 13 actions read and write across slice boundaries inside single `setState` closures (`pauseGame` reads `currentWeek` while writing `isPaused`; `submitDecision` reads `gameState` + `tacticalPrompt`; `executePlayAsync` writes `gameState` + `plays` + both stat objects + `tacticalPrompt` atomically). Splitting the store would change batching and interleaving. The composing provider (04-05) slices the returned object; the engine never does. Documented in-file.

**`useMemo`-stabilized actions.** Divergence from the `auth.tsx`/`franchise.tsx` inline-spread convention, called out in a comment at the memo. Required so action-only consumers never re-render on live state changes — the entire point of the split.

**Ported helpers instead of importing from the monolith.** `executeBackendPlay`/`generateMockPlay`/`formatTime`/`getOrdinalSuffix` are exported from `gamePlay.tsx`, so the engine could have imported them. It doesn't — that would leave a live dependency on the file 04-07 deletes. The duplication is intentional and temporary; it disappears at cutover.

**Injection over module mocking.** `EnginePlayContext.executeBackendPlay` is optional and defaults to the real implementation, so production behavior is untouched while the test drives a fixed backend response.

## Deviations from Plan

### 1. [Rule 3 - Blocking] Task 1 and Task 2's extraction performed in one commit

- **Found during:** Task 1
- **Issue:** The plan sequences Task 1 (move everything into `useGameEngine.ts`) then Task 2 (extract three async blocks out of it). Committing the intermediate state would mean writing a ~1900-line file and immediately deleting a third of it — two large rewrites of the same load-bearing code, doubling the transcription-error surface on a behavior-preserving move.
- **Fix:** Wrote the engine already wired to the three extracted siblings. Commit `04bfb1c` contains the move _and_ the extraction; commit `b7ee9e8` contains Task 2's named test artifact. Both tasks' acceptance criteria are met and independently verified.
- **Files modified:** all Task 1 + Task 2 implementation files
- **Commit:** 04bfb1c

### 2. [Rule 3 - Blocking] Four support modules created beyond the plan's `files_modified` list

- **Found during:** Task 1
- **Issue:** The plan lists five files. The provider runtime also calls four module-level helpers defined in `gamePlay.tsx` (`executeBackendPlay`, `generateMockPlay`, `formatTime`, `getOrdinalSuffix`). Without engine-owned copies, `useGameEngine.ts` cannot compile without importing from the monolith — which would block 04-07's deletion.
- **Fix:** Created `executeBackendPlay.ts`, `generateMockPlay.ts`, `formatTime.ts`, `getOrdinalSuffix.ts` (verbatim ports, import paths only). Also added `engineState.ts` to hold `GameEngineState` + `initialState`, so the extracted modules can type their context without importing back through the hook. `gamePlay/types.ts` was deliberately NOT modified — it is 04-02's artifact and is read by the sibling 04-03 agent.
- **Files modified:** `engineState.ts`, `executeBackendPlay.ts`, `generateMockPlay.ts`, `formatTime.ts`, `getOrdinalSuffix.ts`
- **Commit:** 04bfb1c

### 3. [Rule 1 - Bug] Type widening introduced during the port

- **Found during:** Task 1 typecheck
- **Issue:** Two `PlayOutcome` literals in `executePlay` (the auto-field-goal and auto-punt branches) lost their explicit type annotations during transcription, widening `result` from `PlayResult` to `string` and failing `exactOptionalPropertyTypes`.
- **Fix:** Restored the explicit `: PlayOutcome` annotations and added the missing type import.
- **Files modified:** `useGameEngine.ts`
- **Commit:** 04bfb1c

### 4. TDD gate: characterization test rather than a literal RED commit

Task 2 is marked `tdd="true"`, but it extracts code that already exists — the test's job is to prove the extraction did not change behavior, so it cannot legitimately fail first. Per CLAUDE.md's "verify the test is meaningful" rule, meaningfulness was instead proven by mutation: breaking `updatedOffenseStats.totalYards` accumulation and removing the 4th-down pause early-return each produced failures (2 of 6 tests), and reverting both restored green with a clean `git diff`. No `test(...)`-before-`feat(...)` gate sequence exists in the log for this reason.

## Verification

- `npm run typecheck --workspace=@endzone/frontend` — clean
- `npm run test --workspace=@endzone/frontend` — 36 files, 586 tests, all passing
- `executePlayAsync.test.ts` — 6/6 passing, mutation-verified
- Pre-commit gate (lint-staged eslint + prettier, workspace typechecks, root eslint) passed on both commits
- All 13 action names present with signatures matching `GameActionsValue`; actions wrapped in `useMemo` with all 13 in the dependency array
- Spot-checked refs/fetches present: `pause-background-simulation`, `playIntervalRef`, `stateRef`, `backgroundGamesResumedRef`
- `git diff --name-only 13bb3aa..HEAD` confirms zero changes to `lib/gamePlay.tsx`, `gamePlay/types.ts`, any 04-03 `*Context.tsx`, `STATE.md`, or `ROADMAP.md`

## Known Stubs

None. `useGameEngine` is a complete runtime; it is simply not wired to any consumer yet — the flip is 04-07's job, per the atomic-cutover design.

## Notes for the Next Plan

- **04-05 (composing provider):** consume `useGameEngine()` and slice `state` into the five memoized context values. `actions` is already stable — pass it straight to the actions context with no further memoization.
- **04-07 (cutover):** deleting `lib/gamePlay.tsx` is now safe from the engine's side — nothing under `lib/gamePlay/` imports it. The seven files importing display types from `gamePlay.tsx` still need repointing at `gamePlay/types.ts`.
- The `useGameEngine.ts` 100-line-limit deviation is documented in-file with a self-contained justification and is explicitly scoped to this file, not a precedent.

## Self-Check: PASSED

All 10 created files verified present on disk. Both commits (`04bfb1c`, `b7ee9e8`) verified in `git log`.
