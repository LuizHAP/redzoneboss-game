---
phase: 04-monolithic-context-splitting
plan: 02
subsystem: frontend
tags: [react, typescript, context-splitting, gamePlay]

requires:
  - phase: 04-01
    provides: '04-BASELINE.md real render-count baseline confirming update-frequency bucketing direction'
provides:
  - 'lib/gamePlay/types.ts: shared display types (TeamInfo, BackgroundGame, TacticalPrompt, SimulationSpeed) + 5 update-frequency slice interfaces (GameStaticState, GameLiveState, GamePlaysState, GameUiState) + GameActionsValue action-signature interface'
affects: [04-03, 04-04, 04-05, 04-06, 04-07, 04-08]

tech-stack:
  added: []
  patterns:
    [
      'Interface-first ordering: downstream context/engine/provider plans build against lib/gamePlay/types.ts contracts instead of re-exploring the monolith',
      'Slice interfaces bucketed strictly by update frequency (static/live/plays/ui/actions), mirroring franchise.tsx State/ContextValue split convention',
    ]

key-files:
  created: [packages/frontend/src/lib/gamePlay/types.ts]
  modified: []

key-decisions:
  - 'types.ts is 155 lines, 5 lines over the plan-stated 150-line preference; plan explicitly allowed documenting this as an accepted deviation for co-located domain types rather than blocking on it — see Deviations section.'
  - 'Field partition verified by exhaustive enumeration against gamePlay.tsx GamePlayState (lines 90-141): 6 static + 5 live + 1 plays + 13 ui = 25 fields, no field in two slices.'
  - 'handleCoinTossChoices choices parameter kept as the literal inline object type (matching current GamePlayContextValue signature exactly) rather than importing CoinTossChoices from components/liveGameUi/coinTossModal/types.ts, to avoid a lib -> components dependency direction not requested by the plan.'

patterns-established:
  - 'Leaf types module with no barrel/index — lib/gamePlay/types.ts is a plain named-export file per STYLE_GUIDE.md.'

requirements-completed: [REQ-009]

duration: ~20min
completed: 2026-07-18
---

# Phase 4 Plan 02: GamePlay Split-Context Types Summary

**Created `lib/gamePlay/types.ts` — the single typed source of truth for the split-context rewrite: moved display types verbatim, defined 5 update-frequency slice interfaces (GameStaticState, GameLiveState, GamePlaysState, GameUiState) partitioning all 25 GamePlayState fields, plus GameActionsValue with all 13 action signatures.**

## Performance

- **Duration:** ~20 min
- **Tasks:** 1
- **Files modified:** 1 created

## Accomplishments

- `packages/frontend/src/lib/gamePlay/types.ts` created, exporting `TeamInfo`, `TacticalPrompt`, `BackgroundGame`, `SimulationSpeed` (moved verbatim from `gamePlay.tsx`, field shapes unchanged) plus `GameStaticState`, `GameLiveState`, `GamePlaysState`, `GameUiState`, `GameActionsValue`.
- All 25 fields of the current `GamePlayState` partitioned across the 4 state slices with no field duplicated: 6 static (`gameId`, `homeTeam`, `awayTeam`, `userTeamId`, `backgroundGames`, `currentWeek`), 5 live (`gameState`, `homeTeamStats`, `awayTeamStats`, `playerStats`, `lastPlayOutcome`), 1 plays (`plays`), 13 ui (`isPlaying`, `isPaused`, `isAwaitingDecision`, `tacticalPrompt`, `speed`, `isLoading`, `error`, `ceremonyPhase`, `coinTossResult`, `kickoffResult`, `isSimulatingInstantly`, `aiDecisionMaker`, `pendingTacticalDecision`).
- `GameActionsValue` defined with exactly the 13 action signatures from the current `GamePlayContextValue`, unchanged.
- Top-of-file comment documents the bucketing rationale per slice, citing `04-BASELINE.md`'s render-count evidence.
- `npm run typecheck` passes clean for `@endzone/frontend` (no errors referencing the new file).

## Task Commits

Each task was committed atomically:

1. **Task 1: Define shared display types and the 5 slice interfaces** - `7d8d5df` (feat)

## Files Created/Modified

- `packages/frontend/src/lib/gamePlay/types.ts` - Shared display types + 5 slice interfaces + actions interface for the split-context architecture (155 lines)

## Decisions Made

- Kept `handleCoinTossChoices`'s choices parameter as an inline literal object type identical to the current `GamePlayContextValue` signature, rather than importing the structurally-equivalent `CoinTossChoices` from `components/liveGameUi/coinTossModal/types.ts` — avoids introducing a `lib` -> `components` import direction the plan didn't request.
- Accepted the file exceeding 150 lines by 5 (155 total) rather than force-splitting a single cohesive leaf types module; the plan's own acceptance criteria anticipated this exact tradeoff ("if it would exceed 150 lines, document the accepted deviation").

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - documented plan-anticipated deviation] types.ts is 155 lines (5 over the 150-line preference)**

- **Found during:** Task 1 (writing the file)
- **Issue:** The plan's objective states the file should be "under 150-line Types limit... if it would exceed 150 lines, document the accepted deviation for co-located domain types." Including the full top-of-file bucketing-rationale comment (required by the plan's own `<action>` instructions) plus all 4 display types + 5 slice interfaces + the 13-signature actions interface totals 155 lines.
- **Fix:** No code was removed to force compliance — splitting the actions interface or display types into a second file would violate STYLE_GUIDE.md's "types co-located per unit" convention and create exactly the kind of unnecessary file-splitting the plan warns against. Documented here per the plan's explicit deviation-acceptance clause instead.
- **Files modified:** `packages/frontend/src/lib/gamePlay/types.ts`
- **Verification:** `wc -l` confirms 155 lines; `npm run typecheck` passes; all required exports present.
- **Committed in:** `7d8d5df` (Task 1 commit)

---

**Total deviations:** 1 documented (plan-anticipated, not a rule violation)
**Impact on plan:** None — the plan explicitly scoped this outcome as acceptable and instructed documentation over forced compliance. No scope creep, no unplanned architecture change.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

`lib/gamePlay/types.ts` is committed and typecheck-clean. Plans 04-03 (live/plays/ui contexts) and 04-04 (static/actions context + engine) can import `GameStaticState`, `GameLiveState`, `GamePlaysState`, `GameUiState`, and `GameActionsValue` directly with zero exploration of the monolith. The 7 existing display-type consumers (`TeamInfo`, `TacticalPrompt`) will repoint to this file at the atomic cutover (D-01) in a later wave.

---

_Phase: 04-monolithic-context-splitting_
_Completed: 2026-07-18_

## Self-Check: PASSED

- FOUND: `packages/frontend/src/lib/gamePlay/types.ts`
- FOUND: commit `7d8d5df`
