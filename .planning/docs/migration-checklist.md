# Migration Compliance Checklist

**Purpose:** Verify REQ-002 (Gradual Migration Strategy) is followed during all refactoring phases.

## Before Each Refactoring Step

- [ ] **Tests exist** - Characterization tests written for fragile code before any changes
- [ ] **Tests pass** - Baseline tests pass on current code
- [ ] **Commit strategy planned** - Each step can be committed independently
- [ ] **Rollback plan documented** - Clear revert path if something breaks

## During Each Refactoring Step

- [ ] **Small, atomic changes** - Each change does one thing only
- [ ] **No breaking changes** - Game remains playable after each commit
- [ ] **Tests updated alongside code** - Tests reflect new behavior immediately
- [ ] **Type safety maintained** - No new `any` types introduced

## After Each Refactoring Step

- [ ] **Atomic commit** - Commit message follows conventional commits format
- [ ] **Tests still pass** - `npm run test` passes after commit
- [ ] **Gameplay verified** - Game is still playable (user verification)
- [ ] **No regression** - Characterization tests still pass

## Strangler Fig Pattern Compliance

- [ ] **New alongside old** - New code exists alongside old during migration
- [ ] **Routing around legacy** - Gradual routing to new implementation
- [ ] **Old code removed last** - Old code only removed when fully replaced
- [ ] **No big bang delete** - Never delete large sections in single commit

## Bottom-Up Refactoring Compliance

- [ ] **Backend before frontend** - Backend services extracted before UI changes
- [ ] **Tests before refactoring** - Test coverage before touching fragile code
- [ ] **Foundation first** - Build system and type safety before feature work

## Per-Phase Verification

### Phase 1: Test Safety Net
- [ ] Characterization tests created before any refactoring
- [ ] 60% coverage threshold achieved
- [ ] No production code modified in test-writing phase

### Phase 2: Service Layer
- [ ] Old controller code kept until all tests pass
- [ ] Services follow SOLID (max 150 lines each)
- [ ] API compatibility maintained (no breaking changes)

### Phase 3: Simulation Engine
- [ ] Factory functions preferred over class instantiation
- [ ] Each component has single responsibility
- [ ] Integration tests verify simulation correctness

### Phase 4: Frontend Refactoring
- [ ] React DevTools Profiler baseline established
- [ ] Context splitting by update frequency only
- [ ] Performance validated after each split

### Phase 5: Type Safety
- [ ] `any` types reduced gradually (warn then error)
- [ ] `@ts-ignore` comments eliminated
- [ ] Type guards used at API boundaries

## Commit Message Format

All refactoring commits must follow:
```
type(scope): description

- What changed
- Why (brief)

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
```

Types: `test`, `refactor`, `feat`, `fix`, `chore`
Scopes: Phase plan IDs (e.g., `01-01`, `02-03`)

## Red Flags (STOP if any occur)

- Tests failing after commit
- Game no longer playable
- Type errors introduced
- Large "delete everything" commits
- Combined refactors in single commit
- Missing rollback plan

---
Use this checklist at the start of each phase and before each commit during execution.
