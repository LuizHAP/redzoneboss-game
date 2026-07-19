---
phase: 04-monolithic-context-splitting
plan: 03
subsystem: frontend-state
tags: [react-context, memoization, refactor, gamePlay]
requires:
  - packages/frontend/src/lib/gamePlay/types.ts (04-02)
provides:
  - packages/frontend/src/lib/gamePlay/createContextFactory.tsx
  - packages/frontend/src/lib/gamePlay/gameStaticContext.tsx
  - packages/frontend/src/lib/gamePlay/gameLiveStateContext.tsx
  - packages/frontend/src/lib/gamePlay/gamePlaysContext.tsx
  - packages/frontend/src/lib/gamePlay/gameUiStateContext.tsx
  - packages/frontend/src/lib/gamePlay/gameActionsContext.tsx
affects:
  - 04-05 (gamePlayProvider composes these five providers)
  - 04-07 (consumers migrate onto these five hooks)
  - 04-08 (component decomposition subscribes per slice)
tech-stack:
  added: []
  patterns: [context-module-factory, per-slice-memoization-upstream]
key-files:
  created:
    - packages/frontend/src/lib/gamePlay/createContextFactory.tsx
    - packages/frontend/src/lib/gamePlay/createContextFactory.test.tsx
    - packages/frontend/src/lib/gamePlay/gameStaticContext.tsx
    - packages/frontend/src/lib/gamePlay/gameStaticContext.test.tsx
    - packages/frontend/src/lib/gamePlay/gameLiveStateContext.tsx
    - packages/frontend/src/lib/gamePlay/gamePlaysContext.tsx
    - packages/frontend/src/lib/gamePlay/gameUiStateContext.tsx
    - packages/frontend/src/lib/gamePlay/gameActionsContext.tsx
  modified: []
decisions:
  - Followed the naming/path contract in 04-05/04-07 over the stale 04-03 plan text
  - Providers are pass-through; memoization is owned solely by gamePlayProvider (04-05)
  - Delivered all five slice contexts, not just the static one, since 04-05 requires them
metrics:
  duration: ~25m
  completed: 2026-07-18
---

# Phase 4 Plan 3: gamePlay Slice Contexts Summary

Split-context foundation for `lib/gamePlay.tsx`: one context factory plus five
update-frequency slice contexts (static, live, plays, UI, actions), each typed off
04-02's `types.ts` and ready for 04-05's composing provider.

## What Was Built

**`createContextFactory<T>(name)`** returns `[Provider, useSlice]`:

- Provider is a deliberate pass-through — it does not diff or clone `value`.
- `useSlice()` throws `use<Name> must be used within a GamePlayProvider` when
  called outside its Provider, so consumers get a non-nullable value.
- Sets `Context.displayName`/`Provider.displayName` for DevTools.

**Five slice contexts**, each ~20 lines, each documenting its update frequency:

| Module                     | Exports                                     | Update frequency                |
| -------------------------- | ------------------------------------------- | ------------------------------- |
| `gameStaticContext.tsx`    | `GameStaticProvider`, `useGameStatic`       | once per game (< 1/min)         |
| `gameLiveStateContext.tsx` | `GameLiveStateProvider`, `useGameLiveState` | every play (12-30/min)          |
| `gamePlaysContext.tsx`     | `GamePlaysProvider`, `useGamePlays`         | every play, single consumer     |
| `gameUiStateContext.tsx`   | `GameUiStateProvider`, `useGameUiState`     | interaction / phase transitions |
| `gameActionsContext.tsx`   | `GameActionsProvider`, `useGameActions`     | never (stable refs)             |

## Example Usage

```tsx
import { useGameStatic } from '@/lib/gamePlay/gameStaticContext';

export function GameHeader() {
  const { homeTeam, awayTeam } = useGameStatic();
  return (
    <h1>
      {homeTeam?.abbreviation} vs {awayTeam?.abbreviation}
    </h1>
  );
}
```

This component now re-renders only when static data changes (< 1/min) instead of
on every play, once 04-05 wires the memoized slices and 04-07 completes the cutover.

## Test Results

16 new tests, all passing; full frontend suite **596/596 passing**; `tsc --noEmit`
clean; `eslint src/lib/gamePlay/` clean.

Per CLAUDE.md's meaningful-test policy, the reference-stability assertions were
mutation-verified: changing the Provider to `value={{ ...value }}` failed exactly
the two identity tests with `Object.is equality` errors; reverting restored 16/16.

## Deviations from Plan

The 04-03 plan text is an earlier draft that conflicts with both CLAUDE.md and the
downstream plans (04-05/04-07/04-08). Where they disagreed, CLAUDE.md and the
downstream contract won, since 04-05 consumes these modules by exact name and path.

**1. [Rule 3 - Blocking] Naming and path contract**

- Plan said: `contexts/StaticGameContext.tsx`, exporting `StaticGameProvider` / `useStaticGame`.
- 04-05 line 50 and 04-07 line 64 both specify: `lib/gamePlay/gameStaticContext.tsx`
  exporting `GameStaticProvider` / `useGameStatic`. CLAUDE.md also mandates camelCase
  filenames, which rules out `StaticGameContext.tsx`.
- Built to the downstream contract. Building the plan's names verbatim would have
  broken 04-05 and 04-07 on import.

**2. [Rule 2 - Missing critical functionality] Factory did not exist**

`createContextFactory` was referenced by the plan's `key_links` but no plan in the
phase created it (only 04-RESEARCH.md mentioned it). Created here as Task 1.

**3. [Rule 3 - Blocking] Delivered all five slice contexts**

04-05 states it "nests the five providers (Plan 04-03)" and nothing else in the
phase creates the other four. Shipping only the static context would have left
04-05 unbuildable. Zero overlap with 04-04's files (`useGameEngine.ts`,
`engineActions.ts`, `executePlayAsync.ts`, `aiDecisionMaker.ts`).

**4. [Rule 1 - Design correctness] Replaced the plan's memoization test**

The plan's test asserted that re-rendering the Provider with a _new object literal_
(including a fresh `backgroundGames: []`) must not re-render consumers. That is only
achievable if the Provider deep-compares its value — which contradicts 04-05, where
memoization lives in `gamePlayProvider` via `useMemo`, and contradicts D-03
(04-CONTEXT.md), which explicitly declines automated render-count assertions in favor
of manual profiler validation.

Implementing it would have put a hidden deep-compare in every Provider, masking
missing dependency arrays upstream. Instead the tests assert **object identity**
(`toBe`) — the same mechanism 04-05's acceptance criteria use. No render-counting
component was added.

**5. [Rule 3 - Blocking] Type annotation erased `displayName`**

Annotating the Provider's return as `(props) => ReactElement` dropped `displayName`
from the type (TS2339). Switched to `FC<SliceProviderProps<T>>`.

**6. Test file placement**

Plan specified `__tests__/`. Used co-located `gameStaticContext.test.tsx` per
CLAUDE.md/STYLE_GUIDE and the convention in recent work (`pauseModal.test.tsx`,
`useGameKeyboardShortcuts.test.ts`). Note 04-05 explicitly wants _its_ integration
test in `lib/__tests__/`; that placement is unaffected by this choice.

## Notes for 04-05

- Import each module directly; there is no barrel file.
- Every Provider requires a `value` prop and passes it through untouched, so slice
  reference stability is entirely determined by `gamePlayProvider`'s `useMemo`
  dependency arrays.
- The guard message is `use<Name> must be used within a GamePlayProvider`, matching
  04-05's expected assertion text.

## Known Stubs

None.

## Self-Check: PASSED

All 8 created files verified present on disk; commits `56eb66f`, `543ef7b`,
`d5e1ca6` verified in `git log`.
