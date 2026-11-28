# Implementation Plan: Changing the Live Game's Speed Never Stops the Game

**Branch**: `lpansarini/red-109-jogo-ao-vivo-trocar-de-fast-para-detailed` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/109-speed-change-pause/spec.md`

## Summary

Changing the live game's speed, or continuing it after a pause, must keep the game going (FR-001 to
FR-007). The bug lives in the browser's live-game engine
(`packages/website/game/lib/gamePlay/useGameEngine.ts` and `executePlayAsync.ts`); no screen,
server, analytics or data change.

The spec's "Findings in the code" list twelve candidate paths. Reading the code again for this plan
confirms four that need a change and eight that are shown not to stall the game by a test or by the
browser check:

| Finding                                                                   | Verdict                                                                 | Change                                                                                                                                                                      |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. First wait after a change uses the old speed                           | Fix (FR-002)                                                            | `setSimulationSpeed` writes the new speed into `stateRef` before it reschedules the wait                                                                                    |
| 4. Try again after "Reload the page to continue" resends the refused snap | Fix (FR-007)                                                            | the refusal marks the game for a re-read; Try again reads the game where the server has it and goes on, never resending the refused number (`catchUpLiveGame.ts`, new)      |
| 7. Speed change during the ceremony starts the play loop                  | Fix (FR-006)                                                            | `scheduleNextPlay` waits only in a started game (`isPlaying`, `ceremonyPhase === 'none'`); `proceedToGamePlay` writes the started flags into `stateRef` before it schedules |
| 11. PLAY during a 4th-down decision resumes, then pauses again            | Fix (FR-005)                                                            | `resumeGame` changes nothing while a 4th-down decision waits: the game stays paused, the button reads PLAY, the decision stays on screen                                    |
| 2. Field redraws the current play at the new speed                        | No change (FR-010); browser check                                       | —                                                                                                                                                                           |
| 3. Resume at detailed waits 4 s                                           | No change (FR-010, the delay is the speed's); guard test on the wait    | —                                                                                                                                                                           |
| 5. Failed play pauses with a banner                                       | No change; guard test with a speed change                               | —                                                                                                                                                                           |
| 6. 4th-down decision pauses and opens the pause screen                    | No change; guard test with a speed change                               | —                                                                                                                                                                           |
| 8. Keyboard (Space, Escape, Enter on the focused button)                  | No change; browser check                                                | —                                                                                                                                                                           |
| 9. FAST SIM pauses to ask                                                 | No change; browser check                                                | —                                                                                                                                                                           |
| 10. Strict mode runs updaters twice                                       | No change; the engine suites run under `StrictMode` too                 | —                                                                                                                                                                           |
| 12. Snap asked for ahead (prefetch)                                       | No change; test that a speed change while it is out asks each snap once | —                                                                                                                                                                           |

The proof is an engine test with a fake server that checks the snap number the way
`runLiveChange` does (`backgroundGameSimulationFacade.ts`: the current number plays, the previous
one replays its answer, any other is refused with `stale_snap` and the current number), driven by
fake timers, changing the speed at every moment of User Story 1 and in every pause of User Story 2,
in and out of `StrictMode` (research R1). Each fix has a test that fails with the fix reverted
(constitution II, FR-009). The browser check runs in the Orca browser against the running dev
server, after the unit work (quickstart §3).

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Next.js 16 App Router (the game under `/play`)

**Primary Dependencies**: none new. React state and refs in `useGameEngine`; the game's Server
Actions `playSnap`, `watchSnap`, `kickoff`, `readLiveState`, `readWatchState` (unchanged)

**Storage**: N/A. No schema, no migration; the server's snap check stays as it is

**Testing**: Vitest (website workspace, project `game`) with Testing Library's `renderHook`, fake
timers (`vi.useFakeTimers`, `advanceTimersByTimeAsync`), the action mocks in
`packages/website/game/__tests__/mocks/gameActions.ts`, and a new snap-checking fake server on top of
them

**Target Platform**: the browser, on the live game screen `/play/game/<id>`

**Project Type**: web application (Yarn workspaces monorepo; only `packages/website` changes)

**Performance Goals**: the next snap after a speed change or a continue comes after the speed's
delay plus the last play's replay (fast 500 ms, detailed 4000 ms; routine 1200 ms, highlight
2000 ms, decisive kick 2800 ms), never later and never twice (SC-003)

**Constraints**: one play in flight at a time (`snap` guard); one timer for every wait
(`playIntervalRef`); delays, the field's drawing and the coin toss timing unchanged (FR-010); no new
string on screen (FR-007, Clarifications Q3); no new event (Measurement)

**Scale/Scope**: 4 source files (2 changed, 2 new: `catchUpLiveGame.ts`, `enginePlayContext.ts`), 2 test helpers (a snap-checking fake server and a live-game harness) and 3 new engine test files

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                          | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Status                            |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| I. Spec-Driven from Linear                         | Started from RED-109 with `/start-issue`; the spec quotes the issue verbatim; the three open questions were answered with the proposed defaults (Clarifications). Every planned hunk maps to FR-002, FR-005, FR-006, FR-007 or to a test for FR-009. Findings 2 and 3 stay unchanged unless the browser check shows they are the cause, and then the spec is amended first (FR-010)                                                                                                             | Pass                              |
| II. Tested Rules                                   | Every fix ships with a test that reproduces its failure through what the coach sees (plays shown, the pause, the prompt, the banner) or what the server receives (snap numbers), each shown failing with its fix reverted (tasks T010, T022, T026). Guard tests for the unchanged paths are named as guards. Full `yarn test:website` before the commit                                                                                                                                         | Pass                              |
| III. Code Organization                             | New file `catchUpLiveGame.ts` named for what it does; tests named after the hook under test like the existing `useGameEngine*.test.ts`; types stay in `engineState.ts` / `types.ts`. `useGameEngine.ts` (959 lines) and `executePlayAsync.ts` (433 lines) already exceed the hook and service limits under a recorded deviation; the plan adds a few lines to the first and moves the stale-snap code out of the second, so neither grows (Complexity Tracking). No comment narrates the change | Pass, with the recorded deviation |
| IV. Server-Authoritative, Deterministic Simulation | No play is made up: after a refused snap the browser reads the game where the server has it; Try again never resends a refused number. A failed play still pauses with a retry                                                                                                                                                                                                                                                                                                                  | Pass                              |
| V. Isolated Environments and Versioned Data        | Tests run on mocks; the browser check runs against the local stack only; no migration                                                                                                                                                                                                                                                                                                                                                                                                           | Pass                              |
| VI. Measured Features                              | Spec Measurement: no new event; `live_speed_changed` and `live_paused` already exist and stay as they are. `resumeGame`'s no-op during a decision sends nothing new; `pauseGame` still tracks `live_paused` only for the coach's own pauses                                                                                                                                                                                                                                                     | Pass                              |

Re-check after Phase 1: the design adds one ref (`resyncRef`) and one file; no gate changes.

## Project Structure

### Documentation (this feature)

```text
specs/109-speed-change-pause/
├── spec.md
├── plan.md              # This file
├── research.md          # R1-R12
├── data-model.md        # Engine state, refs and transitions involved
├── quickstart.md        # Automated commands, revert checks, Orca browser scenarios
├── contracts/
│   ├── liveGameEngine.md    # The engine actions whose behaviour changes
│   └── snapNumber.md        # The snap rule the fake server mirrors, and the refused-snap handshake
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/website/game/
├── lib/gamePlay/
│   ├── useGameEngine.ts                     # setSimulationSpeed, scheduleNextPlay, proceedToGamePlay,
│   │                                        # resumeGame, resyncRef (changed)
│   ├── executePlayAsync.ts                  # stale branch through catchUpLiveGame;
│   │                                        # EnginePlayContext.resyncRef (changed)
│   ├── catchUpLiveGame.ts                   # reads the game where the server has it (new)
│   ├── enginePlayContext.ts                 # EnginePlayContext, PrefetchedSnap (moved out of
│   │                                        # executePlayAsync.ts, so catchUpLiveGame need not import it)
│   ├── executePlayAsync.test.ts             # import only (the Try again cases sit in the hook's tests)
│   ├── useGameEngineSpeedChange.test.ts     # User Story 1 (new)
│   ├── useGameEngineContinue.test.ts        # User Story 2 (new)
│   └── useGameEngineCeremonySpeed.test.ts   # User Story 3 (new)
└── __tests__/mocks/
    ├── gameActions.ts                       # existing action mocks (unchanged; also mocks readLiveState)
    ├── snapCheckingServer/                  # fake server with the real snap rule (new, test-only):
    │                                        # snapCheckingServer.ts, scriptedPlays.ts, types.ts
    │                                        # and snapCheckingServer.test.ts (the fake's own rule)
    └── liveGameHarness/                     # starts a live game under fake timers (new, test-only):
                                             # liveGameHarness.ts, types.ts
```

Read but not changed: `components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.tsx`
(PLAY / PAUSE and the speed button), `.../fastSimButton/fastSimButton.tsx`,
`components/liveGameUi/playErrorBanner/playErrorBanner.tsx`,
`components/liveGameUi/pauseModal/pauseModal.tsx`,
`components/liveGameUi/tacticalDecisionToasts/tacticalDecisionToasts.tsx`,
`components/liveGameUi/fieldVisualization/fieldVisualization.tsx`,
`hooks/useCoinTossCeremony/useCoinTossCeremony.ts`,
`hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts`,
`hooks/useLiveGameBroadcast/useBroadcastUiState.ts`, `lib/gamePlay/requestSnap.ts`,
`lib/gamePlay/readLiveGame.ts`, `lib/gamePlay/reopenedGame.ts`, `lib/gamePlay/replayLength.ts`,
`packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`.

**Structure Decision**: the change stays in the engine under `packages/website/game/lib/gamePlay/`,
where the play loop, the speed and the pause live. The screen components already show the engine's
state correctly once the engine holds the right one (PLAY while `isPaused`, the decision toast while
`isAwaitingDecision`), so none of them changes. The engine tests follow the existing
`useGameEngine<Topic>.test.ts` pattern; the fake server sits next to the action mocks it drives.

## Complexity Tracking

| Violation                                                                                                                                                                                                                                                                                         | Why Needed                                                                                                                                 | Simpler Alternative Rejected Because                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useGameEngine.ts` stays over the 100-line hook limit (959 lines, a deviation recorded in its header) and gains 45 lines (1004 at the tip, against about 15 planned: after review it also keeps the wait's start for speed changes, and reads a refused game before the wait, one read at a time) | The fixes sit in the actions and the scheduler that live there; the header's reasoning (one state, ordering-sensitive actions) still holds | Splitting the hook now is the refactor the header defers, out of this bug's scope (constitution I: no opportunistic refactors)                                            |
| `executePlayAsync.ts` stays over the 150-line service limit (433 lines)                                                                                                                                                                                                                           | The refused-snap handling belongs to the play run                                                                                          | Its stale-snap branch moves into the new `catchUpLiveGame.ts` and its context types into `enginePlayContext.ts`, so it shrinks to 406 lines                               |
| `executePlayAsync.test.ts` is long already (973 lines)                                                                                                                                                                                                                                            | Its refused-snap cases stay next to the other run cases                                                                                    | It grows by one line (an import): the Try-again re-read cases first added here moved to `useGameEngineContinue.test.ts` with the re-read, which now sits in the scheduler |
