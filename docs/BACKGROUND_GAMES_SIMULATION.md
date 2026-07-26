# Background Games Simulation - Implementation Plan

## 📋 Overview

This document outlines the plan to implement **gradual background game simulation** for the NFL simulation game. The goal is to make all games in a week progress simultaneously and realistically while the user plays their game, rather than having them finish instantly or remain stuck in "scheduled" status.

## 🎯 Problem Statement

### Current Issues

1. **Instant Simulation**: Background games finish instantly when `/simulate-background` is called, showing final scores before the user's game even starts
2. **No Progression**: With instant simulation disabled, games remain as "Scheduled" throughout the entire user game
3. **Lack of Realism**: Real NFL games happen simultaneously, not instantly or not at all

### Desired Behavior

- All games in the week should progress **play-by-play** alongside the user's game
- Games should update their scores, quarter, and time remaining in real-time
- Visual indicators (touchdown football icon) should appear when teams score
- Games should finish at realistic times relative to the user's game progress

---

## 🏗️ Architecture Proposal

### High-Level Flow

```
User Starts Game
    ↓
Initialize User Game + Start Background Simulation Workers
    ↓
User Game Loop ←→ Background Games Workers (parallel execution)
    ↓              ↓
Play-by-play    Play-by-play for each background game
execution       (slower pace, simplified simulation)
    ↓              ↓
User sees      Poll updates every 5-10 seconds
live updates
    ↓
User Game Ends → Stop Background Workers → Finalize Remaining Games
```

---

## 🔧 Implementation Details

### 1. Backend Changes

#### A. Create Background Game Simulation Service

**File**: `packages/backend/src/services/backgroundGameSimulation.ts`

```typescript
/**
 * Background Game Simulation Service
 * Manages parallel simulation of all non-user games in a week
 */

interface BackgroundGameWorker {
  gameId: string;
  intervalId: NodeJS.Timeout;
  currentState: GameState;
  isCompleted: boolean;
}

class BackgroundGameSimulationService {
  private workers: Map<string, BackgroundGameWorker> = new Map();

  /**
   * Start simulating all games in a week except the user's game
   * Games progress slower than real-time (e.g., 1 play every 2-3 seconds)
   */
  async startWeekSimulation(week: number, excludeGameId: string): Promise<void>;

  /**
   * Execute a single play for a background game
   */
  private async executeBackgroundPlay(gameId: string): Promise<void>;

  /**
   * Stop simulation for a specific game
   */
  stopGameSimulation(gameId: string): void;

  /**
   * Stop all simulations for a week
   */
  stopWeekSimulation(week: number): void;

  /**
   * Get current status of all simulating games
   */
  getSimulationStatus(week: number): BackgroundGameStatus[];
}
```

#### B. Update Schedule Controller

**File**: `packages/backend/src/controllers/scheduleController.ts`

```typescript
/**
 * Start gradual background simulation
 * POST /api/schedule/week/:week/start-background-simulation
 */
static startBackgroundSimulation = async (req, res) => {
  const { week } = req.params;
  const { excludeGameId, simulationSpeed = 'normal' } = req.body;

  // Speed options:
  // - 'fast': 1 play every 1 second
  // - 'normal': 1 play every 2 seconds
  // - 'slow': 1 play every 3 seconds

  await BackgroundGameSimulationService.startWeekSimulation(
    week,
    excludeGameId,
    simulationSpeed
  );

  return res.json({ success: true });
}

/**
 * Stop background simulation
 * POST /api/schedule/week/:week/stop-background-simulation
 */
static stopBackgroundSimulation = async (req, res) => {
  const { week } = req.params;

  await BackgroundGameSimulationService.stopWeekSimulation(week);

  return res.json({ success: true });
}

/**
 * Get live status with enhanced data
 * GET /api/schedule/week/:week/live-status
 */
static getWeekGamesLiveStatus = async (req, res) => {
  // Enhanced to include:
  // - lastPlayDescription
  // - lastScoringTeam
  // - lastScoringPlay
  // - momentum indicator
}
```

#### C. Database Schema Considerations

**Optional**: Add columns to track simulation state

```sql
-- games table
ALTER TABLE games ADD COLUMN last_play_description TEXT;
ALTER TABLE games ADD COLUMN last_scoring_team VARCHAR(10); -- 'home' | 'away'
ALTER TABLE games ADD COLUMN last_scoring_play_timestamp DATETIME;
ALTER TABLE games ADD COLUMN simulation_speed VARCHAR(20); -- for background games
```

---

### 2. Frontend Changes

#### A. Update Game Play Context

**File**: `packages/frontend/src/lib/gamePlay.tsx`

```typescript
/**
 * Start background simulation when user game begins
 */
const startGame = useCallback(() => {
  setState((prev) => {
    // ... existing logic

    // Start gradual background simulation
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    if (prev.currentWeek > 0 && prev.gameId) {
      fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/start-background-simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          excludeGameId: prev.gameId,
          simulationSpeed: 'normal', // Adjust based on user's game speed
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          console.log('[GamePlay] Background simulation started:', data);
        })
        .catch((err) => {
          console.error('[GamePlay] Failed to start background simulation:', err);
        });
    }

    return { ...prev, isPlaying: true };
  });
}, []);

/**
 * Stop background simulation when user game ends
 */
const handleGameEnd = useCallback(() => {
  // ... existing logic

  // Stop background simulation
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  if (state.currentWeek > 0) {
    fetch(`${apiUrl}/schedule/week/${state.currentWeek}/stop-background-simulation`, {
      method: 'POST',
    }).catch((err) => {
      console.error('[GamePlay] Failed to stop background simulation:', err);
    });
  }
}, [state]);
```

#### B. Enhanced Live Status Polling

```typescript
/**
 * Poll more frequently and with better visual feedback
 */
liveStatusIntervalRef.current = setInterval(() => {
  if (prev.currentWeek > 0) {
    fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/live-status`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setState((current) => ({
            ...current,
            backgroundGames: current.backgroundGames.map((game) => {
              const updated = data.data.find((g: { id: string }) => g.id === game.id);
              if (updated) {
                const newHomeScore = updated.homeScore || 0;
                const newAwayScore = updated.awayScore || 0;

                // Detect scoring
                let lastScoringTeam: 'home' | 'away' | undefined;
                let justScored = false;

                if (newHomeScore > game.homeScore) {
                  lastScoringTeam = 'home';
                  justScored = true;
                } else if (newAwayScore > game.awayScore) {
                  lastScoringTeam = 'away';
                  justScored = true;
                }

                return {
                  ...game,
                  homeScore: newHomeScore,
                  awayScore: newAwayScore,
                  status: updated.status,
                  quarter: updated.quarter,
                  timeRemaining: parseTimeRemaining(updated.timeRemaining),
                  lastScoringTeam: justScored ? lastScoringTeam : game.lastScoringTeam,
                  lastPlayDescription: updated.lastPlayDescription,
                };
              }
              return game;
            }),
          }));
        }
      })
      .catch((err) => {
        console.error('[GamePlay] Failed to fetch live status:', err);
      });
  }
}, 5000); // Poll every 5 seconds
```

#### C. Enhanced Week Scoreboard UI

**File**: `packages/frontend/src/components/live-game-ui/WeekScoreboard/index.tsx`

**Improvements**:

1. Show last play description on hover
2. Animate score changes
3. Show game progress bar (% complete based on quarter/time)
4. Better status indicators (Q1, Q2, Halftime, Q3, Q4, OT)

```typescript
function GameRow({ game }: { game: WeekGame }) {
  const [prevScore, setPrevScore] = useState({ home: 0, away: 0 });
  const [scoreAnimating, setScoreAnimating] = useState(false);

  useEffect(() => {
    if (game.homeScore !== prevScore.home || game.awayScore !== prevScore.away) {
      setScoreAnimating(true);
      setTimeout(() => setScoreAnimating(false), 1000);
      setPrevScore({ home: game.homeScore, away: game.awayScore });
    }
  }, [game.homeScore, game.awayScore]);

  return (
    <div className="...">
      {/* Score with animation */}
      <span className={cn(
        'text-lg font-bold',
        scoreAnimating && 'animate-pulse text-yellow-400'
      )}>
        {game.homeScore}
      </span>

      {/* Game progress bar */}
      {isLive && (
        <div className="w-full h-1 bg-gray-700 mt-1">
          <div
            className="h-full bg-primary transition-all duration-500"
            style={{ width: `${calculateProgress(game)}%` }}
          />
        </div>
      )}
    </div>
  );
}
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────┐
│   User Starts Game  │
└──────────┬──────────┘
           │
           ↓
┌─────────────────────────────────────────────────┐
│  POST /start-background-simulation              │
│  • Creates worker for each background game      │
│  • Each worker runs setInterval play executor   │
└──────────┬──────────────────────────────────────┘
           │
           ↓
┌─────────────────────────────────────────────────┐
│  Background Workers (Node.js)                   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│  │ Game 1   │ │ Game 2   │ │ Game N   │        │
│  │ Worker   │ │ Worker   │ │ Worker   │        │
│  │ setInt.  │ │ setInt.  │ │ setInt.  │        │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘        │
│       │execute     │execute     │execute        │
│       │play/2s     │play/2s     │play/2s        │
│       ↓            ↓            ↓                │
│    Update DB    Update DB    Update DB          │
└─────────────────────────────────────────────────┘
           │
           ↓
┌─────────────────────────────────────────────────┐
│  Frontend Polling (every 5s)                    │
│  GET /week/:week/live-status                    │
│  • Fetches latest game states                   │
│  • Updates React state                          │
│  • Triggers UI animations                       │
└─────────────────────────────────────────────────┘
           │
           ↓
┌─────────────────────────────────────────────────┐
│  WeekScoreboard Component                       │
│  • Shows live scores                            │
│  • Animates score changes                       │
│  • Displays touchdown icons                     │
│  • Shows game progress                          │
└─────────────────────────────────────────────────┘
```

---

## 🧪 Testing Strategy

### Unit Tests

1. **Backend**:
   - Test `BackgroundGameSimulationService` worker creation
   - Test play execution logic
   - Test stopping/cleanup of workers
   - Test memory leak prevention (worker cleanup)

2. **Frontend**:
   - Test polling logic
   - Test score animation triggers
   - Test scoring team detection
   - Test UI updates based on game status

### Integration Tests

1. Start user game → Verify background simulation starts
2. Simulate for 30 seconds → Verify scores update
3. Stop user game → Verify workers stop
4. Test multiple concurrent users (load testing)

### Manual Testing Checklist

- [ ] Start a game and verify other games show "LIVE" status
- [ ] Verify scores update gradually over time
- [ ] Verify touchdown icon appears when team scores
- [ ] Verify games finish at realistic times
- [ ] Verify no memory leaks after multiple games
- [ ] Test with different simulation speeds

---

## ⚠️ Technical Considerations

### Performance

1. **Memory Management**:
   - Each worker holds game state in memory
   - Need to clear workers when games complete
   - Monitor memory usage with multiple concurrent users

2. **Database Load**:
   - Each play writes to database
   - Consider batch updates (every 3-5 plays instead of every play)
   - Use database connection pooling

3. **CPU Usage**:
   - Multiple setInterval timers running simultaneously
   - Consider using a job queue (Bull, BeeQueue) for better control
   - Limit max concurrent workers per server instance

### Scalability

1. **Single Server**:
   - Current approach works fine for 1-100 concurrent users
   - Each user = ~15 background games = ~15 workers

2. **Multiple Servers** (future):
   - Need distributed worker management
   - Consider Redis for coordination
   - Or migrate to job queue system

3. **Serverless** (not recommended):
   - SetInterval doesn't work well in serverless
   - Would need different architecture (event-driven)

### Edge Cases

1. **User Disconnects Mid-Game**:
   - Workers keep running
   - Need cleanup mechanism (timeout after X minutes)
   - Store worker metadata in Redis with TTL

2. **Server Restart**:
   - All workers lost
   - Need persistence layer to resume simulations
   - Or accept that games will remain frozen

3. **User Refreshes Page**:
   - Frontend loses state
   - Backend keeps running
   - Need to check if simulation already running before starting new one

---

## 📅 Implementation Roadmap

### Phase 1: Core Backend (2-3 days)

- [ ] Create `BackgroundGameSimulationService`
- [ ] Implement worker management (start/stop)
- [ ] Implement play execution loop
- [ ] Add endpoints for start/stop simulation
- [ ] Basic testing and cleanup logic

### Phase 2: Enhanced Live Status (1 day)

- [ ] Update `/live-status` endpoint to include:
  - `lastPlayDescription`
  - `lastScoringTeam`
  - `lastScoringTimestamp`
- [ ] Add database columns if needed
- [ ] Test status polling

### Phase 3: Frontend Integration (2 days)

- [ ] Update `gamePlay.tsx` to call start/stop simulation
- [ ] Enhanced polling with score change detection
- [ ] Add score change animations
- [ ] Test touchdown icon logic
- [ ] Add game progress indicators

### Phase 4: Polish & Testing (1-2 days)

- [ ] Add simulation speed options
- [ ] Improve error handling
- [ ] Memory leak testing
- [ ] Load testing with multiple concurrent games
- [ ] UI polish (animations, transitions)

### Phase 5: Monitoring & Optimization (ongoing)

- [ ] Add logging for worker lifecycle
- [ ] Monitor memory/CPU usage
- [ ] Optimize database writes (batching)
- [ ] Consider job queue migration

**Total Estimated Time**: ~7-9 days

---

## 🚀 Future Enhancements

### Short Term

1. **Pause/Resume Background Simulation**: Allow users to pause all background games
2. **Simulation Speed Sync**: Match background game speed to user's game speed setting
3. **Notification on Key Plays**: Alert user when rival teams score

### Medium Term

1. **Detailed Game Logs**: Store play-by-play for all background games
2. **Post-Game Highlights**: Show highlights of other games after user's game
3. **Live Stats Dashboard**: Show league-wide stats updating in real-time

### Long Term

1. **Migrate to Job Queue**: Use Bull/BeeQueue for better worker management
2. **Distributed Simulation**: Support multiple backend servers with Redis coordination
3. **WebSocket Live Updates**: Replace polling with WebSocket push notifications
4. **Replay Mode**: Allow users to "watch" simulated games after completion

---

## 📚 References

- **Current Implementation**: `packages/backend/src/controllers/scheduleController.ts:1688` (disabled)
- **Frontend Hook**: `packages/frontend/src/lib/gamePlay.tsx:1340` (commented out)
- **UI Component**: `packages/frontend/src/components/live-game-ui/WeekScoreboard/`

---

## 🤝 Contributing

When implementing this feature:

1. Follow the existing code structure in `simulation/` folder
2. Use TypeScript strict mode
3. Add comprehensive error handling
4. Write unit tests for all new services
5. Update this document if architecture changes

---

**Last Updated**: 2026-01-13
**Status**: 📋 Planning Phase
**Priority**: 🔥 High
**Complexity**: ⭐⭐⭐ Medium-High
