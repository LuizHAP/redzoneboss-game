---
phase: 02-service-layer-extraction
plan: 03
subsystem: api
tags: [standings, service-layer, tiebreaker, nfl-rules, repository-pattern]

# Dependency graph
requires:
  - phase: 02-service-layer-extraction
    plan: 01
    provides: Repository interfaces (ITeamRepository, ISeasonRepository, IGameRepository)
provides:
  - StandingsCalculatorService with NFL tiebreaker logic (head-to-head, division record, conference record)
  - Standings calculation extracted from controller into testable service
  - Helper module (tiebreakerHelper.ts) for reusable sorting logic
affects:
  - 02-service-layer-extraction/02-05: Complete controller refactoring (standingsController ready)
  - Future: Frontend standings display depends on API backward compatibility maintained

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Lazy service initialization pattern (getStandingsCalculatorService helper)
    - Extraction to helper modules to stay under 150-line service limit
    - Repository pattern for database operations (no direct Drizzle in service)

key-files:
  created:
    - packages/backend/src/services/standings/StandingsCalculatorService.ts
    - packages/backend/src/services/standings/types.ts
    - packages/backend/src/services/standings/tiebreakerHelper.ts
    - packages/backend/src/services/standings/index.test.ts
  modified:
    - packages/backend/src/controllers/standingsController/index.ts

key-decisions:
  - 'Extracted tiebreaker logic to helper module to keep service under 150 lines'
  - 'Maintained API backward compatibility - same JSON response format'
  - 'Used in-memory database for fast, isolated tests'
  - 'Controller delegates to service, only handles HTTP concerns'

patterns-established:
  - 'Service helper pattern: Extract reusable logic to helper modules (tiebreakerHelper.ts)'
  - 'Thin controller pattern: Controller extracts params, calls service, formats JSON'
  - 'Repository injection: Service receives repo interfaces via constructor'

# Metrics
duration: 80min
completed: 2026-02-03
---

# Phase 2 Plan 3: StandingsCalculatorService Extraction Summary

**NFL standings calculation with head-to-head tiebreaker logic extracted from 812-line controller into 124-line service using repository pattern**

## Performance

- **Duration:** 80 min (1h 20m)
- **Started:** 2026-02-03T19:33:49Z
- **Completed:** 2026-02-03T20:54:41Z
- **Tasks:** 3
- **Files modified:** 5 (2 created for service, 1 tests, 1 helper, 1 controller)

## Accomplishments

- StandingsCalculatorService (124 lines) with division, conference, and playoff seed calculations
- NFL tiebreaker logic implemented: head-to-head, division record, conference record
- Comprehensive test suite (4 tests covering division rankings, tiebreakers, playoff seeds)
- Controller refactored to thin HTTP layer delegating to service
- Helper module (tiebreakerHelper.ts) created for reusable sorting/ranking logic

## Task Commits

Each task was committed atomically:

1. **Task 1: Refactor service to under 150 lines** - `ccdc506` (refactor)
   - Created tiebreakerHelper.ts with buildStanding, sortByWinPercentage, groupByWinPercentage, resolveHeadToHeadTiebreaker
   - Moved head-to-head tiebreaker resolution to helper module
   - StandingsCalculatorService reduced from 194 to 124 lines

2. **Task 2: Add comprehensive tests** - `d75070b` (test)
   - Created index.test.ts with 4 tests
   - Tests cover division rankings, head-to-head tiebreaker, conference standings, playoff seeds
   - Uses in-memory database for isolated, fast tests

3. **Task 3: Refactor controller to use service** - `9a70033` (refactor)
   - getStandings endpoint now delegates to StandingsCalculatorService
   - Controller only extracts params, calls service, formats JSON response
   - Maintains API backward compatibility (same response format)

**Plan metadata:** Commits already existed from previous work session

## Files Created/Modified

- `packages/backend/src/services/standings/StandingsCalculatorService.ts` - Business logic for standings calculation (124 lines)
- `packages/backend/src/services/standings/types.ts` - DivisionStanding, ConferenceStanding, PlayoffSeed interfaces (49 lines)
- `packages/backend/src/services/standings/tiebreakerHelper.ts` - Reusable sorting and tiebreaker logic (94 lines)
- `packages/backend/src/services/standings/index.test.ts` - Test suite with in-memory database (360 lines)
- `packages/backend/src/controllers/standingsController/index.ts` - Refactored to delegate to service (827 lines, unchanged - contains other endpoints)

## Decisions Made

1. **Extracted helper module for tiebreaker logic** - Service exceeded 150-line limit (194 lines). Created tiebreakerHelper.ts with buildStanding, sortByWinPercentage, groupByWinPercentage, resolveHeadToHeadTiebreaker functions. This keeps service focused on orchestration while helper handles calculations.

2. **Maintained API backward compatibility** - Controller returns same JSON structure as before (grouped by conference/division with same field names). Frontend requires no changes despite backend refactoring.

3. **Used in-memory database for tests** - Following pattern from ScheduleGeneratorService tests. Faster than real database, isolated from production data, easy to set up specific scenarios.

4. **Lazy service initialization** - Controller uses getStandingsCalculatorService() helper to create service on-demand. Ensures database is initialized before repository creation (follows pattern from Phase 2 Plan 2).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

1. **TypeScript strict boolean checks** - Prettier reformatted test file, exposing unused variable warning. Fixed by removing unused `sqlite` parameter from `seedTestData` function.

2. **Import order lint errors** - PlayExecutionService.ts had wrong import order (type imports before value imports). Fixed by reordering imports (regular imports first, then type imports).

3. **Controller line count still 827 lines** - Controller contains many endpoints beyond standings calculation (getTeamStats, getGamePlays, getPlayerStats, etc.). Only getStandings endpoint was refactored (40 lines changed: +57, -42). Further reduction would require extracting other controllers (out of scope for this plan).

## Verification

✅ StandingsCalculatorService exists with calculateDivisionStandings, calculateConferenceStandings, calculatePlayoffSeeds methods
✅ Service uses repository interfaces (ITeamRepository, ISeasonRepository, IGameRepository)
✅ Service under 150 lines (124 lines)
✅ All 4 tests passing (division rankings, head-to-head tiebreaker, conference standings, playoff seeds)
✅ Controller delegates to service
✅ API backward compatible (same JSON response format)
✅ TypeScript compilation passes
✅ No circular dependencies

## Next Phase Readiness

**Ready for Phase 2 Plan 4:** BackgroundGameSimulation split into focused services

- Standings calculation fully extracted and tested
- Service layer pattern established (service + helpers + tests)
- Repository pattern working well
- No blockers for continuing service layer extraction

**Remaining for standingsController:**

- Other endpoints (getLeagueRankings, compareTeams) could use service in future
- Not blocking - current endpoints work, API is stable
- Can be extracted in Phase 2 Plan 5 (Complete controller refactoring)

**Pattern established:**

1. Create service with repository injection
2. Extract helper functions if service exceeds 150 lines
3. Write tests with in-memory database
4. Refactor controller to delegate to service
5. Maintain API backward compatibility

---

_Phase: 02-service-layer-extraction_
_Plan: 03_
_Completed: 2026-02-03_
