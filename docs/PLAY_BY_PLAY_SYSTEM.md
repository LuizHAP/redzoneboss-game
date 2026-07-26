# Play-by-Play System Documentation

This document describes the play-by-play system in Endzone Simulator, covering how plays are generated, logged, displayed, and connected to player statistics and standings.

## Overview

The play-by-play system provides detailed commentary of football games, including:

- Player-specific play descriptions (QB throws to WR, RB runs, etc.)
- Real-time field position with actual team names
- Play outcomes with yards gained/lost
- First downs, touchdowns, turnovers, and scoring plays
- Integration with player statistics tracking for standings

## Architecture

### Data Flow

```
MatchEngine
    └── PlayGenerator (resolves plays)
            └── PlayOutcome (contains description + player IDs)
                    ├──> EventLogger (logs to SimulationEvent)
                            ├──> Frontend State (gamePlay.tsx)
                                    └──> PlayByPlayCommentary (UI display)
```

### Key Components

| Component              | Location                                                                 | Purpose                                            |
| ---------------------- | ------------------------------------------------------------------------ | -------------------------------------------------- |
| `MatchEngine`          | `packages/backend/src/simulation/MatchEngine.ts`                         | Main simulation engine that orchestrates game flow |
| `PlayGenerator`        | `packages/backend/src/simulation/PlayGenerator.ts`                       | Generates and resolves individual plays            |
| `PlayOutcome`          | `packages/shared/src/types/simulation.ts`                                | Data structure for play results                    |
| `SimulationEvent`      | `packages/shared/src/types/simulation.ts`                                | Logged event structure                             |
| `PlayByPlayCommentary` | `packages/frontend/src/components/live-game-ui/PlayByPlayCommentary.tsx` | UI component for displaying plays                  |

## Play Descriptions

### Format

Play descriptions follow this pattern:

```
[Down] & [Distance] at [Team] [YardLine]: [Play Description]
```

Examples:

- "1st & 10 at Packers 25: Drew completes short pass to Lock for 17 yards"
- "2nd & 5 at Vikings 42: Henry runs up the middle for 8 yards"
- "3rd & 7 at Opponent 35: Smith's pass intended for Davis INTERCEPTED!"

### Player Names in Descriptions

The system automatically includes player names in play descriptions:

| Play Type       | Description Format                                                                         |
| --------------- | ------------------------------------------------------------------------------------------ |
| Pass Complete   | `[QB LastName] completes [depth] pass to [Receiver LastName] for [yards] yards`            |
| Pass Incomplete | `[QB LastName]'s pass to [Receiver LastName] incomplete`                                   |
| Interception    | `[QB LastName]'s pass intended for [Receiver LastName] INTERCEPTED!`                       |
| Sack            | `[QB LastName] sacked for a loss of [yards] yards`                                         |
| Run             | `[RB LastName] runs [direction] for [yards] yards`                                         |
| Touchdown Run   | `[RB LastName] runs [direction] for [yards] yards, TOUCHDOWN!`                             |
| Touchdown Pass  | `[QB LastName] completes [depth] pass to [Receiver LastName] for [yards] yards TOUCHDOWN!` |
| Field Goal      | `[Distance]-yard field goal attempt by [Kicker LastName] is GOOD!`                         |
| Punt            | `[Punter LastName] punts [distance] yards`                                                 |

### Field Position Display

The system displays field position using actual team names instead of generic terms:

| Old Format    | New Format   |
| ------------- | ------------ |
| `own 25`      | `Packers 25` |
| `opp 42`      | `Vikings 42` |
| `team-min 25` | `Vikings 25` |
| `team-gb 42`  | `Packers 42` |

## Data Structures

### PlayOutcome

```typescript
export interface PlayOutcome {
  playType: PlayType;
  result: PlayResult;
  yardsGained: number;
  isFirstDown: boolean;
  isTurnover: boolean;
  isScoring: boolean;
  scoringType?: 'touchdown' | 'field_goal' | 'safety' | 'extra_point' | 'two_point';
  scoringTeamId?: string;
  pointsScored?: number;
  primaryPlayerId?: string; // QB for passes, RB for runs, Kicker for FGs
  secondaryPlayerId?: string; // Receiver for passes
  description: string;
  timeElapsed: number;
  // Team visual information for UI
  offenseTeamId?: string;
  offenseTeamAbbreviation?: string;
  offenseTeamPrimaryColor?: string;
  offenseTeamSecondaryColor?: string;
  offenseTeamLogoUrl?: string;
}
```

### SimulationEvent

```typescript
export interface SimulationEvent {
  timestamp: number;
  gameId: string;
  quarter: number;
  time: string;
  eventType: SimulationEventType;
  description: string;
  details: Record<string, unknown>;
}
```

### SimulationEventType

```typescript
export type SimulationEventType =
  | 'game_start'
  | 'quarter_start'
  | 'quarter_end'
  | 'halftime'
  | 'play' // Regular play
  | 'scoring' // Touchdown, FG, etc.
  | 'turnover' // Interception, fumble
  | 'penalty'
  | 'timeout'
  | 'two_minute_warning'
  | 'challenge'
  | 'injury'
  | 'substitution'
  | 'game_end';
```

## Integration with Standings

Player statistics from plays are automatically tracked and contribute to league standings:

### Tracked Statistics

| Stat Category | Fields Tracked                                                             |
| ------------- | -------------------------------------------------------------------------- |
| Passing       | attempts, completions, passingYards, passingTouchdowns, interceptions      |
| Rushing       | carries, rushingYards, rushingTouchdowns                                   |
| Receiving     | targets, receptions, receivingYards, receivingTouchdowns                   |
| Kicking       | fieldGoalsAttempted, fieldGoalsMade, extraPointsAttempted, extraPointsMade |

### API Endpoints

- `GET /api/standings/players/stats` - Player statistics leaderboard
- `GET /api/standings/rankings` - League rankings (passing, rushing, etc.)
- `GET /api/standings/team/:teamId/stats` - Team statistics

### Player Stats Service

The `playerStatsTrackerService` (`packages/backend/src/services/playerStatsTracker/index.ts`) handles:

- Batch updating player stats after each play
- Incrementing games played for active players
- Calculating career totals from game-by-game data

## Backend Implementation

### MatchEngine.ts

The main logging function in `MatchEngine.ts`:

```typescript
function logPlay(
  outcome: PlayOutcome,
  down: number,
  distance: number,
  yardLine: number,
  offenseTeamRoster: SimulationTeamRoster
): void {
  const downStr = ['', '1st', '2nd', '3rd', '4th'][down];
  const distanceStr = `& ${distance}`;
  const yardLineStr = formatFieldPosition(yardLine, offenseTeamRoster);

  const prefix = `${downStr} ${distanceStr} at ${yardLineStr}: `;
  logEvent('play', prefix + outcome.description, { outcome });
}

function formatFieldPosition(yardLine: number, roster: SimulationTeamRoster): string {
  if (yardLine > 50) {
    const oppRoster = roster.teamId === homeRoster.teamId ? awayRoster : homeRoster;
    return `${oppRoster.teamName} ${100 - yardLine}`;
  }
  return `${roster.teamName} ${yardLine}`;
}
```

### PlayGenerator.ts

Play descriptions are generated in individual play resolution methods:

- `resolvePassPlay()` - Generates QB-to-WR pass descriptions
- `resolveRunPlay()` - Generates RB run descriptions
- `resolveFieldGoal()` - Generates kicker descriptions
- `resolvePunt()` - Generates punter descriptions

## Frontend Implementation

### PlayByPlayCommentary.tsx

The main UI component for displaying plays:

```typescript
export function PlayByPlayCommentary({
  plays,
  maxPlays = 50,
  className,
  homeTeamName,
  awayTeamName,
}: PlayByPlayCommentaryProps) {
  // Renders scrollable list of PlayEvent components
}
```

### Team Name Replacement

For backward compatibility with existing game data, the frontend includes a `replaceTeamIdentifiers()` function that converts old formats:

- `team-min` → `Vikings` (or awayTeamName prop)
- `team-gb` → `Packers` (or homeTeamName prop)
- `team-[abbr]` → Actual team name

### Visual Styling

Plays are color-coded by type:

- **Scoring** (TD, FG): Green background/border
- **Turnover**: Red background/border
- **Penalty**: Yellow background/border
- **Quarter/Game Events**: Blue background/border
- **Regular Play**: Subtle white background

## Database Schema

### plays Table

```sql
CREATE TABLE plays (
  id TEXT PRIMARY KEY,
  gameId TEXT NOT NULL,
  quarter INTEGER NOT NULL,
  time TEXT NOT NULL,
  down INTEGER NOT NULL,
  distance INTEGER NOT NULL,
  yardLine INTEGER NOT NULL,
  playType TEXT NOT NULL,
  result TEXT NOT NULL,
  yardsGained INTEGER NOT NULL DEFAULT 0,
  playerId TEXT,
  description TEXT NOT NULL,
  teamId TEXT NOT NULL,
  isScoring BOOLEAN NOT NULL DEFAULT false,
  createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## API Endpoints

### Game Plays

- `GET /api/games/:gameId/plays` - Returns all plays for a game
- `GET /api/games/:gameId/plays?quarter=3` - Filter by quarter

### Response Format

```json
{
  "data": [
    {
      "id": "play-uuid",
      "quarter": 3,
      "time": "9:13",
      "down": 4,
      "distance": 12,
      "yardLine": 35,
      "playType": "field_goal",
      "result": "field_goal_good",
      "yardsGained": 0,
      "description": "54-yard field goal attempt by Carlson is GOOD!",
      "teamId": "team-gb",
      "isScoring": true
    }
  ]
}
```

## Testing

### Unit Tests

- `MatchEngine.test.ts` - Tests play logging and event generation
- `PlayGenerator.test.ts` - Tests play description generation

### E2E Tests

- `game-play.spec.ts` - Tests play-by-play display in live games

## Future Enhancements

1. **Detailed Play Graphics** - Show play diagrams (run direction, pass routes)
2. **Player Photos** - Include player headshots in play descriptions
3. **Commentary Audio** - Text-to-speech for play descriptions
4. **Historical Comparisons** - Compare current play to historical plays
5. **Clutch Moments** - Highlight game-changing plays with special formatting
