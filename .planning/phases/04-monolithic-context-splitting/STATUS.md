# Phase 4: Monolithic Context Splitting - Status

**Phase:** 04-monolithic-context-splitting
**Status:** 🟡 PLANNED (Ready for Execution)
**Created:** 2026-02-06
**Last Updated:** 2026-02-06

---

## Overview

Split monolithic GamePlay context (3,081 lines) into focused contexts by update frequency. Break down large components into composable pieces following STYLE_GUIDE.md.

**Problem:** All consuming components re-render 12-30 times per minute, even when only using static data like team names.

**Solution:** Split into 5 focused contexts by update frequency using React Context Module Pattern.

---

## Plans Created

### Wave 1: Foundation (2 plans, 100% autonomous)

| Plan | Status | Duration | Autonomous |
|------|--------|----------|------------|
| 04-01-PLAN.md | Pending | 30-45 min | ✅ Yes |
| 04-02-PLAN.md | Pending | 45-60 min | ✅ Yes |

**Wave 1 Focus:** Establish performance baseline and create context factory infrastructure.

### Wave 2: Context Extraction (5 plans, 100% autonomous)

| Plan | Context | Status | Duration | Autonomous |
|------|---------|--------|----------|------------|
| 04-03-PLAN.md | StaticGameContext | Pending | 30-45 min | ✅ Yes |
| 04-04-PLAN.md | GameStateContext | Pending | 30-45 min | ✅ Yes |
| 04-05-PLAN.md | PlayByPlayContext | Pending | 30-45 min | ✅ Yes |
| 04-06-PLAN.md | UIStateContext | Pending | 30-45 min | ✅ Yes |
| 04-07-PLAN.md | ActionsContext | Pending | 45-60 min | ✅ Yes |

**Wave 2 Focus:** Extract all 5 contexts in parallel (can run simultaneously).

### Wave 3: Component Decomposition (1 plan, 100% autonomous)

| Plan | Component | Status | Duration | Autonomous |
|------|-----------|--------|----------|------------|
| 04-08-PLAN.md | LiveGameBroadcast (815 lines) | Pending | 60-90 min | ✅ Yes |

**Wave 3 Focus:** Split LiveGameBroadcast into 5 composable components.

### Wave 4: Integration & Validation (2 plans, 50% autonomous)

| Plan | Focus | Status | Duration | Autonomous |
|------|--------|--------|----------|------------|
| 04-09-PLAN.md | GamePlayProvider integration | Pending | 30-45 min | ✅ Yes |
| 04-10-PLAN.md | Performance validation | Pending | 45-60 min | ⚠️ Human verification |

**Wave 4 Focus:** Compose all contexts and validate performance improvements.

---

## Deliverables Summary

### Contexts (5 new)

1. **StaticGameContext** - Updates once per game
   - `gameId`, `homeTeam`, `awayTeam`, `seasonId`
   - Expected: 95%+ reduction in renders (12-30/min → <1/min)

2. **GameStateContext** - Updates every play
   - `gameState`, `homeStats`, `awayStats`
   - Consumers: ScoreDisplay, PlayByPlayCommentary, DownIndicator

3. **PlayByPlayContext** - Updates every play
   - `plays` array
   - Consumers: PlayByPlayCommentary

4. **UIStateContext** - Updates on interaction
   - `simulationSpeed`, `activeModal`, `openPanel`, `loading`
   - Consumers: GameControls, Modal triggers

5. **ActionsContext** - Stable function references
   - All action functions (startGame, callPlay, etc.)
   - Expected: 100% reduction in unnecessary renders

### Components (6 new)

From LiveGameBroadcast.tsx (815 lines → 5 components):

1. **GameHeader** - Team names, score, clock
2. **GameBoard** - Field visualization, down/distance
3. **GamePanels** - Stats, commentary, play selection
4. **GameControls** - Simulation speed, pause/resume
5. **GameModals** - Play call, timeout, substitution modals
6. **LiveGameBroadcast** - Orchestrator component (delegates to above)

### Infrastructure

- `createContextFactory()` - Context creation helper
- `useContextSelector` hook (optional, add if needed)
- GamePlayProvider - Composed provider wrapping all 5 contexts
- Performance tracking utilities

---

## Expected Performance Improvements

| Component | Before | After | Improvement |
|-----------|--------|-------|-------------|
| GameHeader | 12-30 renders/min | <1 render/min | **95%+ reduction** |
| Components using actions | 12-30 renders/min | 0 renders/min | **100% reduction** |
| Overall application | 12-30 renders/min | 5-10 renders/min | **40-60% reduction** |

---

## Success Criteria

- [ ] All components max 200 lines (STYLE_GUIDE.md compliance)
- [ ] Contexts split by update frequency, not just domain
- [ ] Performance metrics show no regression (profiler comparison)
- [ ] All context values memoized with `useMemo`
- [ ] All action functions stable with `useCallback`
- [ ] No barrel re-exports (STYLE_GUIDE.md requirement)
- [ ] Component tests pass for all new components
- [ ] Integration tests pass for GamePlayProvider
- [ ] Performance validation shows 40%+ reduction in renders

---

## Execution Strategy

### Recommended Command

```bash
/gsd:execute-phase 04-monolithic-context-splitting
```

### Execution Flow

1. **Wave 1** (parallel): `04-01` + `04-02`
   - Establish baseline metrics
   - Create context factory

2. **Wave 2** (parallel): `04-03` + `04-04` + `04-05` + `04-06` + `04-07`
   - Extract all 5 contexts simultaneously
   - Each context is independent

3. **Wave 3** (sequential): `04-08`
   - Split LiveGameBroadcast component
   - Depends on contexts being available

4. **Wave 4** (sequential): `04-09` → `04-10`
   - Integrate all contexts into GamePlayProvider
   - Validate performance improvements

**Total estimated duration:** 8-12 hours (with parallel wave execution)

---

## Research & Planning

- ✅ **Research complete:** `.planning/phases/04-monolithic-context-splitting/04-RESEARCH.md`
  - Current state analyzed (3,081-line context)
  - Standard stack verified (React Context API, 2026 best practices)
  - Implementation patterns documented
  - Pitfalls catalogued with prevention strategies

- ✅ **Planning complete:** 10 plans in 4 waves
  - All plans follow GSD template
  - Atomic execution (independent plans)
  - Autonomous execution (90% fully autonomous, 10% human verification)

---

## Dependencies

- **Blocked by:** Phase 3 (Simulation Engine) ✅ COMPLETE
  - Frontend depends on stable simulation API

- **Blocks:** Phase 5 (Final Polish)
  - UI layer must be decoupled before final cleanup

---

## Files to Monitor

### Core Files (Read + Modify)
- `packages/frontend/src/lib/gamePlay.tsx` - Current monolithic context
- `packages/frontend/src/components/game/LiveGameBroadcast.tsx` - Large component to split

### New Files (Create)
- `packages/frontend/src/lib/contexts/createContextFactory.ts`
- `packages/frontend/src/lib/contexts/staticGame/StaticGameContext.tsx`
- `packages/frontend/src/lib/contexts/gameState/GameStateContext.tsx`
- `packages/frontend/src/lib/contexts/playByPlay/PlayByPlayContext.tsx`
- `packages/frontend/src/lib/contexts/uiState/UIStateContext.tsx`
- `packages/frontend/src/lib/contexts/actions/ActionsContext.tsx`
- `packages/frontend/src/lib/contexts/GamePlayProvider.tsx`
- `packages/frontend/src/components/game/GameHeader/index.tsx`
- `packages/frontend/src/components/game/GameBoard/index.tsx`
- `packages/frontend/src/components/game/GamePanels/index.tsx`
- `packages/frontend/src/components/game/GameControls/index.tsx`
- `packages/frontend/src/components/game/GameModals/index.tsx`

### Test Files (Create)
- Context test files (co-located with contexts)
- Component test files (co-located with components)
- Integration tests for GamePlayProvider

---

## Notes

- **No barrel re-exports** - Follow STYLE_GUIDE.md strictly
- **Co-located tests** - Tests in same directory as implementation
- **Memoization required** - All context values with `useMemo`
- **Stable references** - All functions with `useCallback`
- **Performance baseline** - Must measure before refactoring
- **Human verification** - Plan 04-10 requires manual profiler check
