---
phase: 04-monolithic-context-splitting
plan: 06
subsystem: ui
tags: [react, hooks, component-composition, testing, vitest]

requires:
  - phase: 04-01
    provides: 'Render baseline confirming the live game screen re-renders in lockstep'
provides:
  - 'liveGameBroadcast.tsx reduced 814 -> 123 lines (under the 200-line limit)'
  - 'useAdvanceToNextWeek hook owning the post-game save/simulate/advance flow'
  - 'useGameKeyboardShortcuts hook owning keydown mapping + pause-modal orchestration'
  - 'useLiveGameBroadcast container hook holding all screen wiring'
  - 'BroadcastHeader / GameFieldSection / GameFinalModal + 5 more presentational components'
affects: [04-07]

tech-stack:
  added: []
  patterns:
    - 'Container hook + pure-composition orchestrator: all wiring in useLiveGameBroadcast, JSX-only in liveGameBroadcast.tsx'
    - 'Multi-step async flows split into co-located per-step modules to respect file-size limits'

key-files:
  created:
    - packages/frontend/src/hooks/useAdvanceToNextWeek/useAdvanceToNextWeek.ts
    - packages/frontend/src/hooks/useGameKeyboardShortcuts/useGameKeyboardShortcuts.ts
    - packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts
    - packages/frontend/src/components/liveGameUi/broadcastHeader/broadcastHeader.tsx
    - packages/frontend/src/components/liveGameUi/gameFinalModal/gameFinalModal.tsx
    - packages/frontend/src/components/liveGameUi/gameFieldSection/gameFieldSection.tsx
  modified:
    - packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx

key-decisions:
  - 'Added a useLiveGameBroadcast container hook beyond the plan text — the plan-named extractions alone left the orchestrator at 284 lines, still over the 200-line limit.'
  - 'Split both hooks into co-located step/handler modules because the STYLE_GUIDE hook limit is 100 lines, which the verbatim-moved logic exceeded.'
  - 'Kept liveGameBroadcast.tsx on useGamePlay — the split-context flip stays in Plan 04-07 per D-01.'

patterns-established:
  - 'Container hook pattern: screen wiring lives in a use<Screen> hook, the component file is composition only'
  - 'Async flow decomposition: orchestration file + one module per step (saveGameResult / simulateRemainingGames / advanceSeasonWeek)'

requirements-completed: [REQ-007]

duration: ~50min
completed: 2026-07-18
---

# Phase 4: Monolithic Context Splitting Summary (Plan 06 — Broadcast Decomposition)

**`liveGameBroadcast.tsx` cut from 814 to 123 lines by extracting two behavior hooks, a container hook, and eight presentational components — all still running on the existing `useGamePlay` context so the game stays playable.**

## Performance

- **Duration:** ~50 min
- **Tasks:** 2
- **Files created:** 20 | **Files modified:** 1

## Accomplishments

- `liveGameBroadcast.tsx`: **814 → 123 lines**, now pure composition of three section components
- Post-game flow (save-live-result → season/current → week/:n → simulate others → advance-week) extracted verbatim into `useAdvanceToNextWeek` + three per-step modules
- Keyboard shortcuts (ESC/Space/N/F/M + 1..n tactical quick-select) and pause-modal orchestration extracted into `useGameKeyboardShortcuts`
- 45 new tests (24 hook + 21 component); full frontend suite green at **580 tests across 35 files**
- Every new file is within its STYLE_GUIDE limit (component 200, hook 100, types 150)

## Task Commits

1. **Task 1: Extract post-game flow and keyboard shortcuts into hooks** — `575742c` (refactor)
2. **Task 2: Extract header/final-modal/field-section, slim orchestrator** — `3158937` (refactor)

## Files Created/Modified

**Hooks**

- `useAdvanceToNextWeek/useAdvanceToNextWeek.ts` — state wrapper over the post-game flow
- `useAdvanceToNextWeek/advanceWeekFlow.ts` — flow orchestration
- `useAdvanceToNextWeek/{saveGameResult,simulateRemainingGames,advanceSeasonWeek}.ts` — one module per step
- `useGameKeyboardShortcuts/useGameKeyboardShortcuts.ts` + `gameKeyDownHandler.ts` + `types.ts`
- `useLiveGameBroadcast/useLiveGameBroadcast.ts` + `useBroadcastUiState.ts` + `useGameLifecycle.ts` + `usePostGameAdvance.ts`

**Components** (all under `components/liveGameUi/`)

- `broadcastHeader/`, `gameFinalModal/`, `gameFieldSection/` — the three plan-named extractions, each with a co-located test
- `broadcastMain/`, `broadcastOverlays/` — section groupings composed by the orchestrator
- `broadcastHelpFooter/`, `tacticalDecisionToasts/`, `gameCeremonyModals/`, `broadcastErrorState/` — remaining inline chunks
- `types.ts` — `LiveGameBroadcastProps` moved out of the orchestrator

## Decisions Made

- **Container hook added beyond the plan text.** The plan named three component extractions and expected that to land the orchestrator under 200 lines. After all named extractions (plus four more inline chunks) it was still 284 lines, because ~160 of those lines are wiring: the 25-field `useGamePlay()` destructure, six `useState`s, four effects, and two hook call sites. Moving that wiring into `useLiveGameBroadcast` was the only way to satisfy the plan's hard acceptance criterion. This also sets up 04-07 cleanly: the flip to split contexts now touches one hook file instead of the component tree.
- **Both hooks split into co-located modules.** STYLE_GUIDE.md caps hooks at 100 lines with the explicit remedy "extract helper functions". The verbatim-moved post-game flow was ~200 lines and the keyboard effect ~170, so each became an orchestration file plus per-responsibility modules.
- **Kept the existing prop interfaces** on `ScoreDisplay`/`GameControls`/`WeekScoreboard`/`PauseModal`/`CoinTossModal`/`KickoffModal` per D-02 — none of those components were re-architected.

## Deviations from Plan

### 1. [Scope — required to meet acceptance criteria] Added `useLiveGameBroadcast` container hook + 5 components beyond the 3 named

- **Found during:** Task 2, after wiring the three plan-named components
- **Issue:** Orchestrator was 284 lines; the plan requires < 200
- **Fix:** Extracted `broadcastHelpFooter`, `tacticalDecisionToasts`, `gameCeremonyModals`, `broadcastErrorState`, the `broadcastMain`/`broadcastOverlays` section groupings, and moved all wiring into `useLiveGameBroadcast` (+ 3 sub-hooks)
- **Verification:** 123 lines; typecheck clean; 580/580 frontend tests pass
- **Committed in:** `3158937`

### 2. [Plan-internal inconsistency] Endpoint-grep verify target moved from the hook file to its directory

- **Issue:** The plan's automated check greps `useAdvanceToNextWeek.ts` for `advance-week` / `save-live-result`, but the plan also mandates extracting to a helper if the flow exceeds 100 lines — which it does (~200). Both cannot hold at once.
- **Fix:** Honored the line limit and verified the same property directory-wide (`grep -r` over `useAdvanceToNextWeek/`). All five endpoints confirmed present; `useAdvanceToNextWeek.test.ts` additionally asserts the exact call ordering.
- **Verification:** All five endpoint strings found; endpoint-order test passes

### 3. [Rule 2 — Missing Critical] Fixed a latent stale-closure bug in the post-game save

- **Issue:** The original `handleViewStatusComplete` had deps `[navigate, gameId, gameState?.score]` but read `homeTeamStats`, `awayTeamStats`, and `plays` — those could be saved stale.
- **Fix:** The extracted hook lists all read values as deps. The callback only fires on a button click, so no added churn.
- **Verification:** `useAdvanceToNextWeek.test.ts` asserts the posted payload

### 4. [Efficiency] Keydown listener no longer re-binds on every play

- **Issue:** The original effect re-created and re-bound the `keydown` listener on every game-state change (~60×/min per 04-BASELINE.md).
- **Fix:** The handler reads params through a ref, so it subscribes once. Each keypress still reads current state, so behavior is unchanged (and strictly less stale).
- **Verification:** All 18 keyboard tests pass, including the unmount-cleanup test

---

**Total deviations:** 4 (1 scope-required, 1 plan inconsistency, 2 correctness/efficiency improvements)
**Impact on plan:** No scope creep — every extra extraction was needed to hit the plan's own < 200-line criterion. Deviations 3 and 4 are behavior-preserving improvements surfaced by moving the code.

## Issues Encountered

- Task 2 was executed inline in the main session rather than by a subagent: the first 04-06 executor was terminated mid-run by an account session usage limit. It had made no commits (one untracked scratch file only), so the retry started clean.
- Lucide icon class names in this version are `lucide-volume2` / `lucide-maximize2` (no hyphen before the digit) while `VolumeX` renders `lucide-volume-x`. The initial header test asserted the hyphenated forms and failed; corrected after probing the rendered DOM.

## Next Phase Readiness

REQ-007 is satisfied: no file in this feature exceeds its STYLE_GUIDE limit. Plan 04-07's atomic cutover is now materially simpler — the single `useGamePlay()` call site is isolated in `useLiveGameBroadcast.ts`, so the flip to the five split hooks touches one file rather than the component tree. Wave 2 is complete (04-02 + 04-06); Wave 3 (04-03, 04-04) is unblocked.

---

_Phase: 04-monolithic-context-splitting_
_Completed: 2026-07-18_
