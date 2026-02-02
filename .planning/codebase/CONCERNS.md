# Technical Debt & Code Concerns

**Analysis Date:** 2026-02-02

## Critical Issues

### 1. Severe Style Guide Violations

**Multiple files drastically exceed line limits** defined in `docs/STYLE_GUIDE.md`:

| File                                                                  | Lines | Limit | Over By | Priority     |
| --------------------------------------------------------------------- | ----- | ----- | ------- | ------------ |
| `packages/frontend/src/lib/gamePlay.tsx`                              | 3,074 | 200   | 15x     | **CRITICAL** |
| `packages/backend/src/controllers/scheduleController/index.ts`        | 2,617 | 200   | 13x     | **CRITICAL** |
| `packages/backend/src/services/backgroundGameSimulation.ts`           | 2,603 | 150   | 17x     | **CRITICAL** |
| `packages/backend/src/simulation/playGenerator/index.ts`              | 1,652 | 150   | 11x     | **HIGH**     |
| `packages/backend/src/simulation/matchEngine/index.ts`                | 1,457 | 150   | 10x     | **HIGH**     |
| `packages/backend/src/simulation/GameState.ts`                        | 1,167 | 150   | 8x      | **HIGH**     |
| `packages/backend/src/simulation/SimulationService.ts`                | 1,155 | 150   | 8x      | **HIGH**     |
| `packages/frontend/src/components/live-game-ui/LiveGameBroadcast.tsx` | 809   | 200   | 4x      | **MEDIUM**   |
| `packages/backend/src/controllers/rosterController/index.ts`          | 849   | 200   | 4x      | **MEDIUM**   |
| `packages/backend/src/controllers/standingsController/index.ts`       | 799   | 200   | 4x      | **MEDIUM**   |

**Impact:**

- Extremely difficult to maintain and debug
- Violates Single Responsibility Principle
- High risk of introducing bugs when modifying
- Poor code readability and testability

**Recommended Action:**
Break down these files following the component/service patterns defined in STYLE_GUIDE.md. Each file should have a single, clear responsibility.

## High Priority Issues

### 2. Ongoing Scoring System Bugs

**Recent git commits indicate recurring scoring issues:**

- `aed59e5` - Fix scoring low
- `f518dff` - Fix scoring low
- `f983ff4` - Fix scoring low
- `d5dfcad` - Modify ovr simulation

**Evidence:** Multiple recent commits attempting to fix the same issue suggests:

- Incomplete understanding of the scoring logic
- Fragile simulation engine that breaks easily
- Insufficient test coverage for scoring calculations
- Complex interdependencies in simulation code

**Location:** `packages/backend/src/simulation/`

**Recommended Action:**

- Add comprehensive unit tests for scoring calculations
- Document scoring algorithm thoroughly
- Consider simplifying the scoring logic
- Add integration tests for full game simulations

### 3. Monolithic Context Provider

**File:** `packages/frontend/src/lib/gamePlay.tsx` (3,074 lines)

**Issues:**

- Combines multiple concerns: game state, play events, stats, tactical decisions
- Exceeds line limit by 15x
- Difficult to test individual features
- High coupling between unrelated functionality

**Recommended Action:**
Split into separate contexts following STYLE_GUIDE.md:

- `GameStateContext` - Core game state
- `GameActionsContext` - User actions and controls
- `GameStatsContext` - Statistics and derived data
- `GameUIContext` - UI state (modals, speed, etc.)

## Medium Priority Issues

### 4. Incomplete Feature Implementation

**File:** `packages/frontend/src/components/standings/PlayerPerformance.tsx:83`

```typescript
// TODO: Uncomment when defensive stats are fully implemented
```

**Impact:**

- Partially implemented features create technical debt
- Commented-out code becomes stale
- Unclear when defensive stats will be complete

**Recommended Action:**
Either complete the defensive stats implementation or remove the commented code.

### 5. Generic Error Handling

**Pattern found in 10+ locations:**

```typescript
} catch (error) {
  // Generic error handling without type checking
}
```

**Locations:**

- `packages/backend/src/simulation/SimulationService.ts`
- `packages/backend/src/simulation/matchEngine/index.ts`
- `packages/backend/src/db/migrations/schema-check.ts`
- `packages/backend/src/controllers/playerStatsController/index.ts`

**Impact:**

- Errors are not properly typed
- Difficult to debug issues in production
- May log sensitive information
- Poor user experience when errors occur

**Recommended Action:**
Implement proper error handling patterns:

```typescript
} catch (error) {
  if (error instanceof CustomError) {
    // Handle known error
  } else {
    // Handle unknown error
    logger.error('Unexpected error', { error });
    throw new AppError('Unexpected error occurred', 500);
  }
}
```

### 6. Excessive Console Logging

**Count:** 431 instances of `console.log` in production code

**Impact:**

- Performance overhead
- Potential information leakage in production
- Clutters browser console
- No structured logging for debugging

**Recommended Action:**

- Replace console.log with proper logging library (e.g., Winston, Pino)
- Implement log levels (debug, info, warn, error)
- Remove or reduce console.log in production builds

### 7. Type Safety Concerns

**Count:** At least 10 instances of `: any` type usage

**Impact:**

- Bypasses TypeScript type checking
- Increases runtime error risk
- Reduces IDE autocomplete effectiveness
- Makes refactoring dangerous

**Recommended Action:**

- Replace all `any` types with proper TypeScript types
- Use `unknown` instead of `any` when type is truly unknown
- Add proper type guards for runtime validation

## Low Priority Issues

### 8. Security: Environment Variable Handling

**Files with environment variable access:**

- `packages/backend/src/index.ts`
- `packages/backend/src/lib/supabase.ts`
- `packages/frontend/electron/main.ts`
- `packages/backend/src/db/connection.ts`

**Concerns:**

- No validation that required environment variables are set
- Missing type safety for environment variables
- No clear documentation of required environment variables

**Recommended Action:**

- Implement environment variable validation on startup
- Use Zod schemas to validate environment variables
- Document all required environment variables in README

### 9. Large Test Files

**File:** `packages/frontend/src/lib/__tests__/onboarding.test.tsx` (1,169 lines)
**File:** `packages/backend/src/controllers/scheduleController/index.test.ts` (1,011 lines)

**Issue:** Test files exceed recommended 300-line limit

**Recommended Action:**
Split into multiple test files by feature or scenario.

### 10. Missing Error Boundaries

**Frontend React application lacks error boundaries**

**Impact:**

- Unhandled errors crash entire UI
- Poor user experience
- Difficult to debug production issues

**Recommended Action:**
Implement error boundaries at route and component levels.

## Architectural Concerns

### 11. Tight Coupling in Simulation Engine

**Location:** `packages/backend/src/simulation/`

**Issues:**

- GameState, PlayGenerator, and MatchEngine have high interdependencies
- Difficult to modify one component without affecting others
- Complex initialization chains

**Recommended Action:**

- Implement dependency injection
- Use event-driven architecture for game events
- Define clear interfaces between simulation components

### 12. Database Access in Controllers

**Pattern:** Controllers directly access database via Drizzle ORM

**Issue:** Violates separation of concerns (should use repository pattern)

**Recommended Action:**
Implement repository layer as defined in STYLE_GUIDE.md to abstract database access.

## Technical Debt Summary

**Total Estimated Refactoring Effort:**

| Priority | Files | Estimated Effort |
| -------- | ----- | ---------------- |
| Critical | 7     | 3-4 weeks        |
| High     | 2     | 1-2 weeks        |
| Medium   | 6     | 1-2 weeks        |
| Low      | 4     | 1 week           |

**Total:** 6-9 weeks of focused refactoring work

## Recommended Refactoring Sequence

1. **Week 1-2:** Break down critical files (gamePlay.tsx, scheduleController, backgroundGameSimulation)
2. **Week 3:** Fix scoring system and add comprehensive tests
3. **Week 4:** Split simulation engine components (playGenerator, matchEngine, GameState)
4. **Week 5:** Implement proper error handling and logging
5. **Week 6:** Add type safety and remove `any` types
6. **Week 7-8:** Complete medium-priority issues
7. **Week 9:** Address low-priority issues and add documentation

## Metrics

**Code Health Indicators:**

- **Files exceeding limits:** 10 out of ~50 major files (20%)
- **Test coverage:** Unknown (needs measurement)
- **Type safety:** 10+ `any` type violations
- **Console logging:** 431 instances in production code
- **Recent bug fixes:** 3+ scoring-related fixes in recent commits

**Overall Assessment:** **Moderate to High Technical Debt**

The codebase would benefit significantly from a focused refactoring effort to improve maintainability, testability, and reliability.

---

_Concerns analysis: 2026-02-02_
