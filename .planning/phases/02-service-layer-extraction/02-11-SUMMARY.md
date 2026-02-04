---
phase: 02-service-layer-extraction
plan: 11
subsystem: api
tags: [repository-pattern, controllers, stats, refactoring]

# Dependency graph
requires:
  - phase: 02-service-layer-extraction
    plan: 10
    provides: TeamStatsRepository and PlayerStatsRepository interfaces
provides:
  - Controllers using repository layer for all stats access
  - standingsController using TeamStatsRepository
  - playerStatsController using PlayerStatsRepository
  - Eliminated direct database queries from controllers
affects: [02-service-layer-extraction, verification, controller-tests]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Repository pattern for data access abstraction
    - Constructor injection via helper functions
    - Separation of concerns (HTTP layer → repository → database)

key-files:
  created: []
  modified:
    - packages/backend/src/controllers/standingsController/index.ts
    - packages/backend/src/controllers/playerStatsController/index.ts

key-decisions:
  - Used Promise.all for fetching related data (team/player info) separately from stats
  - Kept complex ranking logic in controllers using repository methods
  - Refactored getUserTeamPlayerForStats to use repository instead of direct queries

patterns-established:
  - "Helper function pattern: get{X}Repository() for lazy repository instantiation"
  - "Stats queries always go through repository, never direct database access"

# Metrics
duration: 6min 19s
completed: 2026-02-04
---

# Phase 02: Service Layer Extraction - Plan 11 Summary

**standingsController and playerStatsController refactored to use TeamStatsRepository and PlayerStatsRepository, eliminating direct database queries for stats access**

## Performance

- **Duration:** 6 min 19s
- **Started:** 2026-02-04T21:57:01Z
- **Completed:** 2026-02-04T22:03:40Z
- **Tasks:** 2/2
- **Files modified:** 2

## Accomplishments

- **standingsController updated to use TeamStatsRepository**
  - Replaced direct `teamStats` table queries in `getLeagueRankings()`
  - Replaced direct `playerStats` table queries in `getPlayerStats()`
  - Added `getPlayerStatsRepository()` helper function
  - Removed unused `teamStats` and `playerStats` imports

- **playerStatsController updated to use PlayerStatsRepository**
  - Refactored `getUserTeamPlayerForStats()` to use repository methods
  - Replaced all direct `playerStats` queries with `findByTeamAndSeason()` and `findLeaders()`
  - Simplified complex SQL joins into application-level filtering
  - Removed unused `playerStats` and `sql` imports

## Task Commits

Each task was committed atomically:

1. **Task 1: Update standingsController to use TeamStatsRepository** - `a0b4385` (feat)
2. **Task 2: Update playerStatsController to use PlayerStatsRepository** - `17e649c` (feat)

**Plan metadata:** Not yet committed (awaiting SUMMARY.md and STATE.md updates)

## Files Created/Modified

- `packages/backend/src/controllers/standingsController/index.ts`
  - Removed direct `teamStats` and `playerStats` imports
  - Added `getPlayerStatsRepository()` helper
  - `getLeagueRankings()` now uses `teamStatsRepo.getLeagueRankings()`
  - `getPlayerStats()` now uses `playerStatsRepo.findById()` for each player

- `packages/backend/src/controllers/playerStatsController/index.ts`
  - Removed direct `playerStats` imports
  - Refactored `getUserTeamPlayerForStats()` to use repository
  - Uses `findByTeamAndSeason()` for team player stats
  - Uses `findLeaders()` for rank calculations

## Decisions Made

**Repository pattern application:**
- Used existing repository methods (`findByTeamAndSeason`, `findLeaders`, `getLeagueRankings`) instead of adding new specialized methods
- Application-level filtering and enrichment (joining stats with player/team details) kept in controllers
- Repository handles data access, controllers handle data assembly for API responses

**Query optimization trade-off:**
- Original code used complex SQL joins for single-query efficiency
- Refactored code uses multiple repository calls with Promise.all for parallel execution
- Slightly more database round-trips but better separation of concerns and testability

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

**TypeScript strict null checking:**
- **Issue:** `player.teamId` could be null, causing TypeScript error when used with `eq()`
- **Fix:** Added null check: `player.teamId ? await db.select().from(teams).where(eq(teams.id, player.teamId)) : []`
- **Resolution:** Committed in Task 1 (a0b4385)

**Drizzle `.where().where()` chaining error:**
- **Issue:** Attempted to chain `.where()` calls for kicker player lookup
- **Fix:** Used `and(eq(...), eq(...))` to combine conditions in single `.where()` call
- **Resolution:** Committed in Task 2 (17e649c)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Gap closure progress:**
- ✅ Direct `teamStats` queries eliminated from standingsController
- ✅ Direct `playerStats` queries eliminated from playerStatsController
- ✅ Controllers use repositories for all stats access
- ⚠️ Some direct database queries remain for other entities (teams, seasons, games, players, plays, teamGameStats) - these are NOT stats-related

**Remaining work for complete repository pattern compliance:**
- Plan 02-12 through 02-13 will address remaining controllers with direct database access
- This plan specifically targeted stats repositories in stats-related controllers

**Verification readiness:**
- Ready for verification that "No controller directly accesses database for stats"
- Controller tests may need updating to mock repository layer

---
*Phase: 02-service-layer-extraction*
*Plan: 11*
*Completed: 2026-02-04*
