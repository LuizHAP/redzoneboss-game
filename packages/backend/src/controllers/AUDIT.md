# Controller Audit - Service Layer Extraction

**Date:** 2026-02-03
**Auditor:** Claude (GSD Plan 02-05)
**Objective:** Identify business logic in controllers that should be extracted to services

---

## Executive Summary

| Controller            | Lines | Status      | Business Logic | Action Required                                                        |
| --------------------- | ----- | ----------- | -------------- | ---------------------------------------------------------------------- |
| scheduleController    | 2,446 | 🔴 CRITICAL | ~400 lines     | Extract PlayoffService, reduce to HTTP layer                           |
| standingsController   | 827   | 🟡 WARNING  | ~300 lines     | Already uses StandingsCalculatorService, minimal extraction            |
| rosterController      | 916   | 🟡 WARNING  | ~600 lines     | Extract RosterService for salary cap & transactions                    |
| gamesController       | 178   | 🟢 GOOD     | ~20 lines      | Lean controller, no service needed                                     |
| playerStatsController | 623   | 🟡 WARNING  | ~450 lines     | Already uses playerStatsTrackerService, refactor large helper function |

**Total Lines:** 4,990 (5 controllers in scope)
**Business Logic Lines:** ~1,370 lines (27%)
**Target:** All controllers under 200 lines per STYLE_GUIDE.md

---

## scheduleController (2,446 lines) - CRITICAL

**Status:** 🔴 **12x over 200-line limit**

### Business Logic Found

1. **Schedule Generation (Already Extracted)**
   - Lines: 112-113
   - Status: ✅ Uses `ScheduleGeneratorService`
   - No action needed

2. **Team Stats Initialization (HTTP Concern)**
   - Lines: 116-140
   - Status: ✅ Correctly in controller (HTTP side effect)
   - No action needed

3. **Playoff Seeding Logic (~150 lines)**
   - Location: `getPlayoffSeeding()` (lines 411-533)
   - Business Logic:
     - Division winner calculation
     - Wild card determination
     - Tiebreaker sorting by wins, points for/against
   - Recommendation: **Extract to `PlayoffService`**

4. **Playoff Bracket Generation (~200 lines)**
   - Location: `generatePlayoffBracket()` (lines 539-722)
   - Business Logic:
     - Re-implements seeding logic (duplicate!)
     - Wild card matchup logic (#2 vs #7, #3 vs #6, etc.)
     - Game creation for all playoff rounds
   - Recommendation: **Extract to `PlayoffService`**

5. **Live Game Stats Calculation (~400 lines)**
   - Location: `calculateAndSavePlayerStatsFromPlays()` (lines 1155-1531)
   - Business Logic:
     - Auto-assigns missing player IDs by position
     - Weighted random WR selection based on OVR
     - Stat accumulation by play type
     - SQL upsert with arithmetic operations
   - Recommendation: **Already partially in services, consider refactoring**

6. **Play Saving Helper (~60 lines)**
   - Location: `savePlaysFromFrontend()` (lines 1536-1599)
   - Status: ❌ Database logic in controller
   - Recommendation: **Move to `GameService` or `PlayService`**

7. **Week Advancement Logic (~120 lines)**
   - Location: `advanceWeek()` (lines 1725-1883)
   - Business Logic:
     - Completes in-progress games
     - Updates team stats (W/L/T, points)
     - Recalculates season stats
   - Recommendation: **Extract to `SeasonService.advanceWeek()`**

8. **Season Reset Logic (~110 lines)**
   - Location: `resetSeason()` (lines 1889-1998)
   - Business Logic:
     - Cascading deletes (plays → teamGameStats → games → teamStats → playerStats)
     - Schedule regeneration
   - Recommendation: **Extract to `SeasonService.resetSeason()`**

### Recommendation

**Create `PlayoffService`** with:

- `calculatePlayoffSeeding(seasonId)` - Division winners + wild cards
- `generatePlayoffBracket(seasonId)` - Create playoff games
- `getPlayoffBracket(seasonId)` - Fetch + enhance with team details

**Create `SeasonManagementService`** with:

- `advanceWeek(seasonId)` - Complete games, update stats, increment week
- `resetSeason(seasonId)` - Clear data, regenerate schedule

**Move to `GameService` or `PlayService`:**

- `savePlaysFromFrontend()` - Database operations
- `saveTeamGameStatsFromFrontend()` - Database operations

**Expected Reduction:** 2,446 → ~400 lines (84% reduction)

---

## standingsController (827 lines) - WARNING

**Status:** 🟡 **4x over 200-line limit**

### Business Logic Found

1. **Standings Calculation (Already Extracted)**
   - Lines: 64-103
   - Status: ✅ Uses `StandingsCalculatorService.calculateDivisionStandings()`
   - No action needed

2. **League Rankings (~200 lines)**
   - Location: `getLeagueRankings()` (lines 119-186)
   - Business Logic:
     - Complex SQL join with team + teamStats
     - Win percentage calculation
     - Point differential calculation
   - Recommendation: **Extract to `StandingsCalculatorService.getLeagueRankings()`**

3. **Team Stats Aggregation (~150 lines)**
   - Location: `getTeamStats()` (lines 192-310)
   - Business Logic:
     - Complex SQL aggregation (SUM, COALESCE)
     - Games played counting
     - Note generation for missing stats
   - Recommendation: **Extract to `TeamStatsService.getTeamStats()`**

4. **Team Games with Play Counts (~60 lines)**
   - Location: `getTeamGames()` (lines 359-422)
   - Business Logic:
     - Async iteration to count plays per game
     - Result calculation (win/loss/tie)
   - Recommendation: **Extract to `TeamStatsService.getTeamGamesWithPlays()`**

5. **Head-to-Head Comparison (~100 lines)**
   - Location: `compareTeams()` (lines 709-804)
   - Business Logic:
     - Head-to-head record calculation
     - Game retrieval with filters
   - Recommendation: **Extract to `TeamStatsService.compareTeams()`**

### Recommendation

**Extend `StandingsCalculatorService`:**

- Add `getLeagueRankings(seasonId, filters)` method
- Already imports repositories, can handle SQL joins

**Create `TeamStatsService`:**

- `getTeamStats(teamId, seasonId)` - Aggregated stats
- `getTeamGamesWithPlays(teamId, seasonId)` - Games with play counts
- `compareTeams(teamId1, teamId2, seasonId)` - Head-to-head record

**Expected Reduction:** 827 → ~250 lines (70% reduction)

---

## rosterController (916 lines) - WARNING

**Status:** 🟡 **4.5x over 200-line limit**

### Business Logic Found

1. **Salary Cap Constants (Lines 8-20)**
   - Status: ✅ Correctly in controller (HTTP layer concern)
   - No action needed - these are NFL rules, not business logic

2. **Roster Grouping (Lines 62-76)**
   - Status: ❌ Array manipulation in controller
   - Recommendation: **Move to `RosterService.getTeamRoster()`**

3. **Roster Limits Validation (~50 lines)**
   - Location: `updatePlayerStatus()` (lines 148-163)
   - Business Logic:
     - Active roster count check
     - Practice squad count check
   - Recommendation: **Move to `RosterService.validateRosterLimits()`**

4. **Depth Chart Management (~70 lines)**
   - Location: `updateTeamLineup()` (lines 326-362)
   - Business Logic:
     - Batch update players (reset all, then set starters)
     - Depth chart position assignment
   - Recommendation: **Move to `RosterService.updateLineup()`**

5. **Salary Cap Calculations (~150 lines)**
   - Location: `signPlayer()`, `getSalaryCap()`
   - Business Logic:
     - Current salary calculation
     - Cap space validation
     - Overage detection
   - Recommendation: **Move to `RosterService.SalaryCapManager`**

6. **Free Agent Validation (~50 lines)**
   - Location: `signPlayer()` (lines 420-435)
   - Business Logic:
     - Verify player is free agent (teamId null or status free_agent)
   - Recommendation: **Move to `RosterService.validateFreeAgentStatus()`**

7. **Trade Validation & Execution (~150 lines)**
   - Location: `tradePlayer()` (lines 614-702)
   - Business Logic:
     - Salary impact calculation for both teams
     - Cap space validation for both teams
     - Batch player updates
   - Recommendation: **Move to `TradeService.executeTrade()`**

### Recommendation

**Create `RosterService`:**

- `getTeamRoster(teamId)` - Fetch + group by status
- `validateRosterSize(teamId)` - Check roster limits
- `updatePlayerStatus(playerId, status)` - With validation
- `updateLineup(teamId, starterIds, depthChart)` - Manage depth chart
- `getSalaryCap(teamId)` - Calculate cap usage

**Create `TradeService`:**

- `validateTrade(tradeRequest)` - Check cap space, roster limits
- `executeTrade(trade)` - Execute with validation

**Expected Reduction:** 916 → ~300 lines (67% reduction)

---

## gamesController (178 lines) - GOOD

**Status:** 🟢 **Under 200-line limit**

### Business Logic Found

1. **Get Game By ID (Lines 12-37)**
   - Status: ✅ Pure HTTP - request parsing, error mapping
   - No action needed

2. **Get Game Details (Lines 43-121)**
   - Status: ⚠️ Has SQL joins, but acceptable
   - Business Logic:
     - Parallel queries for home/away team + stadium
     - Response formatting
   - Recommendation: **Optional extraction if pattern repeats**

3. **Get Game Plays (Lines 127-178)**
   - Status: ✅ Pure HTTP - fetches and formats
   - No action needed

### Recommendation

**No service extraction needed.** Controller is already a thin HTTP layer:

- Request parsing (gameId from params)
- Database fetches (simple queries)
- Response formatting
- Error mapping (NotFoundError)

**Optional future improvement:**

- Extract `getGameDetails()` to `GameService.getGameWithDetails()` if other controllers need similar data

**Expected Reduction:** 178 → 150 lines (16% reduction - optional)

---

## playerStatsController (623 lines) - WARNING

**Status:** 🟡 **3x over 200-line limit**

### Business Logic Found

1. **getUserTeamPlayerForStats Helper (~450 lines)**
   - Location: Lines 15-463
   - Business Logic:
     - Complex queries for QB, RB, K, WR stats
     - Rank calculation across all players
     - Duplicate detection vs top 10 leaders
     - Fallback to placeholder when no stats
   - Status: ❌ Massive helper function in controller
   - Recommendation: **Extract to `PlayerStatsService.getUserTeamPlayerStats()`**

2. **Stat Leaders (Already Extracted)**
   - Lines: 469-493
   - Status: ✅ Uses `playerStatsTrackerService.getTopStatLeaders()`
   - No action needed

3. **Player Stats (Already Extracted)**
   - Lines: 499-521
   - Status: ✅ Uses `playerStatsTrackerService.getPlayerSeasonStats()`
   - No action needed

4. **Recalculate Stats (~50 lines)**
   - Location: `recalculateSeasonStats()` (lines 566-623)
   - Business Logic:
     - Cascading delete of playerStats
     - Iterates all games, calls scheduleController helper
     - Status: ❌ Imports from scheduleController (circular dependency risk)
   - Recommendation: **Move to `PlayerStatsService.recalculateSeasonStats()`**

### Recommendation

**Extract `getUserTeamPlayerForStats` to service:**

- Create `PlayerStatsService.getUserTeamPlayerStats(seasonId, userId, leaders)`
- Already imports database, can handle queries
- Reduces controller from 623 → ~200 lines

**Move recalculation to service:**

- Add `PlayerStatsService.recalculateSeasonStats(seasonId)`
- Removes circular dependency on scheduleController

**Expected Reduction:** 623 → 200 lines (68% reduction)

---

## Priorities

### High Priority (Critical Blockers)

1. **scheduleController** - 12x over limit, most business logic
   - Extract `PlayoffService`
   - Extract `SeasonManagementService`
   - Move play/team stats helpers to existing services

### Medium Priority (Code Quality)

2. **rosterController** - 4.5x over limit, complex business logic
   - Extract `RosterService`
   - Extract `TradeService`
   - Reduce to salary cap constants + HTTP handling

3. **playerStatsController** - 3x over limit, circular dependency
   - Extract helper function to `PlayerStatsService`
   - Move recalculation to service

4. **standingsController** - 4x over limit, but mostly SQL aggregation
   - Extend `StandingsCalculatorService` with new methods
   - Create `TeamStatsService` for team-specific queries

### Low Priority (Already Good)

5. **gamesController** - Under limit, thin HTTP layer
   - No action needed, optional cleanup

---

## Extraction Strategy

### Pattern for Service Extraction

1. **Identify Business Logic:**
   - Database queries (db.select, db.insert, db.update)
   - Complex calculations (rankings, aggregations)
   - Data transformations (grouping, filtering)

2. **Keep in Controller (HTTP Concerns):**
   - Request body parsing (req.body, req.params, req.query)
   - Validation (throw BadRequestError for invalid input)
   - Response formatting (res.json, res.status)
   - Error mapping (throw NotFoundError, ValidationError)

3. **Service Interface:**
   - Constructor injects repositories
   - Methods return domain objects (not HTTP responses)
   - Throws domain errors (NotFoundError, ValidationError)
   - Controller maps to HTTP status codes

### Example Pattern

**Before (Controller):**

```typescript
export async function getStandings(req: Request, res: Response) {
  const db = getDatabase();
  const teams = await db.select().from(teams).where(...);
  const sorted = teams.sort((a, b) => ...); // Business logic!
  res.json({ success: true, data: sorted });
}
```

**After (Controller → Service):**

```typescript
// Service
class StandingsService {
  async getStandings(seasonId: string): Promise<Standing[]> {
    const teams = await this.teamRepo.findBySeason(seasonId);
    return this.sortByRecord(teams); // Business logic here
  }
}

// Controller
export async function getStandings(req: Request, res: Response) {
  const { seasonId } = req.query;
  const service = getStandingsService();
  const standings = await service.getStandings(seasonId);
  res.json({ success: true, data: standings }); // Only HTTP
}
```

---

## Next Steps

1. ✅ **Audit Complete** - This document
2. **Extract RosterService** (if business logic > 50 lines) - Task 2
3. **Extract GameService** (if business logic > 50 lines) - Task 3
4. **Update Remaining Controllers** - Task 4
5. **Verify API Compatibility** - Task 5

---

**Summary:** 5 controllers audited, 4 require service extraction, ~1,370 lines of business logic identified for extraction to services.
