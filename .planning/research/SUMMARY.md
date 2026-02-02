# Project Research Summary

**Project:** Endzone Simulator Refactor
**Domain:** Brownfield TypeScript/React Codebase Refactoring
**Researched:** 2026-02-02
**Confidence:** HIGH

## Executive Summary

Endzone Simulator is a brownfield monorepo refactoring project requiring systematic decomposition of monolithic files (3,000+ lines) into maintainable, testable modules while keeping the application continuously playable. Research indicates the most successful approach is incremental refactoring using established patterns: Strangler Fig for gradual replacement, Branch by Abstraction for safe large-scale changes, and Repository + Service Layer for backend decoupling. Big bang rewrites have well-documented failure rates, including company-killing outcomes.

The recommended approach prioritizes test coverage before refactoring fragile logic (especially the scoring system, which has recurring bugs), followed by extracting services from bloated controllers, splitting monolithic React contexts by update frequency (not just domain), and enforcing architectural boundaries with ESLint rules. Critical risks include performance regression from context splitting, tight coupling through implicit dependencies, and type safety erosion during refactoring pressure. These are mitigated by performance profiling with React DevTools, dependency enforcement tools, and strict TypeScript rules that track and reduce `any` usage.

## Key Findings

### Recommended Stack

**Keep existing stack** — it's modern and well-suited for refactoring. React 18, Vite 6, TypeScript 5.3, Express.js, Drizzle ORM, and Zod provide a solid foundation. The research emphasizes **adding refactoring tools** rather than replacing frameworks.

**Core refactoring additions:**

- **ts-morph** — AST-based transformations; proven at 150k LOC scale; enables safe, automated code manipulation
- **dependency-cruiser** — Enforces dependency rules and prevents circular dependencies; critical for maintaining boundaries during refactoring
- **madge** — Visualizes dependency graphs; identifies coupling issues before refactoring
- **ESLint 9 (flat config)** — Modern linting with type-aware rules; catches bugs during refactoring that traditional linters miss
- **Vitest + React Testing Library** — Already installed; focus on increasing coverage to 60%+ before major refactors

### Expected Features

**Must have (refactoring safety):**

- **Test Coverage Baseline** — Cannot refactor safely without regression detection; prevents breaking existing functionality
- **Gradual Migration Strategy** — Strangler Fig pattern; incrementally replace while keeping system functional
- **Type Safety Enforcement** — Eliminate `any` types (current: 10+ instances); strict tsconfig prevents runtime errors
- **Incremental Commits** — Small atomic commits; each step independently revertable
- **Build System Integrity** — Shared package hot-reload must work; cannot break development workflow

**Should have (refactoring accelerators):**

- **Automated Refactoring Tools** — Reduces 2-year migration to 4 months (Salesforce case study); essential for 3,074-line gamePlay.tsx
- **SOLID Principles Implementation** — Addresses monolithic components; separates senior development quality
- **Component Composition Patterns** — Breaks down large files into composable pieces; React's most powerful complexity management tool
- **Repository + Service Layer** — Abstracts data access; improves testability; enables database swaps

**Defer (v2+):**

- **AI-Assisted Code Analysis** — Maps implicit dependencies in legacy code; defer until budget allows and complexity warrants
- **Module Federation** — Independently deployable chunks; defer until team size >5

### Architecture Approach

The research recommends **bottom-up refactoring** following dependency order: simulation engine (pure functions) → repositories (data access) → services (business logic) → controllers (HTTP layer) → frontend contexts (UI layer). This approach minimizes dependencies at each stage and allows continuous deployment.

**Major components:**

1. **Context Providers (split by update frequency)** — Static/rarely-changing data separate from high-frequency updates; prevents unnecessary re-renders
2. **Service Layer** — Business logic extracted from controllers; orchestrates operations; max 150 lines per service
3. **Repository Pattern** — Data access abstraction; interface + implementation; enables testing and database swaps
4. **Simulation Engine** — Core game logic decoupled from Express; pure functions/classes; independently testable
5. **Architectural Boundaries** — ESLint rules enforcing layer separation; prevents implicit dependencies

### Critical Pitfalls

1. **Big Bang Context Splitting Without Performance Testing** — Splitting monolithic context without profiling causes cascading re-renders worse than original. Prevention: Profile with React DevTools before splitting; split by update frequency not domain; memoize context values.

2. **Tight Coupling Through Implicit Dependencies** — Hidden imports between modules create circular dependencies and unexpected breaks. Prevention: Enforce boundaries with `import/no-restricted-paths`; establish clear layers (UI → Services → Data); audit imports with `madge`.

3. **The "Can't Stop the Business" Trap** — Refactoring while old system evolves creates dual-system maintenance nightmare. Prevention: Incremental refactoring only; never maintain two systems; Strangler Fig pattern; timebox phases to deliver value.

4. **Refactoring Without Test Coverage on Fragile Logic** — Scoring bugs (3+ recent fixes) will reappear without comprehensive tests. Prevention: Test BEFORE refactoring; characterization tests capture current behavior; property-based testing for invariants.

5. **Losing Type Safety During Refactor** — Pressure leads to more `any`, `@ts-ignore`, and type assertions. Prevention: Use `unknown` instead of `any`; track `any` count; aim for zero; enable strict TypeScript flags.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Test Safety Net & Foundation

**Rationale:** Must establish regression detection before any refactoring (PITFALLS.md: "Refactoring Without Test Coverage on Fragile Logic"). Scoring system has recurring bugs; tests prevent re-introduction. Also sets up refactoring tooling and architectural boundaries.

**Delivers:**

- Comprehensive test suite for scoring logic (characterization tests, property-based tests)
- Refactoring tools installed (ts-morph, dependency-cruiser, madge)
- ESLint boundaries configured (no barrel re-exports, layer separation)
- Dependency graph analysis identifying circular deps
- ADR (Architecture Decision Record) documenting refactoring approach

**Addresses:**

- Test Coverage Baseline (FEATURES.md — table stakes)
- Type Safety Enforcement foundation (FEATURES.md — table stakes)
- Build System Integrity verification (FEATURES.md — table stakes)

**Avoids:**

- Refactoring fragile logic without tests (PITFALLS.md #4)
- Tight coupling through implicit dependencies (PITFALLS.md #2)

### Phase 2: Backend Service Layer Extraction

**Rationale:** Bottom-up refactoring: extract services before controllers (ARCHITECTURE.md). Services have fewer dependencies than controllers; business logic shouldn't depend on HTTP layer. Schedule controller (2,617 lines) is priority target.

**Delivers:**

- Repository interfaces for all entities (Player, Team, Game, Schedule)
- Drizzle-based repository implementations
- Services extracted from bloated controllers:
  - ScheduleGeneratorService (schedule generation logic)
  - StandingsCalculatorService (standings calculation)
  - BackgroundGameSimulationService (2,603 lines → split into focused services)
- Controllers updated to thin HTTP layer
- Integration tests for service orchestration

**Uses:**

- ts-morph for automated type-safe transformations (STACK.md)
- Repository + Service Layer pattern (ARCHITECTURE.md)

**Implements:**

- Repository + Service Layer pattern (FEATURES.md — should have)
- SOLID principles (Single Responsibility) (FEATURES.md — should have)

**Avoids:**

- Controllers directly accessing database (ARCHITECTURE.md — anti-pattern)
- God Objects (ARCHITECTURE.md — anti-pattern)

### Phase 3: Simulation Engine Decoupling

**Rationale:** Simulation engine is purest logic layer; extracting it first enables independent testing. Dependencies: playGenerator (1,652 lines), matchEngine (1,457 lines), GameState (1,167 lines). Must fix scoring bugs during this phase.

**Delivers:**

- Dependency injection for simulation components (factory functions, not direct instantiation)
- Position-specific logic extracted from playGenerator:
  - runPlay/index.ts (run logic)
  - passPlay/index.ts (pass logic)
  - fieldGoal/index.ts (field goals)
  - punt/index.ts (punting)
- GameState types separated from logic
- Comprehensive tests for scoring calculations
- Property-based tests (fast-check) for invariants (OVR 1-100, scores >= 0)

**Uses:**

- Repository layer (Phase 2) for data access
- Test suite (Phase 1) for regression prevention

**Implements:**

- Automated Refactoring Tools for large-scale changes (FEATURES.md — should have)
- SOLID principles (Single Responsibility, Dependency Injection)

**Avoids:**

- Refactoring fragile logic without tests (PITFALLS.md #4)
- Tight coupling in simulation engine (ARCHITECTURE.md — anti-pattern)

### Phase 4: Monolithic Context Splitting

**Rationale:** Frontend is last layer (bottom-up approach). GamePlay context (3,074 lines) must be split carefully to avoid performance regression. Split by update frequency, not just domain (PITFALLS.md #1).

**Delivers:**

- Context split by update frequency:
  - GameSelectionContext (rarely changing: selected team, season)
  - GameStatsContext (moderate: game stats, player stats)
  - GameStateContext (high: game state updates every play)
  - GamePlaysContext (high: play array updates every play)
  - GameUIContext (separate: simulation speed, modals, panels)
- Context factory for consistent provider API
- Performance profiling with React DevTools Profiler
- Component extraction following STYLE_GUIDE.md (max 200 lines)
- Memoization of context values

**Uses:**

- Test suite (Phase 1) for regression prevention
- Service layer (Phase 2) for backend data access

**Implements:**

- Component Composition Patterns (FEATURES.md — should have)
- SOLID principles (Single Responsibility)
- Developer Experience preservation (FEATURES.md — should have)

**Avoids:**

- Big bang context splitting without performance testing (PITFALLS.md #1)
- Monolithic Context Provider anti-pattern (ARCHITECTURE.md)

### Phase 5: Type Safety & Cleanup

**Rationale:** Final polish to eliminate technical debt. Now that structure is solid, focus on type safety and code quality.

**Delivers:**

- `any` types reduced to zero (current: 10+ instances)
- All console.log instances replaced with structured logging (current: 431)
- Strict TypeScript flags enabled (noUncheckedIndexedAccess, exactOptionalPropertyTypes)
- Discriminated unions for domain modeling (game state, play types, down/distance)
- Dead code removed (ts-prune audit)
- ADR completed for refactoring approach

**Uses:**

- ESLint 9 flat config with type-aware rules (STACK.md)
- Zod validation at API boundaries

**Implements:**

- Type Safety Enforcement (FEATURES.md — table stakes)
- SOLID principles (completed)

**Avoids:**

- Losing type safety during refactor (PITFALLS.md #5)
- Generic types instead of discriminated unions (PITFALLS.md #8)
- Console log noise (PITFALLS.md #11)

### Phase Ordering Rationale

**Bottom-up dependency order:**

1. **Test foundation first** — Cannot safely refactor without regression detection (PITFALLS.md #4)
2. **Backend before frontend** — Services have fewer dependencies; changes propagate up, not down (ARCHITECTURE.md)
3. **Simulation engine before contexts** — Pure logic easier to test; frontend depends on backend stability
4. **Type safety last** — Easier to maintain types once structure is solid; less "type fatigue" during structural changes

**Grouping by architecture:**

- **Phases 2-3** — Backend refactoring (services → simulation)
- **Phase 4** — Frontend refactoring (contexts, components)
- **Phase 5** — Cross-cutting concerns (types, logging, cleanup)

**Pitfall avoidance:**

- **Phase 1** prevents PITFALLS.md #2 (tight coupling) and #4 (fragile logic without tests)
- **Phase 4** prevents PITFALLS.md #1 (performance regression from context splitting)
- **All phases** prevent PITFALLS.md #3 ("can't stop the business" trap) by keeping game playable

### Research Flags

**Phases likely needing deeper research during planning:**

- **Phase 2 (Service Layer Extraction):** Complex integration with existing controllers; needs specific research on how to handle controller → service migration without breaking frontend API contracts
- **Phase 3 (Simulation Engine Decoupling):** Scoring logic is complex and has recurring bugs; needs `/gsd:research-phase` to fully understand scoring algorithm and invariants before refactoring

**Phases with standard patterns (skip research-phase):**

- **Phase 1 (Test Foundation):** Well-documented testing patterns (Vitest, React Testing Library, property-based testing)
- **Phase 4 (Context Splitting):** React Context optimization patterns are well-established (update frequency splitting, memoization)
- **Phase 5 (Type Safety):** TypeScript strict mode and type safety patterns are standard practice

## Confidence Assessment

| Area         | Confidence | Notes                                                                                                                                            |
| ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Stack        | HIGH       | Existing stack verified as modern; refactoring tools backed by official docs and case studies (ts-morph: 150k LOC proven)                        |
| Features     | HIGH       | Table stakes established by industry consensus; differentiators backed by 2025-2026 case studies (Salesforce AI refactoring: 2 years → 4 months) |
| Architecture | HIGH       | Patterns from authoritative sources (Martin Fowler, AWS Prescriptive Guidance); React context patterns from 2025 implementation guides           |
| Pitfalls     | HIGH       | Real-world experience from 250K-1M LOC codebases; documented failures (Steve Blank: "rewrite killed our company")                                |

**Overall confidence:** HIGH

All research areas verified with multiple sources. Official documentation, recent case studies (2025-2026), and real-world experience from large-scale codebase refactoring provide strong foundation for roadmap decisions.

### Gaps to Address

- **Scoring algorithm invariants:** Need to identify all scoring rules before refactoring (Phase 3). Handle by: `/gsd:research-phase` for scoring system before Phase 3 starts; document current behavior in tests (characterization tests)
- **Performance baseline for context splitting:** Need to measure current re-render performance before splitting (Phase 4). Handle by: Run React DevTools Profiler on current monolithic context during Phase 1; establish baseline metrics
- **Service layer migration strategy:** Need detailed approach for controller → service migration without breaking frontend. Handle by: `/gsd:research-phase` during Phase 2 planning; create ADR documenting migration approach

## Sources

### Primary (HIGH confidence)

- ts-morph GitHub — AST-based refactoring capabilities
- Vitest Documentation — Vite-native testing approach
- Martin Fowler — Branch By Abstraction pattern
- AWS Prescriptive Guidance — Strangler Fig pattern
- React Context optimization guides (2025) — Context splitting by update frequency
- Salesforce Engineering — AI-driven refactoring case study (2 years → 4 months)
- Steve Blank — "Startup Suicide: Rewriting the Code" (rewrite failure documented)

### Secondary (MEDIUM confidence)

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) — 250K-1M LOC experience
- [How to Handle React Context Performance Issues](https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view) — 2026 context performance patterns
- [Refactoring 150k lines of code using ts-morph](https://blog.zwave-js.io/2025/03/06/ts-morph-to-the-rescue/) — Mar 6, 2025 case study
- SOLID Principles for TypeScript & React (2025) — Implementation guides
- Repository + Service Layer refactoring guides (2025) — Backend decoupling patterns

### Tertiary (LOW confidence)

- Moderne AI — Enterprise-scale refactoring (not cost-effective for single project)
- Various Reddit discussions — Community opinions only (not verified)
- [You can't stop the business, or why rewrites fail](https://swizec.com/blog/you-can-t-stop-the-business-or-why-rewrites-fail/) — Common pattern but not authoritative source

### Project-Specific (HIGH confidence)

- `/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/.planning/codebase/CONCERNS.md` — Direct observation of anti-patterns
- `/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/docs/STYLE_GUIDE.md` — Project coding standards
- Git history — Recent scoring bug fixes (3+ commits: "Fix scoring low")

---

_Research completed: 2026-02-02_
_Ready for roadmap: yes_
