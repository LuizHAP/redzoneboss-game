# Player Stats System Documentation

## Overview

The Player Stats System is a comprehensive statistics tracking and progression system that:
- **Tracks** detailed player performance across seasons
- **Impacts** player development and OVR progression
- **Calculates** performance ratings and market value
- **Displays** stat leaders and rankings in the standings

## Architecture

### Database Schema

The `player_stats` table stores per-season statistics for each player:

```sql
CREATE TABLE player_stats (
  player_id TEXT NOT NULL,
  season_id TEXT NOT NULL,
  games_played INTEGER DEFAULT 0,

  -- Passing Stats (QB)
  passing_yards INTEGER DEFAULT 0,
  passing_touchdowns INTEGER DEFAULT 0,
  interceptions INTEGER DEFAULT 0,
  completions INTEGER DEFAULT 0,
  attempts INTEGER DEFAULT 0,

  -- Rushing Stats (RB, QB, WR)
  rushing_yards INTEGER DEFAULT 0,
  rushing_touchdowns INTEGER DEFAULT 0,
  carries INTEGER DEFAULT 0,

  -- Receiving Stats (WR, TE, RB)
  receiving_yards INTEGER DEFAULT 0,
  receiving_touchdowns INTEGER DEFAULT 0,
  receptions INTEGER DEFAULT 0,
  targets INTEGER DEFAULT 0,

  -- Defense Stats (DL, LB, DB)
  tackles INTEGER DEFAULT 0,
  sacks REAL DEFAULT 0,
  forced_fumbles INTEGER DEFAULT 0,
  defensive_interceptions INTEGER DEFAULT 0,

  -- Kicking Stats (K, P)
  field_goals_made INTEGER DEFAULT 0,
  field_goals_attempted INTEGER DEFAULT 0,
  extra_points_made INTEGER DEFAULT 0,
  extra_points_attempted INTEGER DEFAULT 0,

  PRIMARY KEY (player_id, season_id)
);
```

## Core Components

### 1. PlayerStatsTrackerService

Location: `packages/backend/src/services/playerStatsTracker/`

#### Key Methods

**`updateStat(playerId, seasonId, statType, value)`**
- Updates a single stat for a player
- Creates new record if doesn't exist

**`batchUpdateStats(playerId, seasonId, updates)`**
- Efficiently updates multiple stats at once
- Preferred method for game simulation

**`incrementGamesPlayed(playerId, seasonId)`**
- Increments games played counter

**`getTopStatLeaders(seasonId, limit)`**
- Returns top stat leaders across all categories
- Used for standings leaderboards

**`calculateStatImpact(stats, position)`**
- Calculates performance rating (0-100)
- Determines development bonus (-2 to +3 OVR)
- Estimates contract market value

**`getPlayerSeasonStats(playerId, seasonId)`**
- Gets complete stats for a player's season

### 2. API Endpoints

**GET `/api/player-stats/leaders/:seasonId`**
- Returns top stat leaders
- Query param: `limit` (default: 10)
- Response includes 9 stat categories

**GET `/api/player-stats/:playerId/:seasonId`**
- Returns player stats + performance impact
- Includes development bonus and market value

**POST `/api/player-stats/update`**
- Update single stat (admin/testing)
- Body: `{ playerId, seasonId, statType, value }`

**POST `/api/player-stats/batch-update`**
- Batch update stats (admin/testing)
- Body: `{ playerId, seasonId, updates: {...} }`

## Performance Rating Calculation

### Quarterback (QB)

```typescript
performanceRating =
  (yardsPerGame / 3) +          // 300 YPG = 100 pts
  (tdRate * 1000) +              // 5% TD rate = 50 pts
  ((1 - intRate) * 40) +         // Low INT rate = 40 pts
  (completionPct * 30)           // 70% comp = 21 pts
```

**Development Bonus:**
- 85+ rating: +3 OVR
- 75-84: +2 OVR
- 65-74: +1 OVR
- <40: -1 OVR
- <30: -2 OVR

### Running Back (RB)

```typescript
performanceRating =
  (yardsPerGame / 1.5) +         // 150 YPG = 100 pts
  (yardsPerCarry * 15) +         // 6 YPC = 90 pts
  (tdRate * 20)                  // 1 TD/game = 20 pts
```

### Wide Receiver / Tight End (WR/TE)

```typescript
performanceRating =
  (yardsPerGame / 1.2) +         // 120 YPG = 100 pts
  (yardsPerReception * 5) +      // 15 YPR = 75 pts
  (catchRate * 40) +             // 75% = 30 pts
  (tdRate * 15)                  // 1 TD/game = 15 pts
```

### Defensive Players

```typescript
performanceRating =
  (tacklesPerGame * 8) +         // 10 tackles/game = 80 pts
  (sacksPerGame * 40) +          // 1 sack/game = 40 pts
  (turnovers * 3)                // Each turnover = 3 pts
```

**Development Bonus:**
- 80+ rating: +3 OVR
- 70-79: +2 OVR
- 60-69: +1 OVR
- <35: -1 OVR

## Integration Points

### 1. Game Simulation (PlayGenerator)

After each play, stats should be updated:

```typescript
// Example: After a completed pass
await playerStatsTrackerService.batchUpdateStats(qbId, seasonId, {
  passingYards: yardsGained,
  passingTouchdowns: isTouchdown ? 1 : 0,
  attempts: 1,
  completions: 1
});

await playerStatsTrackerService.batchUpdateStats(wrId, seasonId, {
  receivingYards: yardsGained,
  receivingTouchdowns: isTouchdown ? 1 : 0,
  receptions: 1,
  targets: 1
});
```

### 2. Player Development System

At end of season, apply development bonus:

```typescript
const stats = await playerStatsTrackerService.getPlayerSeasonStats(playerId, seasonId);
const impact = playerStatsTrackerService.calculateStatImpact(stats, position);

// Apply development bonus to player OVR
const newOVR = currentOVR + impact.developmentBonus;
```

### 3. Contract Negotiations

Use market value from stat impact:

```typescript
const impact = playerStatsTrackerService.calculateStatImpact(stats, position);
const offerValue = impact.contractValue; // in millions
```

## Frontend Integration

### Standings Page Stats

Display top stat leaders in standings:

```typescript
const leaders = await fetch(`/api/player-stats/leaders/${seasonId}?limit=10`);

// Display categories:
- Passing Yards
- Passing TDs
- Rushing Yards
- Rushing TDs
- Receiving Yards
- Receiving TDs
- Tackles
- Sacks
- Interceptions
```

### Player Card Enhancement

Show season stats on player modal:

```typescript
const { stats, impact } = await fetch(`/api/player-stats/${playerId}/${seasonId}`);

// Display:
- All relevant position stats
- Performance Rating: {impact.performanceRating}/100
- Development Trend: +{impact.developmentBonus} OVR potential
- Market Value: ${impact.contractValue}M
```

## Usage Examples

### Track Stats During Game

```typescript
// QB completes 25-yard pass to WR for TD
await playerStatsTrackerService.batchUpdateStats(qbId, seasonId, {
  passingYards: 25,
  passingTouchdowns: 1,
  completions: 1,
  attempts: 1
});

await playerStatsTrackerService.batchUpdateStats(wrId, seasonId, {
  receivingYards: 25,
  receivingTouchdowns: 1,
  receptions: 1,
  targets: 1
});
```

### Get Stat Leaders

```typescript
const leaders = await playerStatsTrackerService.getTopStatLeaders('season-2027', 10);

console.log('Top Passers:', leaders.passingYards);
console.log('Top Rushers:', leaders.rushingYards);
console.log('Top Receivers:', leaders.receivingYards);
```

### Calculate Player Development

```typescript
const stats = await playerStatsTrackerService.getPlayerSeasonStats(playerId, seasonId);
if (stats) {
  const impact = playerStatsTrackerService.calculateStatImpact(stats, stats.position);

  console.log(`Performance: ${impact.performanceRating}/100`);
  console.log(`Development: ${impact.developmentBonus > 0 ? '+' : ''}${impact.developmentBonus} OVR`);
  console.log(`Market Value: $${impact.contractValue}M`);
}
```

## Testing Endpoints

```bash
# Get stat leaders for season-2027
curl http://localhost:3001/api/player-stats/leaders/season-2027?limit=5

# Get specific player stats
curl http://localhost:3001/api/player-stats/player-123/season-2027

# Update a stat (testing)
curl -X POST http://localhost:3001/api/player-stats/update \
  -H "Content-Type: application/json" \
  -d '{
    "playerId": "player-123",
    "seasonId": "season-2027",
    "statType": "passingYards",
    "value": 350
  }'
```

## Performance Considerations

- **Batch Updates:** Always use `batchUpdateStats()` over multiple `updateStat()` calls
- **Stat Leaders:** Results are not cached - consider implementing Redis cache for production
- **Database Indexes:** player_stats has composite primary key on (player_id, season_id)
- **Simulation:** Update stats every play vs end of game depends on memory constraints

## Future Enhancements

1. **Career Stats Aggregation:** Sum stats across all seasons
2. **Advanced Metrics:** Passer rating, QBR, yards per route run, etc.
3. **Seasonal Awards:** MVP, OPOY, DPOY based on stats
4. **Pro Bowl Selection:** Top performers per position
5. **Record Tracking:** Single-game, season, and career records
6. **Stats Milestones:** Achievements for 1000 yards, 10 TDs, etc.
7. **Comparative Analytics:** Player vs league average, historical comparisons

## Related Systems

- **OVR System:** Stats influence OVR via development bonus
- **Player Development:** End-of-season OVR adjustments based on performance
- **Contract System:** Market value estimation based on stat performance
- **Awards System:** (Future) MVP, All-Pro selections based on stats

## Files

- Service: `packages/backend/src/services/playerStatsTracker/`
- Controller: `packages/backend/src/controllers/playerStatsController.ts`
- Routes: `packages/backend/src/routes/playerStats.ts`
- Schema: `packages/backend/src/db/schema/playerStats.ts`
- Types: `packages/backend/src/services/playerStatsTracker/types.ts`
