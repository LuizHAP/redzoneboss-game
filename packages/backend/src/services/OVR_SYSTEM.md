# Overall Rating (OVR) System Documentation

## Overview

The OVR (Overall Rating) system is a comprehensive player evaluation framework that impacts every aspect of the Endzone Simulator game. It provides position-specific player ratings, influences gameplay probabilities, manages team depth charts, and handles player development over time.

## Architecture

The OVR system consists of four core services:

### 1. Player Overall Rating Service (`playerOverallRating/`)

Calculates OVR for players using position-specific weighted formulas.

**Key Features:**

- Position-specific attribute weights
- Dynamic OVR calculation with detailed breakdowns
- Batch processing capabilities
- Attribute importance ranking

**Example Usage:**

```typescript
import { playerOVRService } from '@/services/playerOverallRating';

const qbAttributes = {
  armStrength: 90,
  accuracy: 92,
  vision: 88,
  composure: 90,
  scrambling: 75,
  decisionMaking: 85,
};

const ovr = playerOVRService.calculateOVR('QB', qbAttributes);
// Returns: 88

const breakdown = playerOVRService.calculateOVRWithBreakdown('QB', qbAttributes);
// Returns detailed contribution of each attribute
```

### 2. OVR Modifiers Service (`ovrModifiers/`)

Applies OVR-based modifiers to gameplay mechanics.

**Key Features:**

- Matchup advantage calculation
- Success probability modifiers
- Yardage modifiers
- Turnover risk adjustments
- Big play chance modifiers

**Example Usage:**

```typescript
import { ovrModifierService } from '@/services/ovrModifiers';

const matchup = ovrModifierService.calculateMatchup(90, 75);
// Returns: {
//   offensiveOVR: 90,
//   defensiveOVR: 75,
//   advantage: 'offense',
//   modifier: 0.12
// }

const modifiedChance = ovrModifierService.modifySuccessChance(0.5, 90, 75);
// Returns: 0.548 (base 50% increased by OVR advantage)
```

### 3. Player Matchup Service (`playerMatchup/`)

Analyzes head-to-head player matchups.

**Key Features:**

- 1v1 matchup calculation
- Matchup analysis with recommendations
- Best/worst matchup identification
- Batch matchup processing

**Example Usage:**

```typescript
import { playerMatchupService } from '@/services/playerMatchup';

const wr = { id: '1', name: 'Elite WR', position: 'WR', overallRating: 92 };
const cb = { id: '2', name: 'Average CB', position: 'CB', overallRating: 75 };

const analysis = playerMatchupService.analyzeMatchup(wr, cb);
// Returns: {
//   matchup: { advantage: 'offense', predictedWinProbability: 0.585 },
//   keyFactors: ['Significant OVR mismatch'],
//   recommendation: 'Exploit this favorable matchup aggressively'
// }
```

### 4. Depth Chart Service (`depthChart/`)

Manages team depth charts using OVR-based sorting.

**Key Features:**

- Auto-sort by OVR
- Starter/backup designation
- Position-specific starter counts
- Depth quality analysis
- Team depth calculation

**Example Usage:**

```typescript
import { depthChartService } from '@/services/depthChart';

const wideReceivers = [
  { id: '1', name: 'WR1', position: 'WR', overallRating: 75, depth: 1, isStarter: true },
  { id: '2', name: 'WR2', position: 'WR', overallRating: 90, depth: 2, isStarter: false },
  { id: '3', name: 'WR3', position: 'WR', overallRating: 82, depth: 3, isStarter: false },
];

const starters = depthChartService.getStarters(wideReceivers, 3);
// Returns top 3 WRs by OVR: [WR2 (90), WR3 (82), WR1 (75)]

const analysis = depthChartService.analyzeDepthChart('WR', wideReceivers, 3);
// Returns: {
//   averageStarterOVR: 82.3,
//   averageBackupOVR: 0,
//   depthQuality: 'good'
// }
```

### 5. Player Development Service (`playerDevelopment/`)

Manages player progression and regression based on age, OVR, and performance.

**Key Features:**

- Age-based development stages (rookie, developing, prime, veteran, declining)
- Performance-based attribute changes
- Multi-year development predictions
- Potential calculation

**Example Usage:**

```typescript
import { playerDevelopmentService } from '@/services/playerDevelopment';

const player = {
  id: '1',
  name: 'Young QB',
  position: 'QB',
  age: 23,
  overallRating: 78,
  experience: 1,
  attributes: { armStrength: 85, accuracy: 75, vision: 72, ... },
};

const result = playerDevelopmentService.processSeasonDevelopment(player);
// Returns: {
//   oldOVR: 78,
//   newOVR: 81,
//   change: +3,
//   developmentStage: 'developing',
//   attributeChanges: [...]
// }

const predictions = playerDevelopmentService.predictDevelopment(player, 5);
// Returns 5-year development projection

const potential = playerDevelopmentService.calculatePotential(player);
// Returns: 89 (estimated ceiling OVR)
```

## Position-Specific OVR Formulas

Each position uses a weighted formula based on its most important attributes:

### Quarterback (QB)

- Accuracy: 30%
- Vision: 20%
- Arm Strength: 15%
- Composure: 15%
- Decision Making: 10%
- Scrambling: 10%

### Running Back (RB)

- Speed: 20%
- Power: 20%
- Elusiveness: 20%
- Vision: 15%
- Catching: 15%
- Pass Blocking: 10%

### Wide Receiver (WR)

- Speed: 25%
- Route Running: 25%
- Catching: 25%
- Release: 10%
- YAC: 10%
- Jump Ball: 5%

### Tight End (TE)

- Catching: 25%
- Blocking: 25%
- Route Running: 20%
- Speed: 15%
- YAC: 15%

### Offensive Line (LT, LG, C, RG, RT)

- Pass Blocking: 30-40% (varies by position)
- Run Blocking: 20-30%
- Strength: 20-25%
- Awareness: 15-30%

### Defensive Line (DE, DT, NT)

- Pass Rush: 15-35%
- Run Stop: 25-40%
- Strength: 20-35%
- Speed: 10-20%

### Linebackers (OLB, ILB, MLB)

- Tackling: 25-30%
- Run Stop: 20-30%
- Coverage: 15-20%
- Pass Rush: 10-25%
- Awareness: 10-15%

### Defensive Backs (CB, FS, SS)

- Coverage: 25-35%
- Ball Hawk: 20-25%
- Tackling: 15-30%
- Speed: 15-20%
- Press: 10%

### Special Teams (K, P, LS)

- Accuracy: 40-60%
- Kick Power: 35-40%
- Clutch/Hang Time: 15-20%

## Impact on Gameplay

### 1. Play Resolution Modifiers

OVR affects success probabilities in the simulation engine:

```typescript
// In PlayGenerator.ts
const offensiveOVR = receiver.overallRating;
const defensiveOVR = defender.overallRating;

const modifiedChance = ovrModifierService.modifySuccessChance(
  baseSuccessChance,
  offensiveOVR,
  defensiveOVR
);
```

**Modifier Ranges:**

- Success Chance: ±0.25 (±25%)
- Yardage: ±0.25 (±25%)
- Turnover Risk: ±0.20 (±20%)
- Big Play Chance: ±0.25 (±25%)

### 2. Matchup Decisions

The simulation engine uses matchups to determine optimal targets:

```typescript
const defenders = getDefensivePlayers();
const bestTarget = playerMatchupService.findBestDefensiveTarget(receiver, defenders);
```

### 3. Depth Chart Auto-Management

Teams automatically sort players by OVR:

```typescript
const updates = depthChartService.updateDepthChart(players, starterCount);
// Applies starter designations based on OVR ranking
```

### 4. Season-End Development

After each season, players develop based on age and performance:

```typescript
const performance = {
  gamesPlayed: 16,
  statPerformance: 0.85, // 85th percentile
  teamSuccess: 0.7, // 70% win rate
};

const result = playerDevelopmentService.processSeasonDevelopment(player, performance);
```

## Configuration

Each service can be configured with custom parameters:

### OVR Calculation Config

```typescript
const customConfig = {
  minRating: 40,
  maxRating: 99,
  roundToInteger: true,
};

const service = createPlayerOverallRatingService(customConfig);
```

### OVR Impact Config

```typescript
const customConfig = {
  minModifier: -0.3,
  maxModifier: 0.3,
  scaling: 'exponential', // or 'linear'
  impactStrength: 0.8,
};

const service = createOVRModifierService(customConfig);
```

### Development Config

```typescript
const customConfig = {
  minAttributeChange: -4,
  maxAttributeChange: 6,
  primeAgeStart: 26,
  primeAgeEnd: 30,
  declineAgeStart: 31,
  performanceImpactMultiplier: 0.4,
};

const service = createPlayerDevelopmentService(customConfig);
```

## Testing

All services have comprehensive test coverage:

```bash
# Run all OVR system tests
npm run test --workspace=@endzone/backend -- src/services/playerOverallRating
npm run test --workspace=@endzone/backend -- src/services/ovrModifiers
npm run test --workspace=@endzone/backend -- src/services/playerMatchup
npm run test --workspace=@endzone/backend -- src/services/depthChart
npm run test --workspace=@endzone/backend -- src/services/playerDevelopment
```

Total Test Coverage: 111 tests across all services

## Integration Points

### Database Schema

The `players` table includes the `overallRating` field:

```typescript
export const players = sqliteTable('players', {
  // ...
  overallRating: integer('overall_rating').notNull(),
  // ...
});
```

### Simulation Engine

PlayGenerator uses OVR modifiers in play resolution (packages/backend/src/simulation/PlayGenerator.ts:680-691).

### Frontend Display

Player cards and roster views display OVR prominently.

## Performance Considerations

- OVR calculations are cached per player per season
- Batch operations are optimized for roster-wide calculations
- Depth chart sorting is memoized
- Development predictions use simplified formulas for performance

## Future Enhancements

Potential improvements to the OVR system:

1. **Scheme Fit**: Adjust OVR based on team's offensive/defensive scheme
2. **Chemistry**: Account for player chemistry and team cohesion
3. **Momentum**: Factor in recent performance trends
4. **Injuries**: Dynamically adjust OVR for injury severity
5. **Weather Impact**: Position-specific weather modifiers
6. **Matchup History**: Learn from past head-to-head results

## API Reference

### PlayerOverallRatingService

| Method                      | Parameters           | Returns                    | Description                 |
| --------------------------- | -------------------- | -------------------------- | --------------------------- |
| `calculateOVR`              | position, attributes | number                     | Calculates OVR for a player |
| `calculateOVRWithBreakdown` | position, attributes | OVRCalculationResult       | Detailed OVR calculation    |
| `calculateBatchOVR`         | players[]            | number[]                   | Batch OVR calculation       |
| `getAttributeImportance`    | position             | Array<{attribute, weight}> | Attribute ranking           |

### OVRModifierService

| Method                | Parameters                  | Returns    | Description                  |
| --------------------- | --------------------------- | ---------- | ---------------------------- |
| `calculateMatchup`    | offensiveOVR, defensiveOVR  | OVRMatchup | Matchup analysis             |
| `modifySuccessChance` | baseChance, offOVR, defOVR  | number     | Modified success probability |
| `modifyYardage`       | baseYardage, offOVR, defOVR | number     | Modified yardage             |
| `modifyTurnoverRisk`  | baseRisk, offOVR, defOVR    | number     | Modified turnover risk       |
| `calculateAverageOVR` | ovrs[]                      | number     | Average OVR                  |

### PlayerMatchupService

| Method                    | Parameters             | Returns         | Description       |
| ------------------------- | ---------------------- | --------------- | ----------------- |
| `calculateMatchup`        | offPlayer, defPlayer   | MatchupResult   | 1v1 matchup       |
| `analyzeMatchup`          | offPlayer, defPlayer   | MatchupAnalysis | Detailed analysis |
| `findBestDefensiveTarget` | offPlayer, defenders[] | MatchupResult   | Best target       |
| `determineMatchupType`    | offPos, defPos         | MatchupType     | Matchup category  |

### DepthChartService

| Method               | Parameters          | Returns            | Description         |
| -------------------- | ------------------- | ------------------ | ------------------- |
| `sortByOVR`          | players[]           | DepthChartPlayer[] | Sort players by OVR |
| `getStarters`        | players[], count    | DepthChartPlayer[] | Get top N players   |
| `analyzeDepthChart`  | position, players[] | DepthChartAnalysis | Depth analysis      |
| `organizeByPosition` | players[]           | Map<pos, data>     | Group by position   |

### PlayerDevelopmentService

| Method                     | Parameters          | Returns           | Description          |
| -------------------------- | ------------------- | ----------------- | -------------------- |
| `processSeasonDevelopment` | player, performance | DevelopmentResult | Apply season changes |
| `getDevelopmentStage`      | age, experience     | DevelopmentStage  | Get player's stage   |
| `predictDevelopment`       | player, years       | Prediction[]      | Multi-year forecast  |
| `calculatePotential`       | player              | number            | Estimate ceiling OVR |

## Conclusion

The OVR system is the foundation of player evaluation in Endzone Simulator. It provides:

✅ **Consistency**: All player ratings use the same standardized scale (40-99)
✅ **Position-Specificity**: Each position values different attributes
✅ **Gameplay Impact**: OVR directly affects simulation outcomes
✅ **Depth Management**: Auto-sorting ensures best players start
✅ **Player Development**: Realistic progression/regression over time
✅ **Strategic Depth**: Matchup analysis enables tactical decisions

The modular architecture allows easy extension and customization while maintaining consistent behavior across the entire game.
