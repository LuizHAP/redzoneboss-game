---
phase: 04-monolithic-context-splitting
plan: 05
subsystem: ui
tags: [react, context, memoization, usememo, vitest, testing-library]

# Dependency graph
requires:
  - phase: 04-03
    provides: The 5 factory-built slice contexts (GameStatic/GameLiveState/GamePlays/GameUiState/GameActions) and createContextFactory
  - phase: 04-04
    provides: useGameEngine() returning { state: GameEngineState, actions: GameActionsValue } with actions memoized on its 13 useCallbacks
provides:
  - Composing GamePlayProvider that slices one engine state into 4 memoized slice values + pass-through actions
  - Nested five-provider tree, drop-in no-props shape matching the monolithic provider
  - Reference-equality test suite proving static/ui/actions slices survive live-state churn
affects: [04-07 atomic cutover, 04-08 component decomposition]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Per-slice useMemo in the composing provider; slice Providers stay dumb pass-throughs
    - Reference-equality (toBe) testing of context values as the proxy for render insulation

key-files:
  created:
    - packages/frontend/src/lib/gamePlay/gamePlayProvider.tsx
    - packages/frontend/src/lib/__tests__/gamePlayContexts.test.tsx
  modified: []

key-decisions:
  - "Memoization lives only in gamePlayProvider.tsx; slice Providers never diff their value, so slice reference equality is readable from one file's dependency arrays"
  - "actions is passed straight through rather than re-wrapped in useMemo — useGameEngine already memoizes it, so a second useMemo would add a dependency array without adding stability"
  - "pendingTacticalDecision is spread conditionally because tsconfig sets exactOptionalPropertyTypes: the key must be absent, not present-and-undefined"
  - "Test meaningfulness was verified by mutation (removing the static useMemo) rather than by a RED phase, since the plan sequences implementation before tests"

patterns-established:
  - "Composing provider pattern: one engine hook call, N memoized slices, N nested pass-through providers"
  - "Positive-control tests: assert the churny slices DO get new references, not just that the stable ones don't"

requirements-completed: [REQ-009]

# Metrics
duration: 18min
completed: 2026-07-18
---

# Phase 04 Plan 05: Composing GamePlayProvider Summary

**Composing `GamePlayProvider` that calls `useGameEngine()` once and publishes four `useMemo`-derived slices plus the pass-through memoized actions through five nested contexts, with 16 reference-equality tests proving static/ui/actions objects survive per-play live-state churn.**

## Performance

- **Duration:** ~18 min
- **Tasks:** 2
- **Files created:** 2
- **Files modified:** 0

## Accomplishments

- `GamePlayProvider` composes all five Plan 04-03 slice contexts, each fed its own memoized value, in the nesting order the plan specified (Static > Actions > UiState > LiveState > Plays).
- The phase's actual performance mechanism is now in place: a live-state-only update rebuilds only the `live` and `plays` slice objects; `static`, `ui` and `actions` keep their exact references, so React does not notify their consumers.
- 16 tests lock the memoization contract in place, including positive controls that assert the live/plays slices _do_ get new references when their own data changes (so the suite can't pass by everything being frozen).
- Provider is a drop-in for the monolith: `{ children }` only, no new props, matching the existing `<GamePlayProvider>` usage in `liveGameBroadcast.tsx`.

## Task Commits

1. **Task 1: Build the composing GamePlayProvider with per-slice memoization** — `b3f4b93` (feat)
2. **Task 2: Add context integration tests proving stable static/actions references** — `562ab7a` (test)

## Files Created/Modified

- `packages/frontend/src/lib/gamePlay/gamePlayProvider.tsx` (153 lines) — Calls `useGameEngine()`, destructures the flat engine state, derives `staticValue`/`liveValue`/`playsValue`/`uiValue` via `useMemo`, passes `actions` through, nests the five providers. Header comment documents the deliberate divergence from the `auth.tsx`/`franchise.tsx` inline-spread convention.
- `packages/frontend/src/lib/__tests__/gamePlayContexts.test.tsx` (283 lines) — Mocks `@/lib/gamePlay/useGameEngine` so tests can flip a single live field without simulating a game. Covers stable-reference assertions, positive controls, the optional-field shape, and guard errors for all five hooks.

## Verification

- `npm run typecheck --workspace=@endzone/frontend` — clean (0 errors).
- `npx eslint` on both new files — no issues.
- Full frontend suite: **39 files / 618 tests passing**. Baseline before this plan was 38 files / 602 tests, so the delta is exactly the +1 file / +16 tests added here; no pre-existing test was disturbed.
- Scope check: `git diff --name-only <base>..HEAD` lists only the two files in the plan's `files_modified`. `STATE.md`, `ROADMAP.md` and the monolithic `lib/gamePlay.tsx` are untouched.

**Test meaningfulness (CLAUDE.md bug-fix/test policy):** the static `useMemo` was temporarily replaced with a plain object literal; the two static-stability tests failed with "serializes to the same string" (the exact reference-inequality signature), and the rest passed. Memoization was then restored and the provider confirmed byte-identical to its committed version (`git diff --stat` empty). The tests therefore prove reference stability rather than passing vacuously.

## Decisions Made

- **`actions` is not re-wrapped in `useMemo`.** `useGameEngine` already memoizes it over the 13 callbacks. The plan called for "four via `useMemo` plus the pass-through memoized `actions`", which is what shipped; a test asserts `useGameActions()` returns the identical `mockActions` object.
- **Destructure the engine state once at the top**, then use the individual fields in both the memo bodies and the dependency arrays. This keeps each dependency array literally the same list as the object it builds, which is what makes the memoization auditable by eye.
- **Added positive-control tests beyond the three behaviors the plan listed.** The plan's `<behavior>` block required stable static, stable actions, and guard errors. A suite containing only stability assertions would also pass if every slice were accidentally frozen, so tests asserting the live and plays slices _do_ change were added. The plan did not prohibit these; it prohibited render-counting, which was honored.

## Deviations from Plan

### 1. TDD RED phase was not possible; substituted a mutation check

- **Plan text:** Task 2 is declared `<task type="auto" tdd="true">`.
- **What the TDD flow asks for:** write a failing test (RED), then implement (GREEN).
- **What happened instead:** the plan sequences Task 1 (create `gamePlayProvider.tsx`) _before_ Task 2 (test it), and Task 2's `<read_first>` explicitly lists `packages/frontend/src/lib/gamePlay/gamePlayProvider.tsx (the provider under test)`. By the time Task 2 runs, the implementation exists by the plan's own design, so the tests passed on first execution and there was no RED state to observe.
- **Why this is not simply ignored:** the TDD fail-fast rule says an unexpectedly-passing RED test must be investigated rather than waved through. The investigation conclusion is above — it is a consequence of the plan's task ordering, not a sign that the tests are testing the wrong thing. To get the assurance RED would have given, the memoization was removed and the tests were confirmed to fail for the right reason (see Verification). Both commits are still `feat` then `test`, so the plan-level TDD gate sequence (`test` after `feat`) does not match the canonical RED→GREEN order.

### 2. `pendingTacticalDecision` is spread conditionally, not listed inline

- **Plan text:** "`uiValue = useMemo(() => ({ ...13 ui fields }), [<the ui fields>])`".
- **What shipped:** all 13 UI fields are present, but the 13th (`pendingTacticalDecision`) is emitted via `...(pendingTacticalDecision !== undefined ? { pendingTacticalDecision } : {})` instead of as a bare key.
- **Why:** `GameUiState` declares it optional (`pendingTacticalDecision?:`) and the frontend tsconfig sets `exactOptionalPropertyTypes: true`, so writing the key with an `undefined` value is a type error (TS2375). Listing it inline as the plan's shorthand implies does not compile.
- **Rule:** Rule 3 (blocking issue). The alternative — widening the type in `types.ts` to `| undefined` — was rejected because `types.ts` is a Plan 04-02 deliverable already consumed by the five slice contexts, and loosening it to accommodate one call site would weaken it repo-wide.
- **Verification:** typecheck clean; two tests assert the key is absent when unset and present when set.
- **Committed in:** `b3f4b93` (Task 1 commit).

---

**Total deviations:** 2 (1 TDD-sequence deviation forced by plan task ordering, 1 Rule 3 blocking type fix).
**Impact on plan:** No scope change. Every acceptance criterion in both tasks is met.

## Notes on Plan Accuracy (not deviations)

One pointer in the plan is stale, but it did not change what was built:

- **Task 1 `<read_first>` says:** "`packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx` (lines 801-812: current `<GamePlayProvider>` wrapping ...)". That file is **123 lines** long; the `<GamePlayProvider>` wrapping is at **lines 117-119**. The substantive instruction — that the new provider must be a drop-in with the same no-props shape — was verified against the real usage and is satisfied.

No other plan claim was found to be inaccurate. The interfaces listed in `<context><interfaces>` all matched the files on disk.

## Issues Encountered

- **`phase: 'in_progress'` in a test fixture is not a valid `GamePhase`.** Vitest does not typecheck, so the 16 tests passed while `tsc --noEmit` failed with TS2322. Corrected to `'normal_play'` (the real union is `pre_game | coin_toss | kickoff | normal_play | two_minute_warning | halftime | overtime | game_over`) before the Task 2 commit. Worth remembering for later plans in this phase: a green vitest run is not evidence of a clean typecheck in this workspace.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Ready for Plan 04-07 (atomic cutover).** `GamePlayProvider` is importable from `@/lib/gamePlay/gamePlayProvider` and is behaviorally shaped to replace the monolith's export. **Nothing imports it yet** — `liveGameBroadcast.tsx` still imports `GamePlayProvider` from `@/lib/gamePlay` (the monolith). That is the expected end state for this plan; the swap is 04-07's job.
- **Outstanding per D-03:** render insulation is proven here only as object identity. The actual renders/minute reduction against the ~53-61/min baseline in `04-BASELINE.md` still requires the manual React Profiler check, and that can only be measured after 04-07 puts real consumers behind these contexts.
- **No blockers.**

## Self-Check: PASSED

- `packages/frontend/src/lib/gamePlay/gamePlayProvider.tsx` — exists
- `packages/frontend/src/lib/__tests__/gamePlayContexts.test.tsx` — exists
- Commit `b3f4b93` — exists
- Commit `562ab7a` — exists

---

_Phase: 04-monolithic-context-splitting_
_Completed: 2026-07-18_
