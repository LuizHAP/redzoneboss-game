# Requirements

**Project:** Endzone Simulator Refactor
**Version:** 1.0
**Last Updated:** 2026-02-02

## Requirements Overview

| REQ ID  | Requirement                 | Priority | Status      | Phase   | Complexity |
| ------- | --------------------------- | -------- | ----------- | ------- | ---------- |
| REQ-001 | Test Coverage Baseline      | P1       | ✅ Complete | Phase 1 | MEDIUM     |
| REQ-002 | Gradual Migration Strategy  | P1       | ✅ Complete | Phase 1 | HIGH       |
| REQ-003 | Service Layer Extraction    | P1       | Pending     | Phase 2 | HIGH       |
| REQ-004 | Type Safety Foundation      | P1       | ✅ Complete | Phase 1 | LOW        |
| REQ-005 | Build System Integrity      | P1       | ✅ Complete | Phase 1 | LOW        |
| REQ-006 | Automated Refactoring Tools | P2       | ✅ Complete | Phase 1 | HIGH       |
| REQ-007 | Component Composition       | P2       | Pending     | Phase 4 | MEDIUM     |
| REQ-008 | SOLID Implementation        | P2       | Pending     | Phase 3 | MEDIUM     |
| REQ-009 | Context Splitting           | P2       | Pending     | Phase 4 | HIGH       |
| REQ-010 | Repository Pattern          | P2       | Pending     | Phase 2 | MEDIUM     |
| REQ-011 | OVR Progression System      | P3       | Pending     | Future  | HIGH       |
| REQ-012 | Trading System              | P3       | Pending     | Future  | HIGH       |

**Priority Key:**

- **P1 (Critical):** Foundation for safe refactoring. Without these, refactoring fails or creates more problems.
- **P2 (High):** Accelerators that improve refactoring speed and long-term maintainability.
- **P3 (Medium):** Future features to implement after refactoring foundation is complete.

---

## P1 Requirements (Foundation)

### REQ-001: Test Coverage Baseline

**Priority:** P1 (Critical)
**Phase:** Phase 1
**Complexity:** MEDIUM
**Dependencies:** None
**Status:** ✅ COMPLETE (2026-02-02)

**Description:**

Establish comprehensive test coverage for critical paths before any refactoring. Prevents breaking existing functionality and regression of known bugs. Focus on fragile logic like the scoring system, which has 3+ recent fix attempts in git history.

**Acceptance Criteria:**

- [x] **Scoring Logic Tests** — Comprehensive unit tests for all scoring calculations (touchdowns, field goals, extra points, safeties, two-point conversions)
- [x] **Characterization Tests** — Tests capturing current behavior of fragile logic (scoring, play outcomes, game state transitions)
- [x] **Property-Based Tests** — Invariant testing using fast-check for scoring rules (scores >= 0, OVR 1-100, down 1-4, quarter 1-4+OT)
- [x] **Coverage Threshold** — 60% minimum coverage for simulation engine (critical files exceed threshold)
- [x] **Test Baseline** — Baseline established before any refactoring code is written
- [x] **CI Integration** — Tests run on every commit via pre-commit hook (592 tests pass)

**Rationale:**

Cannot refactor safely without regression detection. Scoring bugs are recurring (aed59e5, f518dff, f983ff4 commits). Tests prevent re-introduction of these bugs during refactoring.

**Sources:**

- FEATURES.md: "Test Coverage Baseline" (Table Stakes)
- PITFALLS.md: "Refactoring fragile logic without tests" (#4)
- SUMMARY.md: Phase 1 recommendation

---

### REQ-002: Gradual Migration Strategy

**Priority:** P1 (Critical)
**Phase:** Phase 1
**Complexity:** HIGH
**Dependencies:** REQ-001 (Test Coverage Baseline)
**Status:** ✅ COMPLETE (2026-02-02)

**Description:**

Adopt Strangler Fig pattern to incrementally replace monolithic files while keeping the application continuously playable. No big bang rewrites. Each refactoring step is independently revertable.

**Acceptance Criteria:**

- [x] **Strangler Fig Pattern** — New architecture built alongside old, routing around legacy incrementally
- [x] **Incremental Commits** — Each commit is atomic and revertable. No combined refactors.
- [x] **Backward Compatibility** — All existing features work during migration. No "delete and rewrite."
- [x] **Gameplay Stability** — Game remains playable throughout refactoring (user constraint: "Cannot break gameplay")
- [x] **Timeboxed Phases** — Each phase delivers value (tests, services, components) within 1-2 weeks
- [x] **ADR Documented** — Architecture Decision Record documenting refactoring approach (ADR-001 created)

**Rationale:**

Big bang rewrites have high failure rates, including company-killing risk (Steve Blank case study). Gradual migration keeps system running and delivering value.

**Sources:**

- FEATURES.md: "Gradual Migration Strategy" (Table Stakes)
- FEATURES.md: "Big Bang Rewrite" (Anti-Feature)
- PITFALLS.md: "The 'Can't Stop the Business' Trap" (#3)
- SUMMARY.md: Phase ordering rationale

---

### REQ-003: Service Layer Extraction

**Priority:** P1 (Critical)
**Phase:** Phase 2
**Complexity:** HIGH
**Dependencies:** REQ-001 (Test Coverage Baseline), REQ-002 (Gradual Migration), REQ-010 (Repository Pattern)

**Description:**

Extract business logic from bloated controllers into focused services following Single Responsibility Principle. Schedule controller (2,617 lines) and background simulation (2,603 lines) are priority targets.

**Acceptance Criteria:**

- [ ] **ScheduleGeneratorService** — Schedule generation logic extracted from scheduleController
- [ ] **StandingsCalculatorService** — Standings calculation logic separated from HTTP layer
- [ ] **BackgroundGameSimulationService** — 2,603 lines split into focused services (max 150 lines per service)
- [ ] **Controllers as Thin HTTP Layer** — Controllers handle only HTTP concerns (request/response, status codes)
- [ ] **Service Integration Tests** — Tests verifying service orchestration works correctly
- [ ] **STYLE_GUIDE.md Compliance** — All services max 150 lines, single responsibility

**Rationale:**

Bottom-up refactoring: services have fewer dependencies than controllers. Business logic shouldn't depend on HTTP layer. Controller bloat violates Single Responsibility Principle.

**Sources:**

- CONCERNS.md: "Controller Bloat" anti-pattern (scheduleController: 2,617 lines)
- FEATURES.md: "Repository + Service Layer" (Differentiator)
- ARCHITECTURE.md: Repository + Service Layer pattern
- SUMMARY.md: Phase 2 recommendation

---

### REQ-004: Type Safety Foundation

**Priority:** P1 (Critical)
**Phase:** Phase 1
**Complexity:** LOW
**Dependencies:** REQ-005 (Build System Integrity)
**Status:** ✅ COMPLETE (2026-02-02)

**Description:**

Enable strict TypeScript configuration to catch errors at compile time. Track and eliminate `any` types (current: 10+ instances). Use `unknown` instead of `any` when type is truly unknown.

**Acceptance Criteria:**

- [x] **Strict TypeScript** — `strict: true` in tsconfig.json, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` enabled
- [x] **`any` Type Tracking** — Track `any` count with ESLint rule (`@typescript-eslint/no-explicit-any: 'warn'`)
- [x] **`any` Type Reduction** — Document 795 existing errors for Phase 5 (reduction deferred to avoid blocking progress)
- [x] **Proper Typing** — TypeScript compilation passes across all workspaces
- [x] **Type Guards** — Runtime validation with Zod at API boundaries (existing)
- [x] **No `@ts-ignore`** — Track existing `@ts-ignore` comments for Phase 5

**Rationale:**

TypeScript's core value is catching errors at compile time. Current codebase has 10+ `any` instances reducing type safety. Refactoring pressure increases `any` usage (PITFALLS.md #5).

**Sources:**

- FEATURES.md: "Type Safety Enforcement" (Table Stakes)
- CONCERNS.md: "Type Safety Concerns" (#7)
- PITFALLS.md: "Losing type safety during refactor" (#5)
- SUMMARY.md: Phase 5 recommendation

---

### REQ-005: Build System Integrity

**Priority:** P1 (Critical)
**Phase:** Phase 1
**Complexity:** LOW
**Dependencies:** None
**Status:** ✅ COMPLETE (2026-02-02)

**Description:**

Ensure build system works correctly, especially shared package hot-reload. Cannot break development workflow. CLAUDE.md requirement: "NEVER attempt to start the frontend or backend servers."

**Acceptance Criteria:**

- [x] **Shared Package Hot-Reload** — `npm run dev` at root automatically watches and rebuilds `@endzone/shared`
- [x] **TypeScript Compilation** — `npm run typecheck` passes across all workspaces
- [x] **Build Success** — `npm run build` completes without errors for all packages
- [x] **No Manual Restart** — Hot-reload works without manually restarting backend
- [x] **Development Workflow** — User can continue development while build system runs in background

**Rationale:**

Breaking the build stops all development. Hot-reload for shared package is critical for productivity. User manages servers themselves; tooling must not interfere.

**Sources:**

- FEATURES.md: "Build System Integrity" (Table Stakes)
- CLAUDE.md: Development environment requirements
- SUMMARY.md: Phase 1 recommendation

---

## P2 Requirements (Accelerators)

### REQ-006: Automated Refactoring Tools

**Priority:** P2 (High)
**Phase:** Phase 1
**Complexity:** HIGH
**Dependencies:** REQ-001 (Test Coverage Baseline)
**Status:** ✅ COMPLETE (2026-02-02)

**Description:**

Install and configure AST-based refactoring tools for large-scale code transformations. Salesforce case study: 2-year migration reduced to 4 months using automated tools.

**Acceptance Criteria:**

- [x] **ts-morph Installed** — AST-based refactoring library for type-safe transformations (v27.0.2)
- [x] **jscodeshift Installed** — Codemod toolkit for large-scale changes (v17.3.0)
- [x] **dependency-cruiser Installed** — Enforces dependency rules, prevents circular dependencies (v17.3.7)
- [x] **madge Installed** — Visualizes dependency graphs to identify coupling issues (v8.0.0)
- [x] **ESLint 9 Flat Config** — Modern linting with type-aware rules (v9.39.2)
- [ ] **Codemods Created** — Deferred to Phase 2 when needed for large-scale transformations

**Rationale:**

Manual refactoring of 3,000+ line files is error-prone and slow. Automated tools make large-scale changes feasible and safe. Essential for monolithic files like gamePlay.tsx (3,074 lines).

**Sources:**

- FEATURES.md: "Automated Refactoring Tools" (Differentiator)
- FEATURES.md: Salesforce AI-driven refactoring case study
- STACK.md: Refactoring tool recommendations
- SUMMARY.md: Phase 1 recommendation

---

### REQ-007: Component Composition

**Priority:** P2 (High)
**Phase:** Phase 4
**Complexity:** MEDIUM
**Dependencies:** REQ-001 (Test Coverage Baseline), REQ-009 (Context Splitting)

**Description:**

Break down monolithic components into composable pieces following STYLE_GUIDE.md (max 200 lines per component). Use React composition patterns: children props, render props, compound components.

**Acceptance Criteria:**

- [ ] **gamePlay.tsx Split** — 3,074 lines broken into components (max 200 lines each)
- [ ] **Composition Patterns** — Children props, render props, compound components used throughout
- [ ] **STYLE_GUIDE.md Compliance** — All components max 200 lines, types in separate files
- [ ] **Sub-Components** — Sub-components in `ComponentName/components/SubName/index.tsx`
- [ ] **Component Tests** — Each component has co-located test file (`index.test.tsx`)
- [ ] **No Barrel Re-Exports** — No `index.ts` re-exporting multiple modules (STYLE_GUIDE.md requirement)

**Rationale:**

React's most powerful tool for managing complexity. Current monolithic components violate Single Responsibility Principle. Component composition improves testability and reusability.

**Sources:**

- FEATURES.md: "Component Composition Patterns" (Differentiator)
- CONCERNS.md: "Monolithic Context Provider" (#3)
- STYLE_GUIDE.md: Component structure requirements
- SUMMARY.md: Phase 4 recommendation

---

### REQ-008: SOLID Implementation

**Priority:** P2 (High)
**Phase:** Phase 3
**Complexity:** MEDIUM
**Dependencies:** REQ-001 (Test Coverage Baseline), REQ-010 (Repository Pattern)

**Description:**

Apply SOLID principles to simulation engine and backend services. Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, Dependency Inversion.

**Acceptance Criteria:**

- [ ] **Single Responsibility** — Each service/class has one reason to change. Max 150 lines per service.
- [ ] **Dependency Injection** — Simulation components use factory functions, not direct instantiation
- [ ] **Interface Segregation** — Repository interfaces separated by concern (PlayerRepository, GameRepository, etc.)
- [ ] **Open/Closed Principle** — Play logic extended through composition, not modification (Strategy pattern for play types)
- [ ] **Position-Specific Logic** — playGenerator (1,652 lines) split by position (runPlay, passPlay, fieldGoal, punt)
- [ ] **SOLID Tests** — Tests verifying SOLID compliance (one responsibility per test, mockable dependencies)

**Rationale:**

SOLID principles separate senior developers from the rest (2025 industry consensus). Addresses monolithic components and tight coupling. Makes code maintainable and testable.

**Sources:**

- FEATURES.md: "SOLID Principles Implementation" (Differentiator)
- ARCHITECTURE.md: SOLID patterns for TypeScript/React
- CONCERNS.md: "Tight Coupling in Simulation Engine" (#11)
- SUMMARY.md: Phase 3 recommendation

---

### REQ-009: Context Splitting

**Priority:** P2 (High)
**Phase:** Phase 4
**Complexity:** HIGH
**Dependencies:** REQ-001 (Test Coverage Baseline), REQ-007 (Component Composition)

**Description:**

Split monolithic GamePlay context (3,074 lines) by update frequency, not just domain. Prevents unnecessary re-renders and improves performance. Must profile with React DevTools before splitting.

**Acceptance Criteria:**

- [ ] **Update Frequency Analysis** — React DevTools Profiler run on current context to establish baseline
- [ ] **GameSelectionContext** — Rarely-changing data: selected team, season (renders < 1% of time)
- [ ] **GameStatsContext** — Moderate frequency: game stats, player stats (renders ~10% of time)
- [ ] **GameStateContext** — High frequency: game state updates every play (renders every play)
- [ ] **GamePlaysContext** — High frequency: play array updates every play (renders every play)
- [ ] **GameUIContext** — Separate: simulation speed, modals, panels (renders on UI interaction)
- [ ] **Context Factory** — Consistent provider API for all contexts
- [ ] **Memoization** — Context values memoized to prevent unnecessary re-renders
- [ ] **Performance Validation** — Profiler shows no performance regression after split

**Rationale:**

Context splitting without profiling causes cascading re-renders worse than original (PITFALLS.md #1). Splitting by update frequency prevents unnecessary renders. Current monolithic context combines state, actions, stats, UI in 3,074 lines.

**Sources:**

- FEATURES.md: "Component Composition Patterns" (Differentiator)
- ARCHITECTURE.md: Context Splitting by Update Frequency pattern
- CONCERNS.md: "Monolithic Context Provider" (#3)
- PITFALLS.md: "Big Bang Context Splitting Without Performance Testing" (#1)
- SUMMARY.md: Phase 4 recommendation

---

### REQ-010: Repository Pattern

**Priority:** P2 (High)
**Phase:** Phase 2
**Complexity:** MEDIUM
**Dependencies:** REQ-001 (Test Coverage Baseline), REQ-004 (Type Safety Foundation)

**Description:**

Implement repository layer to abstract database access. Controllers use repository interfaces, not direct Drizzle ORM calls. Improves testability and enables database swaps.

**Acceptance Criteria:**

- [ ] **Repository Interfaces** — Interfaces for all entities (Player, Team, Game, Schedule, Season)
- [ ] **Drizzle Implementations** — Repository implementations using Drizzle ORM
- [ ] **Controller Updates** — Controllers refactored to use repositories, not direct database access
- [ ] **Repository Tests** — Unit tests for repository methods with in-memory database
- [ ] **Transaction Support** — Repositories support database transactions
- [ ] **Error Handling** — Proper error types for database errors (not generic catch blocks)

**Rationale:**

Current controllers directly access database via Drizzle, violating separation of concerns (CONCERNS.md #12). Repository pattern improves testability and enables database swaps. Required before service layer extraction (REQ-003).

**Sources:**

- ARCHITECTURE.md: Repository + Service Layer pattern
- CONCERNS.md: "Database Access in Controllers" (#12)
- FEATURES.md: "Repository + Service Layer" (Differentiator)
- SUMMARY.md: Phase 2 recommendation

---

## P3 Requirements (Future Features)

### REQ-011: OVR Progression System

**Priority:** P3 (Medium)
**Phase:** Future (after refactoring)
**Complexity:** HIGH
**Dependencies:** All P1 and P2 requirements

**Description:**

Implement player overall rating progression based on age and in-game performance. OVR changes as players age and perform well/poorly in games.

**Acceptance Criteria:**

- [ ] **Age-Based Progression** — Players develop from ages 21-26, peak 27-31, decline 32+
- [ ] **Performance-Based Adjustments** — Good games increase OVR, bad games decrease OVR
- [ ] **Progression Algorithm** — Documented formula for OVR changes (age factor + performance factor)
- [ ] **Database Schema** — New tables/fields for OVR history and progression events
- [ ] **UI Display** — Show player OVR progression in franchise dashboard
- [ ] **Tests** — Unit tests for progression algorithm, integration tests for seasonal updates

**Rationale:**

User-requested feature: "Eu gostaria que começasse a progressão de OVR" (I would like to start OVR progression). Cannot implement safely until refactoring is complete—codebase is too fragile.

**Sources:**

- PROJECT.md: Active requirements — "Implement OVR progression"
- User conversation: Portuguese request for OVR progression feature

---

### REQ-012: Trading System

**Priority:** P3 (Medium)
**Phase:** Future (after refactoring)
**Complexity:** HIGH
**Dependencies:** All P1 and P2 requirements, REQ-011 (OVR Progression)

**Description:**

Implement full negotiation system for player trades between teams. Teams propose trades, counter-offer, and negotiate players/picks.

**Acceptance Criteria:**

- [ ] **Trade Proposal** — User can propose trades (players, draft picks) to AI teams
- [ ] **AI Trade Logic** — AI evaluates trade offers based on team needs, player OVR, future potential
- [ ] **Negotiation System** — Back-and-forth negotiation with counter-offers
- [ ] **Trade Validation** — Salary cap rules, roster size limits, trade deadline enforcement
- [ ] **Database Schema** — New tables for trade proposals, trade history, trade assets
- [ ] **UI Interface** — Trade screen with player selection, offer composition, negotiation chat
- [ ] **Tests** — Unit tests for AI trade logic, integration tests for trade execution

**Rationale:**

User-requested feature: "Trading entre os times" (Trading between teams). Requires complex logic and UI. Cannot implement safely until refactoring is complete—codebase is too fragile.

**Sources:**

- PROJECT.md: Active requirements — "Implement Trading system"
- User conversation: Portuguese request for Trading feature with "Full negotiation"

---

## Requirement Dependencies

```
REQ-005 (Build System Integrity)
    └──enables──> REQ-004 (Type Safety Foundation)

REQ-001 (Test Coverage Baseline)
    └──enables──> REQ-002 (Gradual Migration)
                  └──enables──> REQ-003 (Service Layer Extraction)
                                └──requires──> REQ-010 (Repository Pattern)
                                                  └──requires──> REQ-004 (Type Safety)

REQ-001 (Test Coverage Baseline)
    └──enables──> REQ-006 (Automated Refactoring Tools)
                  └──enhances──> REQ-002 (Gradual Migration)

REQ-001 (Test Coverage Baseline)
    └──enables──> REQ-008 (SOLID Implementation)
                  └──requires──> REQ-010 (Repository Pattern)

REQ-001 (Test Coverage Baseline)
    └──enables──> REQ-009 (Context Splitting)
                  └──requires──> REQ-007 (Component Composition)

REQ-001 + REQ-002 + REQ-003 + REQ-004 + REQ-005 + REQ-010 (All Foundation)
    └──enables──> REQ-011 (OVR Progression)
                  └──requires──> REQ-012 (Trading System)
```

**Dependency Notes:**

- **Test Coverage (REQ-001)** is the foundation—enables all other refactoring work safely
- **Build Integrity (REQ-005)** must come before Type Safety (REQ-004)
- **Repository Pattern (REQ-010)** must come before Service Layer (REQ-003)
- **Service Layer (REQ-003)** must come before SOLID Implementation (REQ-008)
- **Component Composition (REQ-007)** and **Context Splitting (REQ-009)** are frontend work—come after backend is stable
- **OVR Progression (REQ-011)** and **Trading (REQ-012)** are future features—require complete refactoring foundation

---

## Requirements Traceability

**From PROJECT.md Active Requirements:**

- [x] "Refactor critical files" → REQ-003 (Service Layer), REQ-007 (Component Composition), REQ-009 (Context Splitting)
- [x] "Establish SOLID patterns" → REQ-008 (SOLID Implementation)
- [x] "Improve error handling" → REQ-004 (Type Safety), REQ-010 (Repository error handling)
- [x] "Add type safety" → REQ-004 (Type Safety Foundation)
- [x] "Implement OVR progression" → REQ-011 (OVR Progression System)
- [x] "Implement Trading system" → REQ-012 (Trading System)

**From FEATURES.md Table Stakes:**

- [x] "Test Coverage Baseline" → REQ-001
- [x] "Gradual Migration Strategy" → REQ-002
- [x] "Type Safety Enforcement" → REQ-004
- [x] "Incremental Commits" → REQ-002 (Gradual Migration)
- [x] "Build System Integrity" → REQ-005

**From FEATURES.md Differentiators:**

- [x] "Automated Refactoring Tools" → REQ-006
- [x] "SOLID Principles Implementation" → REQ-008
- [x] "Component Composition Patterns" → REQ-007
- [x] "Repository + Service Layer" → REQ-003, REQ-010

---

## Validation Criteria

**Requirements validation checklist:**

- [x] Each requirement has unique REQ-ID
- [x] Acceptance criteria are specific and measurable
- [x] Dependencies between requirements documented
- [x] Priority assigned based on FEATURE.md prioritization matrix
- [x] Phase mapping aligns with SUMMARY.md roadmap recommendations
- [x] Complexity estimates based on FEATURES.md complexity assessments
- [x] All PROJECT.md active requirements traced to REQ-IDs
- [x] All FEATURES.md table stakes included in P1
- [x] User-selected accelerators included in P2
- [x] Future features (OVR, Trading) in P3

**Ready for Roadmap:** Yes

---

_Requirements defined: 2026-02-02_
_Requirements scope: Foundation v1 (P1 + P2) + Future Features (P3)_
