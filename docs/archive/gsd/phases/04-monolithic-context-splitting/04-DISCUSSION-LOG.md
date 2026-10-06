# Phase 4: Monolithic Context Splitting - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-18
**Phase:** 04-monolithic-context-splitting
**Areas discussed:** Migration Strategy, Component Decomposition Scope, Performance Validation

---

## Migration Strategy

| Option              | Description                                                                                                                                            | Selected |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Atomic cutover      | Build all 5 contexts, then replace gamePlay.tsx and its one consumer in one coordinated change. Simpler, fewer moving parts, matches low blast radius. | ✓        |
| Gradual coexistence | Old and new contexts run side-by-side; migrate incrementally; remove old context last. More overhead, useful for longer production soak.               |          |

**User's choice:** Atomic cutover
**Notes:** Only one consumer (`liveGameBroadcast.tsx`) exists today, so the risk of a coordinated one-shot swap is low.

---

## Component Decomposition Scope

| Option                               | Description                                                                                                                                                                                | Selected |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| Build on what exists                 | Keep the existing extracted components as-is (scoreDisplay, fieldVisualization, weekScoreboard, tacticalPrompts, 3 modals), only decompose what's still left inside liveGameBroadcast.tsx. | ✓        |
| Re-architect fully per original plan | Follow the original GameHeader/GameBoard/GamePanels/GameControls/GameModals grouping from the Feb plan, even restructuring already-extracted pieces.                                       |          |

**User's choice:** Build on what exists
**Notes:** Since Feb, organic extraction already produced camelCase-compliant components outside this phase's plans. Re-architecting them would be unnecessary churn.

---

## Performance Validation

| Option                                   | Description                                                                                                                             | Selected |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Keep manual profiler check (Recommended) | User runs React DevTools Profiler themselves post-implementation, comparing before/after render counts, as originally planned in 04-10. | ✓        |
| Automated render-count tests instead     | Add test assertions counting renders per context via a render-tracking hook, runs in CI without manual profiling.                       |          |
| Both                                     | Automated tests as a fast regression guard, plus manual profiler pass as final sign-off.                                                |          |

**User's choice:** Keep manual profiler check (Recommended)
**Notes:** No automated render-count testing was requested.

---

## Claude's Discretion

- Internal bucketing of newer state fields (`ceremonyPhase`, `coinTossResult`, `kickoffResult`, `backgroundGames`, `currentWeek`, `aiDecisionMaker`, `isSimulatingInstantly`, `pendingTacticalDecision`) across the 5 split contexts — to be driven by empirical baseline profiling (Wave 1), not manual guesswork.
- Exact internal shape/naming of the context factory and hook names, within STYLE_GUIDE.md constraints.

## Deferred Ideas

None — discussion stayed within phase scope.
