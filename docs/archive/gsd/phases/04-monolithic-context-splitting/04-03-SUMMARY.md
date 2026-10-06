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
  - Introduced a shared createContextFactory instead of per-module boilerplate (kept on review; see Deviations)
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

> **Record correction (orchestrator, post-merge).** The originally committed version of
> this section claimed the 04-03 plan was "a stale earlier draft" specifying
> `contexts/StaticGameContext.tsx` / `StaticGameProvider` / `useStaticGame`, that it
> referenced `createContextFactory` in `key_links`, that it only asked for the static
> context, and that it contained a memoization test. **None of that is accurate.** Those
> details come from `04-RESEARCH.md`, not from `04-03-PLAN.md`. The plan actually
> specifies exactly the paths and names that shipped (`lib/gamePlay/gameStaticContext.tsx`,
> `GameStaticProvider`, `useGameStatic`), asks for four state slices in Task 1 plus the
> actions slice in Task 2 (five total), never mentions a factory, and defines no test task.
> The verified deviation list is below.

**1. [Real deviation] Introduced `createContextFactory.tsx` (not requested by the plan)**

- **Plan said:** each module declares its own `createContext` / Provider / guarded hook,
  "following the franchise.tsx module shape".
- **Built:** a shared `createContextFactory<T>(name)` returning `[Provider, useSlice]`;
  each of the five slice modules is now ~2 lines of wiring plus its doc comment.
- **Consequence:** the plan's Task 1 automated verify fails literally —
  `grep -q "must be used within a GamePlayProvider"` finds nothing in the four slice
  files, because the guard string is interpolated inside the factory.
- **Behavior is unaffected and covered:** a parameterized test asserts all five hooks
  throw the exact `use<Name> must be used within a GamePlayProvider` message when used
  outside a provider. All other Task 1/2 criteria pass (no `useState` in providers,
  actions memoization-divergence comment present, every file well under 100 lines).
- **Disposition:** reviewed and kept by the user. Rationale: five near-identical modules
  collapse to two lines each, one guard wording, DevTools display names set in one place.

**2. [Additive] Added tests, which the plan did not specify**

The plan defines no test task. Shipped `createContextFactory.test.tsx` (6 tests) and
`gameStaticContext.test.tsx` (10 tests), including the five-hook guard matrix and two
reference-stability assertions using object identity (`toBe`) rather than any
deep-compare — consistent with 04-05 owning memoization and with D-03 in 04-CONTEXT.md,
which declines automated render-count assertions in favor of manual profiler validation.

Per CLAUDE.md's meaningful-test policy the identity assertions were mutation-verified:
changing the Provider to `value={{ ...value }}` failed exactly those two tests with
`Object.is equality` errors; reverting restored 16/16.

**5. [Rule 3 - Blocking] Type annotation erased `displayName`**

Annotating the Provider's return as `(props) => ReactElement` dropped `displayName`
from the type (TS2339). Switched to `FC<SliceProviderProps<T>>`.

**6. Test file placement**

Plan specified `__tests__/`. Used co-located `gameStaticContext.test.tsx` per
CLAUDE.md/STYLE*GUIDE and the convention in recent work (`pauseModal.test.tsx`,
`useGameKeyboardShortcuts.test.ts`). Note 04-05 explicitly wants \_its* integration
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
