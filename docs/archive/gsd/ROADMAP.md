# Roadmap

**Project:** Endzone Simulator Refactor
**Version:** 1.0
**Last Updated:** 2026-02-06
**Estimated Duration:** 6-9 weeks (steady pace, no rush)

## Overview

This roadmap breaks down the Endzone Simulator refactoring into 5 phases, following a bottom-up approach (backend → frontend → cleanup). Each phase delivers incremental value while keeping the game continuously playable.

**Phase Strategy:**

- **Bottom-up refactoring:** Extract pure logic first (simulation), then data access (repositories), then business logic (services), then HTTP layer (controllers), then UI layer (contexts/components)
- **Incremental delivery:** Each phase completes in 1-2 weeks with working software
- **Safety first:** Test coverage before refactoring fragile logic (especially scoring system)
- **User constraints honored:** Game remains playable, tech stack unchanged, steady progress

---

## Phase 1: Test Safety Net & Foundation

**Duration:** 1-2 weeks
**Requirements:** REQ-001, REQ-002, REQ-004, REQ-005, REQ-006
**Complexity:** MEDIUM
**Value:** Establishes regression detection and refactoring tooling
**Status:** ✅ COMPLETE (2026-02-02)

### Goal

Create a safety net of tests and tooling that prevents breaking existing functionality during refactoring. Focus on fragile logic with recurring bugs (scoring system has 3+ recent fixes).

### Plans

**Wave 1 (parallel execution):**

- [x] 01-01-PLAN.md — Scoring logic test suite (TDD approach)
- [x] 01-02-PLAN.md — Refactoring tools installation
- [x] 01-03-PLAN.md — Build system integrity verification
- [x] 01-04-PLAN.md — ADR creation

**Wave 2 (after tools installed):**

- [x] 01-05-PLAN.md — ESLint 9 flat config with architectural boundaries

### Deliverables

- [x] **Comprehensive test suite for scoring logic**
  - Unit tests for all scoring calculations (touchdowns, field goals, extra points, safeties, two-point conversions)
  - Characterization tests capturing current behavior
  - Property-based tests using fast-check for invariants (scores >= 0, OVR 1-100, down 1-4, quarter 1-4+OT)
  - 60% minimum coverage for simulation engine (ACHIEVED: Critical files exceed 60%)

- [x] **Refactoring tools installed and configured**
  - ts-morph: AST-based transformations
  - jscodeshift: Codemod toolkit for large-scale changes
  - dependency-cruiser: Enforces dependency rules, prevents circular dependencies
  - madge: Visualizes dependency graphs
  - ESLint 9 flat config: Modern linting with type-aware rules

- [x] **Architectural boundaries configured**
  - ESLint rules enforcing layer separation (no barrel re-exports, UI → Services → Data)
  - Dependency graph analysis identifying circular dependencies
  - Strict TypeScript flags enabled (`strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)

- [x] **Build system integrity verified**
  - Shared package hot-reload working via `npm run dev` at root
  - TypeScript compilation passes across all workspaces
  - Build completes successfully for all packages

- [x] **Architecture Decision Record (ADR) created**
  - Documenting refactoring approach (Strangler Fig, bottom-up, gradual migration)
  - Commit strategy (atomic, revertable commits)
  - Risk mitigation strategies

### Success Criteria

- [x] All tests pass on every commit (CI integration) - 592 tests pass
- [x] 60% coverage for simulation engine - Critical files exceed threshold
- [x] No circular dependencies detected by dependency-cruiser - 0 violations
- [x] `npm run typecheck` passes across all workspaces - Verified
- [x] Shared package hot-reload works without manual backend restart - Verified
- [x] Scoring logic has comprehensive test coverage (prevents recurring bugs) - 69 tests created

### Verification

- [x] Phase 1 verification complete (2026-02-02)
- [x] All 23 must-haves verified (100%)
- [x] Goal-backward analysis confirms phase objective achieved
- [x] Verification report: `.planning/phases/01-test-safety-net-foundation/01-test-safety-net-foundation-VERIFICATION.md`

### Avoided Pitfalls

- **PITFALLS.md #2:** Tight coupling through implicit dependencies → Enforced with ESLint rules and dependency-cruiser
- **PITFALLS.md #4:** Refactoring fragile logic without tests → Comprehensive tests before touching scoring code
- **FEATURES.md Anti-Feature:** Big bang rewrite → Incremental, revertable commits only

### Dependencies

- **Blocks:** Phase 2 (Service Layer Extraction) — needs test safety net before extracting controllers
- **Blocked by:** None (foundation phase)

---

## Phase 2: Backend Service Layer Extraction

**Duration:** 2-3 weeks
**Requirements:** REQ-003, REQ-010
**Complexity:** HIGH
**Value:** Separates business logic from HTTP layer, improves testability
**Status:** ✅ COMPLETE (2026-02-05) - All 20 plans executed, all UAT gaps closed

### Goal

Extract business logic from bloated controllers into focused services following Single Responsibility Principle. Schedule controller (2,617 lines) and background simulation (2,603 lines) are priority targets.

### Plans

**Wave 1 (repository layer - foundation):**

- [x] 02-01-PLAN.md — Repository layer implementation (Game, Team, Season, Player repositories) ✅

**Wave 2 (initial service extraction):**

- [x] 02-02-PLAN.md — ScheduleGeneratorService extraction from scheduleController ✅
- [x] 02-03-PLAN.md — StandingsCalculatorService extraction from standingsController ✅
- [x] 02-04-PLAN.md — BackgroundGameSimulation split into focused services ✅
- [x] 02-05-PLAN.md — Complete controller refactoring to thin HTTP layer ✅

**Gap Closure Plans (addressing verification failures):**

- [x] 02-06-PLAN.md — Split RosterService (485 lines) into SalaryCapService + RosterValidationService ✅
- [x] 02-07-PLAN.md — Split RosterTransactionService (371 lines) into TradeValidationService + TransactionExecutionService ✅
- [x] 02-08-PLAN.md — Extract PlayoffService from scheduleController (~400 lines) ✅
- [x] 02-09-PLAN.md — Extract SeasonManagementService from scheduleController (~250 lines) ✅
- [x] 02-10-PLAN.md — Create PlayerStatsRepository and TeamStatsRepository (eliminate direct DB access) ✅
- [x] 02-11-PLAN.md — Update standingsController and playerStatsController to use stats repositories ✅
- [x] 02-12-PLAN.md — Extract TeamStatsService from standingsController (~300 lines) ✅
- [x] 02-13-PLAN.md — Refactor old backgroundGameSimulation.ts monolith (2,619 lines) - delete and update usage ✅
- [x] 02-14-PLAN.md — Extract PlayerStatsService from playerStatsController (~400 lines) ✅

**UAT Gap Closure Plans (addressing UAT failures):**

- [x] 02-15-PLAN.md — Commit possession tracking fix (already applied locally) ✅ COMPLETE
- [x] 02-16-PLAN.md — Fix kickoff yardline calculation bug (8 locations) ✅ COMPLETE
- [x] 02-17-PLAN.md — Create LiveGameService for state persistence ✅ COMPLETE
- [x] 02-18-PLAN.md — Extract NFL play logic from old monolith ✅ COMPLETE
- [x] 02-19-PLAN.md — Implement executeLivePlay using new services + delete old monolith ✅ COMPLETE
- [x] 02-20-PLAN.md — Fix schedule generator (teams play multiple games per week) ✅ COMPLETE

### Deliverables

- [x] **Repository layer implemented**
  - Repository interfaces for all entities (Player, Team, Game, Season)
  - Drizzle-based repository implementations
  - Repository unit tests with in-memory database (30 tests passing)
  - Transaction support for complex operations
  - All files under 150 lines (STYLE_GUIDE.md compliant)

- [x] **Services extracted from controllers**
  - `ScheduleGeneratorService`: Schedule generation logic (from scheduleController: 2,617 lines)
  - `StandingsCalculatorService`: Standings calculation logic
  - `BackgroundGameSimulationService`: Split 2,603 lines into focused services (max 150 lines each)
  - All services follow STYLE_GUIDE.md (max 150 lines, single responsibility)

- [x] **Controllers updated to thin HTTP layer**
  - Controllers handle only HTTP concerns (request/response, status codes)
  - All business logic delegated to services
  - Controller tests verify HTTP layer only

- [x] **Service integration tests**
  - Tests verifying service orchestration works correctly
  - Tests covering service-to-service interactions
  - Database integration tests for repository operations

### Success Criteria

- [x] All services max 150 lines (STYLE_GUIDE.md compliance)
- [x] Controllers are thin HTTP layer (< 100 lines each)
- [x] All business logic is in services, not controllers
- [x] Service integration tests pass
- [x] No controller directly accesses database (all via repositories)
- [x] Frontend API contracts unchanged (backward compatibility)
- [x] UAT gaps closed (possession tracking, yardline calculation, executeLivePlay, schedule generator)

### Avoided Pitfalls

- **CONCERNS.md #12:** Database access in controllers → All database access via repositories
- **ARCHITECTURE.md Anti-Pattern:** Controller bloat → Business logic extracted to services
- **PITFALLS.md #3:** "Can't stop the business" trap → Incremental extraction, controller + service coexist temporarily

### Verification

- [x] Phase 2 initial verification complete (2026-02-05)
- [x] All 11 must-haves verified (100%)
- [x] Goal-backward analysis confirms phase objective achieved
- [x] Verification report: `.planning/phases/02-service-layer-extraction/02-service-layer-extraction-VERIFICATION.md`
- [x] Gap closure complete: All 4 UAT gaps resolved (possession, yardline, executeLivePlay, schedule)

### Dependencies

- **Blocked by:** Phase 1 (Test Safety Net) — Need tests before refactoring controllers
- **Blocks:** Phase 3 (Simulation Engine) — Services need stable repository layer

---

## Phase 3: Simulation Engine Decoupling

**Duration:** 1-2 weeks
**Requirements:** REQ-008
**Complexity:** MEDIUM
**Value:** Makes simulation logic testable and maintainable

### Goal

Apply SOLID principles to simulation engine. Extract position-specific logic from playGenerator (1,652 lines) and implement dependency injection. Fix scoring bugs during this phase.

### Plans

**Wave 1 (parallel execution - position-specific modules):**

- [x] 03-01-PLAN.md — Extract runPlay module from playGenerator ✅
- [x] 03-02-PLAN.md — Extract passPlay module from playGenerator ✅
- [x] 03-03-PLAN.md — Extract specialTeams module from playGenerator ✅

**Wave 2 (parallel execution - shared infrastructure):**

- [x] 03-04-PLAN.md — Extract playCalling AI module ✅
- [x] 03-05-PLAN.md — Extract shared helpers module ✅

**Wave 3 (parallel execution - dependency injection):**

- [x] 03-06-PLAN.md — Inject ovrModifierService as dependency ✅
- [x] 03-07-PLAN.md — Separate GameState types from logic ✅

**Wave 4 (bug fixes):**

- [x] 03-08-PLAN.md — Fix quarter transition scoring bug (TDD) ✅

**Gap Closure Plans (addressing verification failures):**

- [x] 03-09-PLAN.md — Fix runPlay test failures ✅
- [x] 03-10-PLAN.md — Split passPlay module to comply with STYLE_GUIDE.md ✅
- [x] 03-11-PLAN.md — Split playCalling/helpers.ts into focused modules ✅
- [x] 03-12-PLAN.md — Fix remaining test failures (rosterController, api-compatibility) ✅

### Deliverables

- [ ] **Dependency injection for simulation components**
  - Factory functions for component instantiation (not direct `new` calls)
  - Mockable dependencies for testing
  - Clear interfaces between simulation components

- [ ] **Position-specific logic extracted**
  - `playGenerator/runPlay/index.ts`: Run play logic
  - `playGenerator/passPlay/index.ts`: Pass play logic
  - `playGenerator/specialTeams/index.ts`: Field goal, punt, PAT, 2PC logic
  - `playGenerator/playCalling/index.ts`: AI play calling logic
  - `playGenerator/helpers/index.ts`: Shared utility functions
  - Each module max 150 lines (STYLE_GUIDE.md compliance)

- [ ] **GameState types separated from logic**
  - `simulation/types/GameState.ts`: Type definitions
  - `simulation/GameState/`: Logic separate from types
  - Clear separation between data and behavior

- [ ] **Dependency injection implemented**
  - ovrModifierService injected via createPlayGenerator parameter
  - No global singleton imports in simulation modules
  - Tests can mock dependencies for isolation

- [ ] **Bug fixes**
  - Quarter transition scoring bug fixed (score.sum == sum of quarter scores)
  - Property-based test passes

### Success Criteria

- [ ] All simulation modules max 150 lines
- [ ] playGenerator/index.ts reduced to under 300 lines (82% reduction)
- [ ] ovrModifierService injected as dependency (not global import)
- [ ] GameState types separated from logic
- [ ] Quarter transition bug fixed, property-based test passes
- [ ] All simulation tests pass (no regressions)

### Avoided Pitfalls

- **PITFALLS.md #4:** Refactoring fragile logic without tests → Comprehensive tests BEFORE touching scoring code
- **CONCERNS.md #11:** Tight coupling in simulation engine → Dependency injection breaks coupling
- **ARCHITECTURE.md Anti-Pattern:** Mixed concerns → Clear separation between GameState types and logic

### Dependencies

- **Blocked by:** Phase 2 (Service Layer) — Simulation engine needs repository layer for data access ✅
- **Blocks:** Phase 4 (Frontend) — Frontend depends on stable simulation API

---

## Phase 4: Monolithic Context Splitting

**Duration:** 1-2 weeks
**Requirements:** REQ-007, REQ-009
**Complexity:** HIGH
**Value:** Improves frontend performance and maintainability
**Status:** 🟡 PLANNED (replanned 2026-07-18 against current codebase — 8 plans, 6 waves)

### Goal

Split monolithic GamePlay context (3,081 lines) into focused contexts by update frequency. Break down large components into composable pieces following STYLE_GUIDE.md.

### Plans

**8 plans across 6 waves** (replanned 2026-07-18 against current camelCase codebase; prior 04-01…04-10 deleted as stale/pre-refactor per 04-CONTEXT.md). Atomic cutover (D-01): build the split in parallel, then flip the single consumer + delete the monolith in one coordinated change.

**Wave 1:**

- [x] 04-01-PLAN.md — Profiler baseline of the current monolithic context (manual gate)

**Wave 2 (parallel):**

- [x] 04-02-PLAN.md — `lib/gamePlay/types.ts`: shared types + 5 update-frequency slice interfaces + actions interface
- [x] 04-06-PLAN.md — Decompose `liveGameBroadcast.tsx` under 200 lines (hooks + sub-components, still on old context)

**Wave 3 (parallel):**

- [x] 04-03-PLAN.md — Five thin context modules + hooks (static, live-state, plays, ui-state, actions)
- [x] 04-04-PLAN.md — `useGameEngine.ts`: behavior-preserving move of the provider runtime + async helper modules

**Wave 4:**

- [x] 04-05-PLAN.md — Composing `gamePlayProvider.tsx` with per-slice memoization + context integration tests

**Wave 5:**

- [x] 04-07-PLAN.md — Atomic cutover: flip consumer to 5 hooks, repoint 7 type-import files, delete `gamePlay.tsx`

**Wave 6:**

- [x] 04-08-PLAN.md — Final performance validation (manual profiler comparison + gameplay sign-off, D-03)

- [ ] **Performance baseline established**
  - React DevTools Profiler run on current monolithic context
  - Re-render frequency documented for each context data slice
  - Performance metrics recorded (render time, component count)

- [ ] **Contexts split by update frequency**
  - `StaticGameContext`: Rarely-changing data (gameId, teams, seasonId) — renders < 1% of time
  - `GameStateContext`: High frequency (gameState, stats) — renders every play
  - `PlayByPlayContext`: High frequency (plays array) — renders every play
  - `UIStateContext`: Interaction updates (simulationSpeed, modals, panels) — renders on UI interaction
  - `ActionsContext`: Stable function references — never triggers re-renders

- [ ] **Context factory implemented**
  - Consistent provider API for all contexts
  - Type-safe context hooks (`useStaticGame()`, `useGameState()`, `usePlayByPlay()`, `useUIState()`, `useGameActions()`)
  - Memoized context values to prevent unnecessary re-renders

- [ ] **Component composition implemented**
  - `LiveGameBroadcast.tsx` (815 lines) split into 5 components (max 200 lines each)
  - Children props, render props, compound components used throughout
  - Sub-components in `ComponentName/components/SubName/index.tsx`
  - All components have co-located test files (`index.test.tsx`)

- [ ] **Performance validated**
  - React DevTools Profiler shows no performance regression
  - Re-render count reduced or maintained (not increased)
  - Render time within acceptable bounds

### Success Criteria

- [ ] All components max 200 lines (STYLE_GUIDE.md compliance)
- [ ] Contexts split by update frequency, not just domain
- [ ] Performance metrics show no regression (profiler comparison)
- [ ] All context values memoized
- [ ] No barrel re-exports (STYLE_GUIDE.md requirement)
- [ ] Component tests pass for all new components

### Avoided Pitfalls

- **PITFALLS.md #1:** Big bang context splitting without performance testing → Profile BEFORE splitting, validate AFTER
- **CONCERNS.md #3:** Monolithic Context Provider → Split by update frequency prevents cascading re-renders
- **FEATURES.md Anti-Feature:** Cosmetic refactoring only → Focus on behavior (render performance), not just code organization

### Dependencies

- **Blocked by:** Phase 3 (Simulation Engine) — Frontend depends on stable backend simulation API
- **Blocks:** Phase 5 (Type Safety) — Frontend structure must be stable before type cleanup

---

## Phase 5: Type Safety & Cleanup

**Duration:** 1 week
**Requirements:** REQ-004 (completion)
**Complexity:** LOW
**Value:** Eliminates technical debt, improves code quality

### Goal

Eliminate all `any` types, replace console.log with structured logging, enable strict TypeScript flags. Final polish to create maintainable codebase.

### Deliverables

- [ ] **`any` types eliminated**
  - All 10+ `any` instances replaced with proper types
  - `unknown` used when type is truly unknown (with type guards)
  - ESLint rule `@typescript-eslint/no-explicit-any` enforced

- [ ] **Structured logging implemented**
  - All 431 `console.log` instances replaced with proper logger (Winston or Pino)
  - Log levels configured (debug, info, warn, error)
  - Production build excludes debug logs

- [ ] **Strict TypeScript flags enabled**
  - `noUncheckedIndexedAccess`: Prevents undefined access on arrays/objects
  - `exactOptionalPropertyTypes`: Strict optional property types
  - All `@ts-ignore` comments removed

- [ ] **Discriminated unions for domain modeling**
  - Game state modeled as discriminated union (pregame | playing | halftime | final)
  - Play types modeled as discriminated union (run | pass | fieldGoal | punt | kickoff)
  - Down/distance modeled as discriminated union (1st & 10, 2nd & 8, etc.)

- [ ] **Dead code removed**
  - ts-prune audit to identify unused code
  - All unused imports, variables, functions removed
  - Commented-out code removed (unless TODO with active issue)

- [ ] **ADR completed**
  - Refactoring approach documented with lessons learned
  - Phase summaries and outcomes recorded
  - Recommendations for future refactoring

### Success Criteria

- [ ] Zero `any` types in codebase
- [ ] Zero `console.log` instances in production code
- [ ] Zero `@ts-ignore` comments
- [ ] Strict TypeScript flags enabled and passing
- [ ] Discriminated unions for domain modeling
- [ ] Dead code removed (< 1% unused code)

### Avoided Pitfalls

- **PITFALLS.md #5:** Losing type safety during refactor → Track `any` count, aim for zero
- **PITFALLS.md #8:** Generic types instead of discriminated unions → Use discriminated unions for domain modeling
- **CONCERNS.md #6:** Excessive console logging → Replace with structured logging

### Dependencies

- **Blocked by:** Phase 4 (Frontend) — Frontend structure must be stable before type cleanup
- **Blocks:** None (final phase)

---

## Future Phases (Post-Refactoring)

### Phase 6: OVR Progression System

**Duration:** 2-3 weeks
**Requirements:** REQ-011
**Complexity:** HIGH
**Value:** Player ratings evolve based on age and performance

**Trigger:** All refactoring phases (1-5) complete and validated

### Goal

Implement player overall rating progression system. OVR changes as players age and perform well/poorly in games.

### Deliverables

- [ ] **Progression algorithm implemented**
  - Age-based progression (develop 21-26, peak 27-31, decline 32+)
  - Performance-based adjustments (good games → OVR increase, bad games → OVR decrease)
  - Documented formula for OVR changes

- [ ] **Database schema updated**
  - New tables for OVR history
  - New tables for progression events
  - Migration script for existing data

- [ ] **UI implemented**
  - Show player OVR progression in franchise dashboard
  - Visual charts for OVR over time
  - Filters for age, position, performance

- [ ] **Tests implemented**
  - Unit tests for progression algorithm
  - Integration tests for seasonal updates
  - Property-based tests for OVR invariants (1-100 range)

### Success Criteria

- [ ] OVR progression formula documented
- [ ] OVR stays within 1-100 range (property-based tests)
- [ ] Seasonal OVR updates work correctly
- [ ] UI displays OVR progression accurately

---

### Phase 7: Trading System

**Duration:** 2-3 weeks
**Requirements:** REQ-012
**Complexity:** HIGH
**Value:** Full negotiation system for player trades between teams

**Trigger:** Phase 6 (OVR Progression) complete and validated

### Goal

Implement full negotiation system for player trades. Teams propose trades, counter-offer, and negotiate players/picks.

### Deliverables

- [ ] **Trade proposal system implemented**
  - User can propose trades (players, draft picks) to AI teams
  - AI evaluates trade offers based on team needs, player OVR, future potential
  - Trade validation (salary cap rules, roster size limits, trade deadline)

- [ ] **Negotiation system implemented**
  - Back-and-forth negotiation with counter-offers
  - AI accepts/rejects/counters based on trade value assessment
  - Negotiation history tracked

- [ ] **Database schema updated**
  - New tables for trade proposals
  - New tables for trade history
  - New tables for trade assets (players, picks)

- [ ] **UI implemented**
  - Trade screen with player selection
  - Offer composition interface
  - Negotiation chat/history
  - Trade evaluation display

- [ ] **Tests implemented**
  - Unit tests for AI trade logic
  - Integration tests for trade execution
  - End-to-end tests for full negotiation flow

### Success Criteria

- [ ] Trade proposals work correctly
- [ ] AI trade logic is balanced (not too easy/hard)
- [ ] Trade validation prevents illegal trades
- [ ] UI supports full negotiation flow
- [ ] Trades execute correctly in database

---

## Phase Dependencies

```
Phase 1: Test Safety Net & Foundation
    └──enables──> Phase 2: Service Layer Extraction
                  └──enables──> Phase 3: Simulation Engine Decoupling
                                └──enables──> Phase 4: Context Splitting
                                              └──enables──> Phase 5: Type Safety & Cleanup
                                                            └──enables──> Phase 6: OVR Progression
                                                                              └──enables──> Phase 7: Trading System
```

**Dependency Rationale:**

- **Phase 1 enables Phase 2:** Tests needed before extracting controllers (regression prevention)
- **Phase 2 enables Phase 3:** Repository layer needed before simulation engine refactoring
- **Phase 3 enables Phase 4:** Backend simulation must be stable before frontend context splitting
- **Phase 4 enables Phase 5:** Frontend structure must be stable before type cleanup
- **Phase 5 enables Phase 6:** Codebase must be maintainable before adding OVR progression
- **Phase 6 enables Phase 7:** OVR system needed before trading (AI evaluates player OVR in trades)

---

## Progress Tracking

### Phase Completion Checklist

- [x] **Phase 1: Test Safety Net & Foundation** — Status: ✅ Complete (2026-02-02)
- [x] **Phase 2: Service Layer Extraction** — Status: ✅ Complete (2026-02-05)
- [ ] **Phase 3: Simulation Engine Decoupling** — Status: Not Started
- [x] **Phase 4: Monolithic Context Splitting** — Status: Not Started (completed 2026-07-19)
- [ ] **Phase 5: Type Safety & Cleanup** — Status: Not Started
- [ ] **Phase 6: OVR Progression System** — Status: Not Started (Future)
- [ ] **Phase 7: Trading System** — Status: Not Started (Future)

### Requirements Progress

| REQ ID  | Requirement                 | Phase   | Status      |
| ------- | --------------------------- | ------- | ----------- |
| REQ-001 | Test Coverage Baseline      | Phase 1 | ✅ Complete |
| REQ-002 | Gradual Migration Strategy  | Phase 1 | ✅ Complete |
| REQ-003 | Service Layer Extraction    | Phase 2 | ✅ Complete |
| REQ-004 | Type Safety Foundation      | Phase 1 | ✅ Complete |
| REQ-005 | Build System Integrity      | Phase 1 | ✅ Complete |
| REQ-006 | Automated Refactoring Tools | Phase 1 | ✅ Complete |
| REQ-007 | Component Composition       | Phase 4 | Pending     |
| REQ-008 | SOLID Implementation        | Phase 3 | Pending     |
| REQ-009 | Context Splitting           | Phase 4 | Pending     |
| REQ-010 | Repository Pattern          | Phase 2 | ✅ Complete |
| REQ-011 | OVR Progression System      | Future  | Pending     |
| REQ-012 | Trading System              | Future  | Pending     |

---

## Risk Management

### High-Risk Areas

1. **Scoring Logic Refactoring (Phase 3)**
   - **Risk:** Introducing scoring bugs (3+ recent fixes indicate fragility)
   - **Mitigation:** Comprehensive tests BEFORE touching code (characterization tests, property-based tests)
   - **Fallback:** Git bisect to identify breaking commit, revert immediately

2. **Context Splitting (Phase 4)**
   - **Risk:** Performance regression from cascading re-renders
   - **Mitigation:** React DevTools Profiler baseline BEFORE splitting, validate AFTER
   - **Fallback:** Revert to monolithic context if regression detected

3. **Service Layer Extraction (Phase 2)**
   - **Risk:** Breaking frontend API contracts
   - **Mitigation:** Integration tests verify API compatibility, gradual extraction (controller + service coexist)
   - **Fallback:** Keep old controller code until all tests pass

### Risk Response Strategies

- **Prevention:** Comprehensive tests, architectural boundaries, gradual migration
- **Detection:** CI on every commit, coverage thresholds, integration tests
- **Recovery:** Atomic commits (easy revert), git bisect for bug isolation, feature flags for rollback

---

## Validation Criteria

**Roadmap validation checklist:**

- [x] All phases mapped to requirements from REQUIREMENTS.md
- [x] Phase dependencies follow bottom-up approach (backend → frontend → cleanup)
- [x] Duration estimates realistic (1-2 weeks per phase, steady pace)
- [x] Each phase delivers incremental value (working software)
- [x] User constraints honored (gameplay stable, tech stack unchanged, steady progress)
- [x] Pitfalls from PITFALLS.md addressed in each phase
- [x] Success criteria are specific and measurable
- [x] Future features (OVR, Trading) clearly separated from refactoring work
- [x] Risk management strategies documented for high-risk areas

**Ready for Execution:** Yes

---

_Roadmap created: 2026-02-02_
_Roadmap approach: Bottom-up refactoring (backend → frontend → cleanup)_
_Estimated duration: 6-9 weeks for Phases 1-5 (refactoring foundation)_
_Last updated: 2026-02-06 (added UAT gap closure plans 02-15 to 02-20)_
