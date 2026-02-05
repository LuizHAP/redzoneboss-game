---
status: diagnosed
phase: 02-service-layer-extraction
source: 02-01-SUMMARY.md, 02-02-SUMMARY.md, 02-03-SUMMARY.md, 02-04-SUMMARY.md, 02-05-SUMMARY.md, 02-06-SUMMARY.md, 02-07-SUMMARY.md, 02-08-SUMMARY.md, 02-09-SUMMARY.md, 02-10-SUMMARY.md, 02-11-SUMMARY.md, 02-12-SUMMARY.md, 02-13-SUMMARY.md, 02-14-SUMMARY.md
started: 2026-02-05T19:30:00Z
updated: 2026-02-06T00:15:00Z
---

## Current Test

[testing complete]

## Tests

### 1. All Backend Tests Pass

expected: Running `npm run test:backend` executes all backend tests successfully. Expected: 700+ tests pass (currently 707 passing tests). This confirms that service extraction didn't break existing functionality.
result: pass

### 2. Schedule Generation API Works

expected: |
Navigate to http://localhost:3001/api/schedule/generate
POST request with seasonId generates a complete 256-game schedule
Each team plays 8 home games and 8 away games
Response includes all 256 games with dates, home/away teams, venues
result: skipped
reason: Not tested during this session

### 3. Standings Calculation API Works

expected: |
Navigate to http://localhost:3001/api/standings
GET request returns current standings grouped by conference/division
Each team shows: wins, losses, ties, win percentage, streak
Tiebreakers applied correctly (head-to-head, division record, conference record)
result: skipped
reason: Not tested during this session

### 4. Live Game Play Execution Works

expected: |
During a live game, call POST /api/simulation/game/:gameId/play
Request includes playType (run, pass, fieldGoal, punt)
Response includes updated game state (new down, distance, yardline, score)
Play result recorded in game history
result: issue
reported: |

- Issue 1: "executeLivePlay threw 'not yet implemented' error during gameplay. Downs not changing, stuck in Q1."
- Issue 2: "Worker state not persisted after executeLivePlay - possession not saved."
- Issue 3: "Possession change bug - team scored 3 consecutive touchdowns without possession changing to opponent."
- Issue 4: "Yard line calculation bug after kickoff - GB returns kickoff 23 yards but appears at 'Opp 3' instead of 'Own 23'. Math doesn't work: 35+23=58, but shows as Opp 3 (yard 97). Possession flip causes yard line to be interpreted from wrong perspective."
  severity: blocker
  fixed: |
- Fix 1: Restored old monolith (2,619 lines) temporarily. Updated BackgroundGameSimulationFacade to delegate executeLivePlay.
- Fix 2: Added `this.workers.set(gameId, worker);` to save worker state after each play execution.
- Fix 3: Fixed possession flip logic from `worker.possession = worker.possession === 'home' ? 'away' : 'home'` to `worker.possession = scoringTeam === 'home' ? 'away' : 'home'`. This ensures receiving team gets possession after kickoff, not the scoring team.
- Fix 4: NOT FIXED - Root cause identified: Line 683 in backgroundGameSimulation.ts calculates yardLine from kicking team's perspective before possession flips. Should calculate from receiving team's perspective. Formula should be: `worker.yardLine = kickoffResult.yards` (receiving team's yard line) NOT `worker.yardLine + kickoffResult.yards` (kicking team's yard line + return).

### 5. Background Game Simulation Works

expected: |
Navigate to http://localhost:3001/api/simulation/week/start
POST request starts background simulation for all unplayed games in week
Status endpoint /api/simulation/status shows simulation progress
Games complete with realistic results (scores, stats recorded)
result: issue
reported: "GB 41-31 NYG but GB shows 0 possessions, NYG shows 23 possessions. Same possession tracking bug as Test 4 - possession counts are inverted. Games were simulated before possession fix was committed (fix only in working directory, not committed yet). Background simulation completed, games show realistic scores and progression, but stats have the possession bug."
severity: major
note: "This is the SAME bug as Test 4 (possession tracking inverted). Fix already implemented locally but not committed. After committing possession fix, this should pass."

### 6. Playoff Bracket Generation Works

expected: |
After regular season complete, call GET /api/schedule/playoffs
Response includes complete playoff bracket with seeding
Division winners ranked 1-4, wild cards ranked 5-7 in each conference
Wild card weekend, divisional, championship, Super Bowl matchups shown
result: skipped
reason: Season not complete, unable to test playoff bracket generation

### 7. Roster Transaction API Works

expected: |
Call POST /api/roster/sign to sign a free agent player
Request includes playerId and teamId
Response includes updated roster with new player
Salary cap validated (cannot exceed $255.4M)
result: skipped
reason: User chose to skip this test

### 8. Player Stats API Works

expected: |
Call GET /api/stats/leaders to get league leaders
Response includes top players by passing yards, rushing yards, receptions, etc.
Stats grouped by position (QB, RB, WR, etc.)
Each player shows: name, team, stats, ranking
result: pass
note: "API endpoint works correctly and returns stats. Issue found: Only 5-6 games simulated per week instead of 16 (all teams). This is a data/flow issue, NOT a service extraction issue. Week 1 had 5 games, Week 2 had 6 games. Some teams have 3 games played, others have fewer. Seahawks ranked 1st despite fewer games. Root cause: Not all weekly games are being simulated automatically. This is a SEPARATE gap from Phase 2 service extraction."

### 9. Team Stats API Works

expected: |
Call GET /api/stats/team/:teamId to get team statistics
Response includes team offensive and defensive stats
Points for, points against, point differential shown
League rankings included (e.g., "5th in points scored")
result: pass

### 10. Old Monolithic Files Deleted

expected: |
Verify old monolithic files no longer exist:

- packages/backend/src/services/backgroundGameSimulation.ts (2,619 lines) - DELETED
- packages/backend/src/services/backgroundGameSimulation/databaseOperations.ts (209 lines) - DELETED
  Only new focused services remain (all under 150 lines each)
  result: issue
  reported: "Old monolith (backgroundGameSimulation.ts) was restored temporarily to fix executeLivePlay. File exists again (2,619 lines). This is temporary - gap closure plan needed to reimplement properly."
  severity: major
  fixed: "Known temporary workaround. Old monolith restored to unblock gameplay. Gap closure plan 02-15 needed: reimplement executeLivePlay using MatchEngine + GameState, then delete old monolith permanently."

## Summary

total: 10
passed: 3
issues: 4
pending: 0
skipped: 4

## Gaps

- truth: "executeLivePlay works for live games (user-controlled gameplay)"
  status: failed
  reason: "executeLivePlay was not implemented in facade, throwing 'not yet implemented' error"
  severity: blocker
  test: 4
  root_cause: "Plan 02-13 deleted old monolith (2,619 lines) but executeLivePlay requires complex state management not migrated to new services. Facade threw error instead of delegating."
  fixed: "Restored old monolith temporarily. BackgroundGameSimulationFacade now delegates executeLivePlay to old code. Gameplay works. Gap closure needed: reimplement using MatchEngine + GameState."
  artifacts:
  - path: "packages/backend/src/services/backgroundGameSimulation.ts"
    issue: "Old monolith restored (2,619 lines) - temporary workaround"
    action: "Delete after gap closure plan 02-15 implements executeLivePlay properly"
    missing:
  - "Implement executeLivePlay using MatchEngine + GameState instead of old monolith"
  - "Create gap closure plan 02-15 to refactor executeLivePlay properly"
  - "Delete old monolith after proper implementation"

- truth: "Old monolithic code deleted (no duplicate code paths)"
  status: failed
  reason: "Old monolith (backgroundGameSimulation.ts) was restored to fix executeLivePlay blocker"
  severity: major
  test: 10
  root_cause: "executeLivePlay broke gameplay, requiring urgent fix. Old monolith restored as temporary workaround."
  fixed: "Known temporary state. Old monolith restored (2,619 lines) to unblock gameplay. Will be deleted after gap closure plan 02-15."
  artifacts:
  - path: "packages/backend/src/services/backgroundGameSimulation.ts"
    issue: "File exists (2,619 lines) - temporary workaround"
    action: "Delete after plan 02-15 implements executeLivePlay properly"
    missing:
  - "Gap closure plan 02-15: Implement executeLivePlay using MatchEngine"
  - "Delete old monolith after proper implementation"
  - "Verify no duplicate code paths"

- truth: "Yard line calculation correct after kickoff (field position makes mathematical sense)"
  status: failed
  reason: "User reported: GB returns kickoff 23 yards but appears at 'Opp 3' instead of 'Own 23'. Math: 35+23=58, but shows as Opp 3 (yard 97)"
  severity: blocker
  test: 4
  root_cause: "Line 683 calculates yardLine from kicking team's perspective BEFORE possession flips. Formula `worker.yardLine + kickoffResult.yards` adds return yards to kicking team's position (35+23=58), then possession flips to receiving team who interprets yard 58 as 'Opp 42'. Should be: receiving team's yard line = return yards (23)."
  artifacts:
  - path: "packages/backend/src/services/backgroundGameSimulation.ts"
    line: 683
    issue: "yardLine calculation from wrong perspective before possession flip"
    action: "Change formula to calculate from receiving team's perspective"
    missing:
  - "Fix line 683: Use receiving team's perspective for yard line after kickoff"
  - "Formula should be: `worker.yardLine = kickoffResult.yards` (return distance = receiving team's yard line)"
  - "Verify yard line calculation for all kickoff scenarios (opening, after TD, after safety)"

### 2. Schedule Generation API Works

expected: |
Navigate to http://localhost:3001/api/schedule/generate
POST request with seasonId generates a complete 256-game schedule
Each team plays 8 home games and 8 away games
Response includes all 256 games with dates, home/away teams, venues
result: pending

### 3. Standings Calculation API Works

expected: |
Navigate to http://localhost:3001/api/standings
GET request returns current standings grouped by conference/division
Each team shows: wins, losses, ties, win percentage, streak
Tiebreakers applied correctly (head-to-head, division record, conference record)
result: pending

### 4. Live Game Play Execution Works

expected: |
During a live game, call POST /api/simulation/game/:gameId/play
Request includes playType (run, pass, fieldGoal, punt)
Response includes updated game state (new down, distance, yardline, score)
Play result recorded in game history
result: pending

### 5. Background Game Simulation Works

expected: |
Navigate to http://localhost:3001/api/simulation/week/start
POST request starts background simulation for all unplayed games in week
Status endpoint /api/simulation/status shows simulation progress
Games complete with realistic results (scores, stats recorded)
result: issue
reported: "GB 41-31 NYG but GB shows 0 possessions, NYG shows 23 possessions. Same possession tracking bug as Test 4 - possession counts are inverted. Games were simulated before possession fix was committed (fix only in working directory, not committed yet). Background simulation completed, games show realistic scores and progression, but stats have the possession bug."
severity: major
note: "This is the SAME bug as Test 4 (possession tracking inverted). Fix already implemented locally but not committed. After committing possession fix, this should pass."

### 6. Playoff Bracket Generation Works

expected: |
After regular season complete, call GET /api/schedule/playoffs
Response includes complete playoff bracket with seeding
Division winners ranked 1-4, wild cards ranked 5-7 in each conference
Wild card weekend, divisional, championship, Super Bowl matchups shown
result: skipped
reason: Season not complete, unable to test playoff bracket generation

### 7. Roster Transaction API Works

expected: |
Call POST /api/roster/sign to sign a free agent player
Request includes playerId and teamId
Response includes updated roster with new player
Salary cap validated (cannot exceed $255.4M)
result: skipped
reason: User chose to skip this test

### 8. Player Stats API Works

expected: |
Call GET /api/stats/leaders to get league leaders
Response includes top players by passing yards, rushing yards, receptions, etc.
Stats grouped by position (QB, RB, WR, etc.)
Each player shows: name, team, stats, ranking
result: pass
note: "API endpoint works correctly and returns stats. Issue found: Only 5-6 games simulated per week instead of 16 (all teams). This is a data/flow issue, NOT a service extraction issue. Week 1 had 5 games, Week 2 had 6 games. Some teams have 3 games played, others have fewer. Seahawks ranked 1st despite fewer games. Root cause: Not all weekly games are being simulated automatically. This is a SEPARATE gap from Phase 2 service extraction."

### 9. Team Stats API Works

expected: |
Call GET /api/stats/team/:teamId to get team statistics
Response includes team offensive and defensive stats
Points for, points against, point differential shown
League rankings included (e.g., "5th in points scored")
result: pass

### 10. Old Monolithic Files Deleted

expected: |
Verify old monolithic files no longer exist:

- packages/backend/src/services/backgroundGameSimulation.ts (2,619 lines) - DELETED
- packages/backend/src/services/backgroundGameSimulation/databaseOperations.ts (209 lines) - DELETED
  Only new focused services remain (all under 150 lines each)
  result: issue
  reported: "Old monolith (backgroundGameSimulation.ts) was restored temporarily to fix executeLivePlay blocker. File exists again (2,619 lines). This is temporary - gap closure plan needed to reimplement properly."
  severity: major
  fixed: "Known temporary workaround. Old monolith restored to unblock gameplay. Gap closure plan 02-15 needed: reimplement executeLivePlay using MatchEngine + GameState, then delete old monolith permanently."

## Summary

total: 10
passed: 0
issues: 0
pending: 10
skipped: 0

## Gaps

- truth: "executeLivePlay works for live games (user-controlled gameplay)"
  status: failed
  reason: "executeLivePlay was not implemented in facade, throwing 'not yet implemented' error"
  severity: blocker
  test: 4
  root_cause: "Plan 02-13 deleted old monolith (2,619 lines) but executeLivePlay requires 6 capabilities NOT migrated to new services: (1) Worker state persistence across HTTP requests, (2) Player/team data loading, (3) NFL-realistic play execution logic (584 lines), (4) Stats tracking, (5) Database operations, (6) Game flow orchestration. MatchEngine only supports batch simulation, not play-by-play execution."
  artifacts:
    - path: "packages/backend/src/services/backgroundGameSimulation.ts"
      issue: "Old monolith restored (2,619 lines) - contains executeLivePlay lines 2066-2650"
      action: "Delete after gap closure plan 02-15 implements executeLivePlay properly"
    - path: "packages/backend/src/services/backgroundGameSimulation/BackgroundGameSimulationFacade.ts"
      line: 234-235
      issue: "Delegates executeLivePlay to old monolith with TEMPORARY comment"
    - path: "packages/backend/src/services/backgroundGameSimulation/GameStateService.ts"
      issue: "Basic state CRUD only, no orchestration or play execution"
    - path: "packages/backend/src/simulation/matchEngine/index.ts"
      issue: "Only has simulate() for full game execution, no play-by-play API"
  missing:
    - "Create LiveGameService (~300 lines) for state persistence across HTTP requests"
    - "Extract 584 lines of NFL play logic from old monolith to playExecution/nflPlayLogic.ts"
    - "Implement executeLivePlay in Facade using extracted logic"
    - "Coordinate: GameStateService + PlayExecutionService + StatsTracking"
    - "Delete old monolith after proper implementation (estimated 6-8 hours)"
  debug_session: ".planning/debug/execute-live-play-gap.md"

- truth: "Old monolithic code deleted (no duplicate code paths)"
  status: failed
  reason: "Old monolith (backgroundGameSimulation.ts) was restored to fix executeLivePlay blocker"
  severity: major
  test: 10
  root_cause: "executeLivePlay broke gameplay, requiring urgent fix. Old monolith restored as temporary workaround. Gap closure plan 02-15 needed: reimplement executeLivePlay with proper architecture using new services + extracted NFL play logic."
  artifacts:
    - path: "packages/backend/src/services/backgroundGameSimulation.ts"
      issue: "File exists (2,619 lines) - temporary workaround"
      action: "Delete after plan 02-15 implements executeLivePlay properly"
  missing:
    - "Gap closure plan 02-15: Implement executeLivePlay using LiveGameService + extracted NFL logic"
    - "Delete old monolith after proper implementation"
    - "Verify no duplicate code paths"
  debug_session: ".planning/debug/execute-live-play-gap.md"

- truth: "Yard line calculation correct after kickoff (field position makes mathematical sense)"
  status: failed
  reason: "User reported: GB returns kickoff 23 yards but appears at 'Opp 3' instead of 'Own 23'. Math: 35+23=58, but shows as Opp 3 (yard 97)"
  severity: blocker
  test: 4
  root_cause: "TWO-PART BUG: (1) Lines 658, 782, 821, 927, 2225, 2369, 2405, 2529 set yardline=35 for ALL kickoffs, but yardline is always from HOME perspective (away kicking from their 35 should be yardline=65). (2) Line 1366 in executePlay hardcodes startAt=35, ignoring worker.yardLine entirely. Combined bug causes wrong field position display."
  artifacts:
    - path: "packages/backend/src/services/backgroundGameSimulation.ts"
      lines: ["658", "782", "821", "927", "2225", "2369", "2405", "2529"]
      issue: "Set yardline=35 regardless of which team is kicking (wrong when away kicks)"
      action: "Change to: worker.yardLine = kickingTeam === 'home' ? 35 : 65;"
    - path: "packages/backend/src/services/backgroundGameSimulation.ts"
      line: 1366
      issue: "Hardcoded startAt=35 ignores worker.yardLine"
      action: "Change to: const startAt = worker.yardLine;"
  missing:
    - "Fix 8 kickoff yardline assignments (lines 658, 782, 821, 927, 2225, 2369, 2405, 2529)"
    - "Fix executePlay line 1366 to use worker.yardLine instead of hardcoded 35"
    - "Handle touchback correctly (receiving team's 25 = yardline 75 for home, 25 for away)"
    - "Test all kickoff scenarios: opening, after TD, after FG, after safety, halftime, OT"
  debug_session: ".planning/debug/kickoff-yardline-bug.md"

- truth: "Possession tracking counts correctly (team with ball gets credited)"
  status: failed
  reason: "GB scored 41 points but shows 0 possessions. NYG scored 31 points but shows 23 possessions. Possession counts inverted."
  severity: major
  test: 4
  root_cause: "Commit 60cf553 introduced bug: recordPossession calls use `worker.possession === 'home' ? worker.homeTeamId : worker.awayTeamId` which credits the team that CURRENTLY has possession (after flip), not the team that JUST HAD possession. Fixed by inverting the logic to `worker.possession === 'home' ? worker.awayTeamId : worker.homeTeamId`."
  artifacts:
    - path: "packages/backend/src/services/backgroundGameSimulation.ts"
      lines: ["691", "771", "810", "849", "860", "929", "942", "2259"]
      issue: "All 8 recordPossession calls using wrong formula (crediting current possession instead of opposite)"
      action: "FIXED - All 8 locations now use inverted formula (opposite team)"
    - commit: "60cf553"
      issue: "Introduced possession tracking bug with incorrect formula"
  missing:
    - "FIXED locally - not yet committed. Commit the possession tracking fix."
    - "Re-run UAT Test 5 to verify possession counts are now balanced"
    - "All 8 locations verified correct: opening kickoff, turnover on downs, TD+XP, FG+kickoff, punt, safety, 2nd half kickoff"
  debug_session: ".planning/debug/resolved/possession-tracking-inverted.md"

- truth: "All 16 weekly games are simulated (each team plays once per week)"
  status: failed
  reason: "Only 5-6 games simulated per week instead of 16. Week 1 had 5 games, Week 2 had 6 games. Some teams have 3 games played, others have fewer. Seahawks ranked 1st despite fewer games."
  severity: blocker
  test: 8
  root_cause: "CRITICAL BUG in schedule generator - teams play MULTIPLE GAMES in the same week. The createNFLSchedule algorithm in scheduleHelper.ts randomly pairs home/away slots without ensuring each team plays exactly once per week. Week assignment `week = (week % 17) + 1` cycles after EVERY game creating random week distribution. Database proof: team-chi plays 4 games in week 2, team-ari plays 3 games in week 7."
  artifacts:
    - path: "packages/backend/src/services/scheduleGenerator/scheduleHelper.ts"
      lines: ["50-150"]
      issue: "createNFLSchedule algorithm doesn't track which teams played each week"
      action: "Complete rewrite needed - for each week 1-17: select 16 active teams, create 8 matchups, avoid duplicate pairings"
    - path: "packages/backend/src/db/schema.ts"
      issue: "Games table shows impossible schedules (teams playing multiple times per week)"
  missing:
    - "Redesign schedule algorithm to ensure each team plays exactly ONCE per week (except bye week)"
    - "For each week 1-17: select 16 active teams (other 16 get bye), create 8 matchups"
    - "Track which teams have played each other to avoid duplicates"
    - "Balance home/away games (8 home, 8 away per team)"
    - "Verify with SQL: SELECT team_id, week, COUNT(*) FROM (...) GROUP BY team_id, week HAVING COUNT(*) > 1 should return 0 rows"
  debug_session: ".planning/debug/weekly-games-simulation.md"
