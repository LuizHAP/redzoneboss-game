-- Verification queries for schedule generation
-- Run these after generating a schedule to verify correctness

-- Query 1: Verify no team plays more than once in any week
-- Expected: Empty result (no violations)
SELECT team_id, week, COUNT(*) as game_count
FROM (
  SELECT home_team_id as team_id, week FROM games
  UNION ALL
  SELECT away_team_id as team_id, week FROM games
) subquery
GROUP BY team_id, week
HAVING COUNT(*) > 1;

-- Query 2: Verify each week has exactly 16 games
-- Expected: 17 rows, each with game_count = 16
SELECT week, COUNT(*) as game_count
FROM games
GROUP BY week
ORDER BY week;

-- Query 3: Verify each team has exactly 8 home games
-- Expected: Empty result (all teams have 8 home games)
SELECT home_team_id as team_id, COUNT(*) as home_games
FROM games
GROUP BY home_team_id
HAVING COUNT(*) != 8;

-- Query 4: Verify each team has exactly 8 away games
-- Expected: Empty result (all teams have 8 away games)
SELECT away_team_id as team_id, COUNT(*) as away_games
FROM games
GROUP BY away_team_id
HAVING COUNT(*) != 8;

-- Query 5: Verify total games = 256 (32 teams * 16 games / 2)
-- Expected: 256
SELECT COUNT(*) as total_games FROM games;

-- Query 6: Check for duplicate matchups (teams playing twice)
-- Expected: Empty result (no duplicate matchups)
SELECT
  CASE
    WHEN home_team_id < away_team_id THEN home_team_id || '-' || away_team_id
    ELSE away_team_id || '-' || home_team_id
  END as matchup,
  COUNT(*) as occurrences
FROM games
GROUP BY matchup
HAVING COUNT(*) > 1;
