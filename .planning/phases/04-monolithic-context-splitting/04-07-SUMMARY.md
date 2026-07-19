---
phase: 04-monolithic-context-splitting
plan: 07
subsystem: frontend
tags: [react, context, atomic-cutover, vitest]

requires:
  - phase: 04-05
    provides: 'Composing GamePlayProvider with per-slice memoization'
  - phase: 04-06
    provides: 'Slimmed orchestrator with the single useGamePlay call site isolated in useLiveGameBroadcast'
provides:
  - 'Live game screen runs entirely on the 5 split contexts'
  - 'lib/gamePlay.tsx (3,137 lines) deleted — no monolith, no shim, no barrel'
  - 'useGameSlices: flattens the five slices back to the pre-split shape for the container hook'
  - 'liveGameBroadcast.test.tsx — first-ever orchestrator test (7 tests)'
affects: [04-08]

tech-stack:
  added: []
  patterns:
    - 'useGameSlices flatten seam: the orchestrator subscribes to all five slices today; leaf components migrate to single-slice hooks incrementally later'

key-files:
  created:
    - packages/frontend/src/hooks/useLiveGameBroadcast/useGameSlices.ts
    - packages/frontend/src/components/liveGameUi/liveGameBroadcast.test.tsx
  modified:
    - packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts
    - packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx
  deleted:
    - packages/frontend/src/lib/gamePlay.tsx

key-decisions:
  - 'Flip executed in useLiveGameBroadcast.ts (via a new useGameSlices hook), not in the component — 04-06 moved the single context read there after this plan was written.'
  - "20 type-only consumers repointed, not the plan's 7 — 04-06 created 13 more importers after the plan was authored."

patterns-established:
  - 'Slice-flatten seam for incremental migration: new leaf components should prefer their own single-slice hook over the flattened object'

requirements-completed: [REQ-007, REQ-009]

duration: ~30min
completed: 2026-07-19
---

# Phase 4: Monolithic Context Splitting Summary (Plan 07 — Atomic Cutover)

**The 3,137-line monolithic `gamePlay.tsx` is deleted; the live game screen runs entirely on the five split contexts, with the orchestrator gaining its first-ever test.**

## Performance

- **Duration:** ~30 min (executed inline by the orchestrator — worktree isolation was skipped deliberately after two prior agents arrived on stale bases; this plan deletes a file, so wrong-base execution was unacceptable)
- **Tasks:** 3
- **Files:** 2 created, 22 modified, 1 deleted (-3,140 lines net in the flip commit)

## Accomplishments

- All bare `@/lib/gamePlay` imports eliminated — `grep -rn "from '@/lib/gamePlay'"` returns zero matches
- `useLiveGameBroadcast` reads the five slice hooks via a new `useGameSlices` flatten (41 lines)
- `liveGameBroadcast.tsx` wraps in the composing `GamePlayProvider` from `@/lib/gamePlay/gamePlayProvider`
- Monolith deleted; typecheck clean; **625 tests across 40 files green**
- First orchestrator test: 7 assertions covering render, header/LIVE badge, slice-data flow to `ScoreDisplay`, `initializeGame` from the actions slice, error state, and the ceremony placeholder — no render-count assertions per D-03

## Task Commits

1. **Task 1: Repoint type-only consumers** — `e72cbed` (refactor) — 20 files
2. **Task 2: Flip to split contexts + delete monolith** — `407b5eb` (refactor)
3. **Task 3: Orchestrator test** — `b2c58f8` (test)

## Decisions Made

- **`useGameSlices` flatten instead of five inline hook calls in the container.** The container hook legitimately consumes fields from every slice, so it subscribes to all five either way; flattening restores the exact pre-split shape so the rest of `useLiveGameBroadcast` is untouched, and keeps the hook under its 100-line limit. The re-render win is realized by future single-slice consumers; the seam makes that migration incremental. Documented in the hook's header comment.
- **Executed inline, not via subagent.** Two prior wave agents (04-04, 04-05) reported worktrees arriving on stale base `de80ff1`. The guard caught it both times, but this plan deletes the monolith against the current consumer set — a stale-base miss would be destructive. The user chose inline execution.

## Deviations from Plan

**1. [Plan staleness] 20 type-only consumers repointed, not 7.** The plan's Task 1 lists 7 files, quoting 04-PATTERNS.md from before 04-06 executed. 04-06's decomposition created 13 additional importers (new components/hooks + their tests, plus a tracked `.backup` file). All were repointed; the plan's per-file verify passes for its 7 and the stronger criterion (zero bare imports anywhere) also passes.

**2. [Plan staleness] The hook flip happened in `useLiveGameBroadcast.ts`, not `liveGameBroadcast.tsx`.** The plan's Task 2 describes replacing the `useGamePlay()` destructure inside `LiveGameBroadcastInner`, but 04-06 (which ran after this plan was written) moved that call into the container hook. The component only needed its `GamePlayProvider` import repointed. The plan's acceptance greps for the five hook names in `liveGameBroadcast.tsx` fail literally for this reason; the equivalent property holds one hop away in `useGameSlices.ts`, which the orchestrator reaches via `useLiveGameBroadcast`. All other Task 2 gates pass exactly as written (monolith gone, zero bare imports, suite green).

**3. [Test-data fix] `ScoreDisplay` requires `homeByQuarter`/`awayByQuarter`.** The initial mock `gameState` omitted the by-quarter arrays and 6 of 7 tests crashed inside `ScoreDisplay`. Added the arrays. (Real failure observed first, then fixed — not a speculative guard.)

## Issues Encountered

None beyond the deviations above. The cutover compiled and passed the full suite on the first run after the flip.

## Next Phase Readiness

Phase 4's build work is done. Remaining: **04-08**, the manual React DevTools Profiler validation against 04-BASELINE.md (~53–61 renders/min lockstep). Note for that validation: because `LiveGameBroadcastInner` still subscribes to all five slices via the flatten, the headline win to look for is in the _provider/context layer_ (static/actions references stable across plays — already proven by 04-05's identity tests) and in any future single-slice consumers; the orchestrator itself still re-renders per play by design until leaf components migrate off prop-drilling.

---

_Phase: 04-monolithic-context-splitting_
_Completed: 2026-07-19_
