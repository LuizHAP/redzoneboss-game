# ADR-001: Refactoring Approach

**Status:** Accepted
**Date:** 2026-02-02
**Context:** Endzone Simulator Refactoring Project
**Authors:** GSD Planning Phase

## Context

Endzone Simulator has accumulated significant technical debt:

- 10 files 4-17x over STYLE_GUIDE.md limits (gamePlay.tsx: 3,074 lines)
- Recurring scoring bugs (3+ recent fix attempts: aed59e5, f518dff, f983ff4)
- 431 console.log instances, 10+ `any` types
- Monolithic contexts and bloated controllers

Big bang rewrites have high failure rates and risk domain knowledge loss. We need a gradual approach that keeps the game playable throughout.

## Decision

We will use a **Strangler Fig pattern** with **bottom-up refactoring**:

### Phase Ordering (Bottom-Up)

1. **Phase 1: Test Safety Net & Foundation** - Tests before refactoring fragile logic
2. **Phase 2: Service Layer Extraction** - Backend business logic from controllers
3. **Phase 3: Simulation Engine Decoupling** - Apply SOLID to simulation
4. **Phase 4: Monolithic Context Splitting** - Frontend context by update frequency
5. **Phase 5: Type Safety & Cleanup** - Eliminate `any` types, structured logging

### Refactoring Principles

1. **Test First** - Characterization tests before touching fragile code (especially scoring)
2. **Atomic Commits** - Each commit is independently revertable
3. **Gradual Migration** - New code alongside old, routing around legacy incrementally
4. **No Breaking Changes** - Game remains playable throughout

### Commit Strategy

Each refactoring step follows this pattern:

```bash
# 1. Write characterization tests (if none exist)
git commit -m "test: add characterization tests for [feature]"

# 2. Make small, atomic change
git commit -m "refactor([scope]): extract [function] from [file]"

# 3. Update imports/references
git commit -m "refactor([scope]): update imports to use [new location]"

# 4. Delete old code (when all references updated)
git commit -m "refactor([scope]): remove deprecated [old code]"
```

### Risk Mitigation

**Scoring Logic (High Risk):**

- Comprehensive tests BEFORE touching code (Phase 1)
- Property-based tests for invariants (scores >= 0, OVR 1-100)
- Git bisect ready if bugs introduced
- Fallback: Revert immediately if scoring breaks

**Context Splitting (Medium Risk):**

- React DevTools Profiler baseline BEFORE splitting
- Validate no performance regression AFTER
- Fallback: Revert to monolithic context

**Service Layer (Medium Risk):**

- Integration tests verify API compatibility
- Keep old controller code until all tests pass
- Fallback: Route back to controller

## Consequences

**Positive:**

- Game remains playable during refactoring
- Each commit is revertable (low risk)
- Tests prevent regression of known bugs
- Gradual progress visible after each phase
- Knowledge retained through incremental changes

**Negative:**

- Slower than big bang rewrite (by design)
- Requires discipline to keep commits atomic
- Some temporary code duplication during migration
- More git commits than wholesale changes

**Neutral:**

- Tech stack unchanged (user constraint)
- Existing patterns maintained where they work
- New patterns introduced incrementally

## Alternatives Considered

**Big Bang Rewrite:**

- Rejected: High failure rate, loses domain knowledge, gameplay broken for extended period

**Frontend-First Refactoring:**

- Rejected: Frontend depends on backend stability; backend changes would break frontend

**Feature-Freeze Refactoring:**

- Rejected: User wants steady progress; game must remain playable

## References

- [.planning/ROADMAP.md](../ROADMAP.md): Phase breakdown and dependencies
- [.planning/codebase/CONCERNS.md](../codebase/CONCERNS.md): Technical debt analysis
- [.planning/research/ARCHITECTURE.md](../research/ARCHITECTURE.md): Strangler Fig and Repository patterns
- [.planning/research/PITFALLS.md](../research/PITFALLS.md): Common refactoring pitfalls
- [/docs/STYLE_GUIDE.md](../../../docs/STYLE_GUIDE.md): Target architecture

## Implementation Notes

- User manages servers manually (CLAUDE.md)
- Shared package hot-reload required for productivity
- All phases timeboxed to 1-2 weeks
- Progress tracked in .planning/phases/\*/SUMMARY.md

---

**Next Phase:** Phase 1 execution (Test Safety Net & Foundation)
