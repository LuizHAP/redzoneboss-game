# Services Directory

This directory contains all backend services for the Endzone Simulator.

## Overall Rating (OVR) System

The OVR system is a comprehensive player evaluation framework. For complete documentation, see [OVR_SYSTEM.md](./OVR_SYSTEM.md).

### Quick Start

```typescript
// Calculate player OVR
import { playerOVRService } from './playerOverallRating';

const ovr = playerOVRService.calculateOVR('QB', {
  armStrength: 90,
  accuracy: 92,
  vision: 88,
  composure: 90,
  scrambling: 75,
  decisionMaking: 85,
});
// Returns: 88

// Apply OVR modifiers in gameplay
import { ovrModifierService } from './ovrModifiers';

const modifiedChance = ovrModifierService.modifySuccessChance(
  0.5, // base 50% chance
  90, // offensive OVR
  75 // defensive OVR
);
// Returns: 0.548 (increased by offensive advantage)

// Analyze player matchups
import { playerMatchupService } from './playerMatchup';

const analysis = playerMatchupService.analyzeMatchup(
  { id: '1', name: 'Elite WR', position: 'WR', overallRating: 92 },
  { id: '2', name: 'Average CB', position: 'CB', overallRating: 75 }
);
// Returns tactical recommendations

// Manage depth chart
import { depthChartService } from './depthChart';

const starters = depthChartService.getStarters(players, 3);
// Returns top 3 players by OVR

// Process player development
import { playerDevelopmentService } from './playerDevelopment';

const result = playerDevelopmentService.processSeasonDevelopment(player);
// Returns OVR changes after season
```

## Available Services

### OVR System Services

| Service               | Path                   | Purpose                                       | Tests       |
| --------------------- | ---------------------- | --------------------------------------------- | ----------- |
| Player Overall Rating | `playerOverallRating/` | Calculate OVR with position-specific formulas | 16 tests ✅ |
| OVR Modifiers         | `ovrModifiers/`        | Apply OVR-based gameplay modifiers            | 26 tests ✅ |
| Player Matchup        | `playerMatchup/`       | Analyze player-vs-player matchups             | 23 tests ✅ |
| Depth Chart           | `depthChart/`          | Manage team depth charts by OVR               | 21 tests ✅ |
| Player Development    | `playerDevelopment/`   | Handle player progression/regression          | 25 tests ✅ |

**Total: 111 tests passing**

## Running Tests

```bash
# Test all OVR services
npm run test --workspace=@endzone/backend -- src/services/playerOverallRating src/services/ovrModifiers src/services/playerMatchup src/services/depthChart src/services/playerDevelopment

# Test individual service
npm run test --workspace=@endzone/backend -- src/services/playerOverallRating
```

## Service Structure

Each service follows the SOLID principles and style guide:

```
serviceName/
├── index.ts              # Main service class and factory
├── types.ts              # TypeScript interfaces and types
├── config.ts             # Configuration constants (if needed)
├── index.test.ts         # Comprehensive test suite
└── README.md             # Service-specific documentation (optional)
```

## Design Principles

1. **Single Responsibility**: Each service has one clear purpose
2. **Dependency Injection**: Services accept configuration objects
3. **Immutability**: Services don't mutate input data
4. **Type Safety**: Full TypeScript coverage with strict types
5. **Testability**: All services are fully unit tested
6. **Factory Pattern**: Services export both class and factory function
7. **Singleton**: Default singleton instance for convenience

## Integration

The OVR system integrates with:

- **Database**: `players.overallRating` field in database schema
- **Simulation**: PlayGenerator uses OVR modifiers in play resolution
- **Frontend**: Player cards display OVR prominently
- **API**: Endpoints expose OVR calculations and analysis

## Performance

Services are optimized for:

- **Batch Operations**: Process multiple players efficiently
- **Caching**: OVR calculations cached per player
- **Memoization**: Expensive calculations memoized
- **Minimal Dependencies**: Lightweight with few external dependencies

## Configuration

All services support custom configuration:

```typescript
import { createPlayerOverallRatingService } from './playerOverallRating';

const customService = createPlayerOverallRatingService({
  minRating: 40,
  maxRating: 99,
  roundToInteger: true,
});
```

## Contributing

When adding new services:

1. Follow the STYLE_GUIDE.md in the project root
2. Create comprehensive tests (aim for >90% coverage)
3. Document all public methods with JSDoc
4. Export both class and factory function
5. Provide default singleton instance
6. Update this README with new service info

## Support

For questions or issues with the OVR system:

1. Read [OVR_SYSTEM.md](./OVR_SYSTEM.md) for detailed documentation
2. Check test files for usage examples
3. Review the CLAUDE.md in project root for architecture overview
