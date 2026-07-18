# Phase 4: Monolithic Context Splitting - Research

**Researched:** 2026-02-06
**Domain:** React Context API, Performance Optimization, Component Architecture
**Confidence:** HIGH

## Summary

Phase 4 addresses a critical performance bottleneck: a 3,081-line monolithic GamePlay context that causes unnecessary re-renders across all consuming components. Research confirms that React Context performance issues stem from all consumers re-rendering when any context value changes, even if they only use a small portion of the state.

The standard approach for 2026 is to split contexts by **update frequency** and **domain**. Each split context should use memoized values with `useMemo` to prevent unnecessary re-renders. The React Context Module Pattern provides a clean, maintainable way to organize contexts with custom hooks that encapsulate implementation details.

For component decomposition, the 815-line `LiveGameBroadcast.tsx` should be split following the project's STYLE_GUIDE.md (max 200 lines per component). Testing strategies should use React Testing Library's user-centric approach, focusing on behavior rather than implementation details.

**Primary recommendation:** Split GamePlayContext into 5 focused contexts by update frequency (static, game state, play-by-play, UI state, actions), memoize all values with `useMemo`, and decompose LiveGameBroadcast into 4-5 composable components.

## Standard Stack

### Core

| Library           | Version    | Purpose                    | Why Standard                                      |
| ----------------- | ---------- | -------------------------- | ------------------------------------------------- |
| React Context API | 18+        | Built-in state management  | Part of React, no additional dependencies         |
| useMemo           | React Hook | Memoize context values     | Prevents unnecessary re-renders (HIGH confidence) |
| useCallback       | React Hook | Stable function references | Essential for context performance                 |
| React.memo        | React 18+  | Component memoization      | Prevents consumer re-renders when props unchanged |

### Supporting

| Library                     | Version | Purpose                     | When to Use                       |
| --------------------------- | ------- | --------------------------- | --------------------------------- |
| @testing-library/react      | Latest  | Component testing           | Test behavior, not implementation |
| @testing-library/user-event | Latest  | User interaction simulation | More realistic than fireEvent     |
| vitest                      | Latest  | Test runner                 | Already in project, fast testing  |

### Alternatives Considered

| Instead of        | Could Use                    | Tradeoff                                              |
| ----------------- | ---------------------------- | ----------------------------------------------------- |
| Context splitting | use-context-selector library | Additional dependency, less standard                  |
| Multiple contexts | Zustand/Jotai                | External state management, overkill for this use case |

**Installation:**

```bash
# No additional packages needed - using existing React APIs
npm install --save-dev @testing-library/user-event  # For better user interaction tests
```

## Architecture Patterns

### Recommended Project Structure

```
packages/frontend/src/lib/gamePlay/
├── index.tsx                    # Main GamePlayProvider (composes all contexts)
├── types.ts                     # Shared types (existing)
├── contexts/
│   ├── StaticGameContext.tsx   # Static game data (rarely changes)
│   ├── GameStateContext.tsx    # Current game state (changes every play)
│   ├── PlayByPlayContext.tsx   # Play events array (changes every play)
│   ├── UIStateContext.tsx      # UI-only state (modals, speed, loading)
│   └── ActionsContext.tsx      # All action functions (stable references)
└── hooks/
    ├── useStaticGame.ts        # Access static game data
    ├── useGameState.ts         # Access current game state
    ├── usePlays.ts             # Access play-by-play events
    ├── useGameUI.ts            # Access UI state
    └── useGameActions.ts       # Access game actions

packages/frontend/src/components/live-game-ui/
├── LiveGameBroadcast/
│   ├── index.tsx               # Main component (max 200 lines)
│   ├── types.ts                # Component types
│   ├── index.test.tsx          # Tests
│   └── components/             # Sub-components
│       ├── GameHeader/
│       ├── GameControls/
│       ├── GameBoard/
│       └── GameModals/
```

### Pattern 1: React Context Module Pattern

**What:** Encapsulate context, provider, and custom hook in a single module
**When to use:** All context implementations for better maintainability
**Example:**

```typescript
// contexts/GameStateContext.tsx
import { createContext, useContext, useMemo, ReactNode } from 'react';

interface GameStateContextValue {
  gameState: SimulationGameState | null;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

const GameStateContext = createContext<GameStateContextValue | undefined>(undefined);

export function GameStateProvider({ children, value }: {
  children: ReactNode;
  value: Omit<GameStateContextValue, 'setGameState'>;
}) {
  // Memoize to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => value,
    [value.gameState, value.homeTeam, value.awayTeam]
  );

  return (
    <GameStateContext.Provider value={contextValue}>
      {children}
    </GameStateContext.Provider>
  );
}

export function useGameState() {
  const context = useContext(GameStateContext);
  if (context === undefined) {
    throw new Error('useGameState must be used within GameStateProvider');
  }
  return context;
}

// Source: https://blog.variant.no/react-context-module-pattern-63fcd9aacd0d
```

### Pattern 2: Split Context by Update Frequency

**What:** Separate contexts based on how often data changes
**When to use:** Monolithic context with mixed update patterns
**Example:**

```typescript
// contexts/StaticGameContext.tsx - Updates once per game
export function useStaticGame() {
  // Re-renders only when gameId or teams change (rare)
}

// contexts/GameStateContext.tsx - Updates every play
export function useGameState() {
  // Re-renders every play (frequent)
}

// contexts/UIStateContext.tsx - Updates on user interaction
export function useGameUI() {
  // Re-renders on speed change, modal toggle, etc.
}

// Source: https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view
```

### Pattern 3: Separate State from Dispatch

**What:** Split state values from action functions to prevent dispatch consumers from re-rendering
**When to use:** Context with reducer pattern or many action functions
**Example:**

```typescript
// contexts/GameStateContext.tsx - State only
const GameStateContext = createContext<GameState | undefined>(undefined);

// contexts/ActionsContext.tsx - Dispatch/actions only
const GameActionsContext = createContext<GameActions | undefined>(undefined);

export function GamePlayProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  const actions = useMemo(() => ({
    initializeGame: (gameId: string) => dispatch({ type: 'INIT', gameId }),
    pauseGame: () => dispatch({ type: 'PAUSE' }),
    resumeGame: () => dispatch({ type: 'RESUME' }),
  }), []); // Empty deps - stable references

  return (
    <GameStateContext.Provider value={state}>
      <GameActionsContext.Provider value={actions}>
        {children}
      </GameActionsContext.Provider>
    </GameStateContext.Provider>
  );
}

// Components that only dispatch won't re-render when state changes
export function useGameActions() {
  const context = useContext(GameActionsContext);
  if (!context) throw new Error('useGameActions must be within GamePlayProvider');
  return context;
}

// Source: https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view
```

### Anti-Patterns to Avoid

- **Inline context values:** Creating new objects on every render causes all consumers to re-render

  ```typescript
  // ❌ BAD - New object every render
  <GameContext.Provider value={{ state, actions }}>

  // ✅ GOOD - Memoized value
  const value = useMemo(() => ({ state, actions }), [state]);
  <GameContext.Provider value={value}>
  ```

- **Single monolithic context:** All consumers re-render when any value changes
- **Unstable function references:** Functions in context must be wrapped in useCallback
- **Barrel exports:** Re-exporting from index.ts files (violates STYLE_GUIDE.md)

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem                  | Don't Build                    | Use Instead                              | Why                                                              |
| ------------------------ | ------------------------------ | ---------------------------------------- | ---------------------------------------------------------------- |
| Context selector pattern | Custom selector implementation | use-context-selector library (if needed) | Edge cases around deep equality, stale closure issues            |
| Performance debugging    | Console.log tracking           | React DevTools Profiler                  | Visual rendering timeline, flame graphs, why components rendered |
| State management library | Custom solution                | React Context (for this scale)           | Game state is localized to game page, not app-wide               |

**Key insight:** For this game-specific state, React Context is appropriate. External state management (Zustand, Jotai) would be overkill since only game-related pages use this state.

## Common Pitfalls

### Pitfall 1: Forgetting to Memoize Context Values

**What goes wrong:** All consumers re-render on every Provider render, even if values haven't changed
**Why it happens:** Inline objects/arrays are new references each render
**How to avoid:** Always wrap context values in `useMemo` with correct dependencies
**Warning signs:** Components re-render more than expected, React DevTools Profiler shows "Why did this render?" pointing to context

### Pitfall 2: Splitting Too Finely

**What goes wrong:** Complex provider nesting, hard to manage data flow between contexts
**Why it happens:** Over-optimizing, creating too many granular contexts
**How to avoid:** Group related data, split by update frequency not by individual fields
**Warning signs:** More than 5-6 contexts for a single feature, props drilling between contexts

### Pitfall 3: Mutable State Updates

**What goes wrong:** Consumers don't re-render because object reference didn't change
**Why it happens:** Direct mutation of state objects instead of creating new references
**How to avoid:** Always spread/create new objects when updating state: `setState({ ...prev, field: newValue })`
**Warning signs:** UI doesn't update after state changes, stale data displayed

### Pitfall 4: Not Measuring Before Optimizing

**What goes wrong:** Wasting time on non-bottlenecks, introducing complexity without benefit
**Why it happens:** Assumptions about performance without data
**How to avoid:** Use React DevTools Profiler to identify actual re-render issues first
**Warning signs:** Optimization doesn't improve metrics, can't measure improvement

### Pitfall 5: Breaking Component During Refactor

**What goes wrong:** Tests fail, features break after splitting
**Why it happens:** Large refactor without incremental validation
**How to avoid:** Split one context at a time, run tests after each change, use feature flags
**Warning signs:** Many test failures at once, git diff shows thousands of lines changed

## Code Examples

Verified patterns from official sources:

### Context Factory Pattern

```typescript
// contexts/createContext.tsx - Generic context factory
import { createContext, useContext, useMemo, ReactNode } from 'react';

export function createContextFactory<T>(displayName: string) {
  const Context = createContext<T | undefined>(undefined);

  function Provider({ children, value }: { children: ReactNode; value: T }) {
    const contextValue = useMemo(() => value, Object.values(value));
    return <Context.Provider value={contextValue}>{children}</Context.Provider>;
  }

  function useContextHook() {
    const context = useContext(Context);
    if (context === undefined) {
      throw new Error(`use${displayName} must be used within ${displayName}Provider`);
    }
    return context;
  }

  return [Provider, useContextHook] as const;
}

// Usage:
// contexts/GameStateContext.tsx
const [GameStateProvider, useGameState] = createContextFactory('GameState');

// Source: Adapted from React Context Module Pattern
// https://blog.variant.no/react-context-module-pattern-63fcd9aacd0d
```

### Component Decomposition with Children Prop

```typescript
// LiveGameBroadcast/index.tsx - Main orchestrator (max 200 lines)
export function LiveGameBroadcast({ gameId, homeTeam, awayTeam, userTeamId }: Props) {
  return (
    <GamePlayProvider gameId={gameId} homeTeam={homeTeam} awayTeam={awayTeam} userTeamId={userTeamId}>
      <GameBroadcastLayout>
        <GameBroadcastHeader />
        <GameBroadcastBoard>
          <ScoreDisplay />
          <FieldVisualization />
          <PlayByPlayCommentary />
        </GameBroadcastBoard>
        <GameBroadcastControls />
        <GameBroadcastModals />
      </GameBroadcastLayout>
    </GamePlayProvider>
  );
}

// components/GameBroadcastLayout/index.tsx - Layout component
export function GameBroadcastLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col h-screen bg-gray-900">
      {children}
    </div>
  );
}

// Source: STYLE_GUIDE.md - Component composition pattern
```

### Testing Split Components

```typescript
// LiveGameBroadcast/index.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LiveGameBroadcast } from './index';

describe('LiveGameBroadcast', () => {
  it('renders game header with team names', () => {
    render(
      <LiveGameBroadcast
        gameId="game-1"
        homeTeam={mockHomeTeam}
        awayTeam={mockAwayTeam}
        userTeamId={mockHomeTeam.id}
      />
    );

    expect(screen.getByText(mockHomeTeam.name)).toBeInTheDocument();
    expect(screen.getByText(mockAwayTeam.name)).toBeInTheDocument();
  });

  it('starts game when start button clicked', async () => {
    const user = userEvent.setup();
    render(<LiveGameBroadcast {...props} />);

    const startButton = screen.getByRole('button', { name: /start game/i });
    await user.click(startButton);

    await waitFor(() => {
      expect(screen.getByText(/q1/i)).toBeInTheDocument(); // Quarter displayed
    });
  });
});

// Source: https://trio.dev/best-practices-for-react-ui-testing/
// https://oneuptime.com/blog/post/2026-02-02-react-testing-library/view
```

### Memoized Context Value with Stable Functions

```typescript
// contexts/ActionsContext.tsx
export function GameActionsProvider({ children }: { children: ReactNode }) {
  const initializeGame = useCallback(async (gameId: string, homeTeam, awayTeam, userTeamId) => {
    // Implementation
  }, []); // No deps = stable reference

  const startGame = useCallback(() => {
    // Implementation
  }, []); // Stable reference

  const value = useMemo(() => ({
    initializeGame,
    startGame,
    pauseGame,
    resumeGame,
    // ... other actions
  }), [initializeGame, startGame, pauseGame, resumeGame]);

  return <ActionsContext.Provider value={value}>{children}</ActionsContext.Provider>;
}

// Source: https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view
```

## State of the Art

| Old Approach              | Current Approach                      | When Changed | Impact                                               |
| ------------------------- | ------------------------------------- | ------------ | ---------------------------------------------------- |
| Single monolithic context | Split contexts by update frequency    | 2020-2021    | Major performance improvement, now standard practice |
| Inline context values     | useMemo for all context values        | 2019-2020    | Prevents unnecessary consumer re-renders             |
| Barrel exports (index.ts) | Direct imports from component folders | 2021-2022    | Better tree-shaking, explicit dependencies           |
| Class components          | Functional components with hooks      | 2019-2020    | Better code reuse, simpler mental model              |

**Deprecated/outdated:**

- **Class-based context:** Legacy `getChildContext()` and `class.contextType` - replaced by React.createContext()
- **Prop drilling for everything:** Context API is now standard for cross-component state
- **Barrel file re-exports:** Violates STYLE_GUIDE.md, causes tree-shaking issues

## Proposed Context Structure

Based on analysis of current GamePlay context (3,081 lines), split into 5 contexts:

### 1. StaticGameContext (Update Frequency: Once per game)

**Data:** gameId, homeTeam, awayTeam, userTeamId, backgroundGames, currentWeek
**Consumers:** Components displaying team names, logos, standings
**Re-render frequency:** Very low (only on game initialization)

```typescript
interface StaticGameContextValue {
  gameId: string | null;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  userTeamId: string | null;
  backgroundGames: BackgroundGame[];
  currentWeek: number;
}
```

### 2. GameStateContext (Update Frequency: Every play)

**Data:** gameState (SimulationGameState), homeTeamStats, awayTeamStats, playerStats
**Consumers:** Score display, field visualization, stats panels
**Re-render frequency:** High (every play execution)

```typescript
interface GameStateContextValue {
  gameState: SimulationGameState | null;
  homeTeamStats: TeamSimulationStats | null;
  awayTeamStats: TeamSimulationStats | null;
  playerStats: PlayerGameStats[];
  lastPlayOutcome: PlayOutcome | null;
}
```

### 3. PlayByPlayContext (Update Frequency: Every play)

**Data:** plays array (SimulationEvent[])
**Consumers:** Play-by-play commentary component
**Re-render frequency:** High (every play)

```typescript
interface PlayByPlayContextValue {
  plays: SimulationEvent[];
}
```

### 4. UIStateContext (Update Frequency: User interaction)

**Data:** isPlaying, isPaused, isAwaitingDecision, tacticalPrompt, speed, isLoading, error, ceremonyPhase, coinTossResult, kickoffResult, isSimulatingInstantly, aiDecisionMaker
**Consumers:** Control buttons, modals, loading states, speed selector
**Re-render frequency:** Medium (user actions, state transitions)

```typescript
interface UIStateContextValue {
  isPlaying: boolean;
  isPaused: boolean;
  isAwaitingDecision: boolean;
  tacticalPrompt: TacticalPrompt | null;
  speed: SimulationSpeed;
  isLoading: boolean;
  error: string | null;
  ceremonyPhase: CeremonyPhase;
  coinTossResult: CoinTossResult | null;
  kickoffResult: KickoffResult | null;
  isSimulatingInstantly: boolean;
  aiDecisionMaker: boolean;
  pendingTacticalDecision?: 'punt' | 'field_goal' | 'go_for_it';
}
```

### 5. ActionsContext (Update Frequency: Never - stable references)

**Data:** All action functions (initializeGame, handleCoinTossChoices, startGame, proceedToKickoff, proceedToGamePlay, pauseGame, resumeGame, playNextPlay, setSimulationSpeed, submitDecision, resetGame, simulateInstantly, toggleAiDecisionMaker)
**Consumers:** All components that trigger actions
**Re-render frequency:** Never (functions are stable with useCallback)

```typescript
interface GameActionsContextValue {
  initializeGame: (
    gameId: string,
    homeTeam: TeamInfo,
    awayTeam: TeamInfo,
    userTeamId: string | null
  ) => Promise<void>;
  handleCoinTossChoices: (choices: CoinTossChoices) => void;
  startGame: () => void;
  proceedToKickoff: () => void;
  proceedToGamePlay: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  playNextPlay: () => void;
  setSimulationSpeed: (speed: SimulationSpeed) => void;
  submitDecision: (optionId: string) => void;
  resetGame: () => void;
  simulateInstantly: () => Promise<void>;
  toggleAiDecisionMaker: () => void;
}
```

## Component Decomposition Plan

Based on STYLE_GUIDE.md (max 200 lines per component), split LiveGameBroadcast (815 lines):

### Current Structure Analysis

```
LiveGameBroadcast.tsx - 815 lines ❌ EXCEEDS LIMIT
├── 14 useState hooks - Too many for single component
├── 8 useEffect hooks - Complex orchestration
├── Multiple distinct sections (header, scoreboard, field, commentary, stats, controls)
└── Multiple modals (coin toss, kickoff, pause)
```

### Proposed Component Hierarchy

```
LiveGameBroadcast/ (main orchestrator, ~150 lines)
├── index.tsx
├── types.ts
├── index.test.tsx
└── components/
    ├── GameHeader/ (~100 lines)
    │   ├── index.tsx
    │   ├── components/
    │   │   ├── TeamDisplay/
    │   │   └── GameStatus/
    │   └── index.test.tsx
    ├── GameBoard/ (~150 lines)
    │   ├── index.tsx
    │   ├── components/
    │   │   ├── ScoreDisplay/
    │   │   ├── FieldVisualization/
    │   │   └── WeekScoreboard/
    │   └── index.test.tsx
    ├── GamePanels/ (~150 lines)
    │   ├── index.tsx
    │   ├── components/
    │   │   ├── PlayByPlayCommentary/
    │   │   └── PlayerStatsPanel/
    │   └── index.test.tsx
    ├── GameControls/ (~100 lines)
    │   ├── index.tsx
    │   ├── components/
    │   │   ├── SpeedControls/
    │   │   ├── ActionButtons/
    │   │   └── TacticalPrompts/
    │   └── index.test.tsx
    └── GameModals/ (~150 lines)
        ├── index.tsx
        ├── components/
        │   ├── CoinTossModal/
        │   ├── KickoffModal/
        │   └── PauseModal/
        └── index.test.tsx
```

### Decomposition Strategy

1. **Extract GameHeader** (lines ~1-100 in current file)
   - Team names, logos, abbreviations
   - Game status badge (pre-game, live, final)
   - Week number display
   - Dependencies: StaticGameContext only

2. **Extract GameBoard** (lines ~100-300)
   - Score display
   - Field visualization
   - Week scoreboard
   - Dependencies: GameStateContext, StaticGameContext

3. **Extract GamePanels** (lines ~300-550)
   - Play-by-play commentary
   - Player stats panel
   - Dependencies: PlayByPlayContext, GameStateContext

4. **Extract GameControls** (lines ~550-700)
   - Simulation speed controls
   - Action buttons (pause, resume, play next)
   - Tactical prompts
   - Dependencies: UIStateContext, ActionsContext

5. **Extract GameModals** (lines ~700-815)
   - Coin toss modal
   - Kickoff modal
   - Pause modal
   - Dependencies: UIStateContext, ActionsContext

## Implementation Patterns

### Phase 1: Create New Context Structure (Non-Breaking)

```typescript
// Step 1: Create individual context files
// - Keep existing gamePlay.tsx working
// - Create new contexts in parallel
// - Export both old and new providers

// Step 2: Build composite provider
// lib/gamePlay/index.tsx
export function GamePlayProviderV2({ children, gameId, homeTeam, awayTeam, userTeamId }: Props) {
  // Local state management (same as current implementation)
  const [staticGame, setStaticGame] = useState<StaticGameState>({...});
  const [gameState, setGameState] = useState<SimulationGameState | null>(null);
  const [uiState, setUIState] = useState<UIState>({...});

  // Memoized values for each context
  const staticValue = useMemo(() => staticGame, [staticGame.gameId, staticGame.homeTeam, staticGame.awayTeam]);
  const gameStateValue = useMemo(() => ({ gameState, homeTeamStats, awayTeamStats, playerStats }), [gameState]);
  const uiStateValue = useMemo(() => uiState, [uiState.speed, uiState.isPaused, uiState.ceremonyPhase]);

  // Stable action functions
  const actions = useMemo(() => ({
    initializeGame: useCallback(...),
    startGame: useCallback(...),
    // ... all actions
  }), []);

  return (
    <StaticGameProvider value={staticValue}>
      <GameStateProvider value={gameStateValue}>
        <PlayByPlayProvider value={{ plays }}>
          <UIStateProvider value={uiStateValue}>
            <ActionsProvider value={actions}>
              {children}
            </ActionsProvider>
          </UIStateProvider>
        </PlayByPlayProvider>
      </GameStateProvider>
    </StaticGameProvider>
  );
}

// Step 3: Migrate one component at a time
// - Start with components that only use static data (GameHeader)
// - End with complex components (TacticalPrompts)
```

### Phase 2: Migrate Consumers Incrementally

```typescript
// Before: LiveGameBroadcast.tsx
function LiveGameBroadcastInner() {
  const { gameState, plays, homeTeam, awayTeam, initializeGame, startGame } = useGamePlay();
  // 815 lines...
}

// After: Split into smaller components
function GameHeader() {
  const { homeTeam, awayTeam, currentWeek } = useStaticGame(); // Only re-renders when teams change
  // ~100 lines
}

function ScoreDisplay() {
  const { gameState, homeTeamStats, awayTeamStats } = useGameState(); // Re-renders every play
  // ~150 lines
}

function PlayByPlayCommentary() {
  const { plays } = usePlays(); // Re-renders when plays array changes
  // ~200 lines
}

function GameControls() {
  const { speed, isPaused } = useGameUI(); // Re-renders on UI changes
  const { pauseGame, resumeGame, setSimulationSpeed } = useGameActions(); // Never re-renders
  // ~150 lines
}
```

### Phase 3: Remove Legacy Context

```typescript
// After all components migrated:
// 1. Rename GamePlayProviderV2 -> GamePlayProvider
// 2. Rename useGamePlay -> useGamePlayLegacy
// 3. Update any remaining consumers
// 4. Delete gamePlay.tsx
// 5. Delete useGamePlay hook
```

### Migration Safety

1. **Feature flag the new implementation:**

```typescript
const USE_V2_CONTEXT = import.meta.env.VITE_USE_V2_CONTEXT === 'true';

function LiveGameBroadcast() {
  if (USE_V2_CONTEXT) {
    return <LiveGameBroadcastV2 />;
  }
  return <LiveGameBroadcastLegacy />;
}
```

2. **Run both implementations in parallel:**

```typescript
function LiveGameBroadcast() {
  // Mount both, but only show one
  return (
    <>
      <GamePlayProviderLegacy><LiveGameBroadcastLegacy /></GamePlayProviderLegacy>
      <div style={{ display: 'none' }}>
        <GamePlayProviderV2><LiveGameBroadcastV2 /></GamePlayProviderV2>
      </div>
    </>
  );
}

// Compare render counts, performance metrics
```

3. **Test coverage:**

```typescript
// LiveGameBroadcast.test.tsx
describe('LiveGameBroadcast - V2 Context', () => {
  it('renders with V2 context', () => {
    vi.stubEnv('VITE_USE_V2_CONTEXT', 'true');
    render(<LiveGameBroadcast {...props} />);
    // Assertions
  });
});
```

## Risk Mitigation

### Potential Performance Issues

**Risk:** Over-memoization causing memory issues
**Mitigation:** Only memoize context values, not every intermediate calculation. Profile before and after.

**Risk:** Deep dependency arrays in useMemo causing bugs
**Mitigation:** Use ESLint react-hooks exhaustive-deps rule, test thoroughly after changes.

**Risk:** Context provider nesting causing prop drilling
**Mitigation:** Keep nesting to 3-4 levels max. Group related contexts together.

### Migration Strategy

**Risk:** Breaking changes during migration
**Mitigation:** Use feature flags, migrate incrementally, keep old code working until fully verified.

**Risk:** State synchronization between old and new contexts
**Mitigation:** Don't run both simultaneously. Use feature flag to switch between them.

**Risk:** Test failures due to hook changes
**Mitigation:** Update tests alongside code migration, use integration tests to catch regressions.

### Testing Approach

**Unit Tests:**

- Test each context provider independently
- Test custom hooks with @testing-library/react-hooks
- Verify memoization with render count tracking

**Integration Tests:**

- Test full game flow with split contexts
- Verify data flow between contexts
- Test edge cases (game over, errors, loading states)

**Performance Tests:**

- Use React DevTools Profiler before and after
- Measure re-render counts per component
- Track rendering time with Profiler

**Regression Tests:**

- Test existing functionality still works
- Compare V1 vs V2 behavior
- Screenshot testing for UI consistency

## Open Questions (RESOLVED)

1. **How to handle cross-context state updates?**
   - What we know: ActionsContext needs access to all state setters
   - What's unclear: Should actions be in one context or split by domain?
   - Recommendation: Keep all actions in ActionsContext for simplicity, use useCallback for stable references
   - **Resolved (Phase 4 plans):** Actions are unified in a single `GameActionsContext` (Plan 04-03), memoized once in the engine and passed through as a stable reference by the composing provider (Plan 04-05). Not split by domain.

2. **Should we use use-context-selector library?**
   - What we know: Library provides fine-grained re-render control
   - What's unclear: Is it worth the additional dependency?
   - Recommendation: Start without it, add only if profiling shows need for more optimization
   - **Resolved (Phase 4 plans):** No `use-context-selector` dependency is added. Fine-grained re-render control is achieved via 5 separate contexts + per-slice `useMemo` in the composing provider (Plan 04-05); no new package (D-03 / T-04-SC: no installs).

3. **How to handle async operations in split contexts?**
   - What we know: initializeGame and simulateInstantly are async
   - What's unclear: Where should loading/error state live?
   - Recommendation: UIStateContext for loading/error, actions don't need to know about UI
   - **Resolved (Phase 4 plans):** `isLoading` and `error` live in `GameUiState` (Plan 04-02 slice bucketing); actions remain UI-agnostic in `GameActionsValue`.

4. **Best way to measure baseline performance?**
   - What we know: React DevTools Profiler shows render counts and times
   - What's unclear: What metrics to track?
   - Recommendation: Track render counts for ScoreDisplay, PlayByPlayCommentary, PlayerStatsPanel before/after
   - **Resolved (Phase 4 plans):** Baseline slice update-frequency metrics are captured in Plan 04-01 (04-BASELINE.md). Per D-03, render-count validation is a manual React DevTools Profiler check only — no automated render-count tests; automated tests assert slice reference-equality instead (Plan 04-05).

## Sources

### Primary (HIGH confidence)

- **[React Context Module Pattern](https://blog.variant.no/react-context-module-pattern-63fcd9aacd0d)** - Complete guide to organizing contexts (Jul 2022)
- **[How to Handle React Context Performance Issues](https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view)** - 2026 context optimization patterns (Jan 2026)
- **[STYLE_GUIDE.md](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/docs/STYLE_GUIDE.md)** - Project-specific standards and patterns
- **Current gamePlay.tsx** - 3,081 lines of existing monolithic context (Feb 2025)

### Secondary (MEDIUM confidence)

- **[React Performance Optimization 2025](https://www.growin.com/blog/react-performance-optimization-2025/)** - Context splitting best practices (Jun 2025)
- **[React Context API Explained 2026 Guide](https://medium.com/@ayush22005kumar/react-context-api-explained-purpose-usage-examples-and-best-practices-2026-guide-b7b4f93926f9)** - Current best practices
- **[Best Practices for React UI Testing in 2026](https://trio.dev/best-practices-for-react-ui-testing/)** - Testing strategies
- **[Eight Essential Decomposition Strategies for React Components](https://blog.stackademic.com/eight-essential-decomposition-strategies-for-react-components-b22279c1049f)** - Component breakdown patterns (Mar 2024)

### Tertiary (LOW confidence)

- **[React Component Testing Best Practices for 2025](https://dev.to/tahamjp/react-component-testing-best-practices-for-2025-2674)** - Testing patterns (Sep 2025)
- **[Why Your React App Re-Renders 100 Times](https://medium.com/@saad.minhas.codes/why-your-react-app-re-renders-100-times-and-how-to-fix-it-6ed757cdfff7)** - Re-render debugging
- **[React components composition: how to get it right](https://www.developerway.com/posts/components-composition-how-to-get-it-right)** - Composition patterns (Apr 2022)

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH - React Context API is mature, well-documented
- Architecture: HIGH - Multiple authoritative sources confirm patterns
- Pitfalls: HIGH - Well-documented common mistakes, verified with official sources
- Component decomposition: MEDIUM - Based on STYLE_GUIDE.md and general React best practices
- Testing strategies: MEDIUM - React Testing Library patterns well-established

**Research date:** 2026-02-06
**Valid until:** 2026-03-06 (30 days - React patterns evolve slowly)

## Current State Analysis

### GamePlay Context Structure (3,081 lines)

**State Management:**

- 1 monolithic context (GamePlayContext)
- 29 React hooks (useState, useEffect, useCallback)
- 17 state values in GamePlayState interface
- 12 action functions

**Data Slices by Update Frequency:**

| Data Slice                             | Current Location     | Update Frequency                  | Estimated Re-renders/minute |
| -------------------------------------- | -------------------- | --------------------------------- | --------------------------- |
| gameId, homeTeam, awayTeam, userTeamId | GamePlayState        | Once per game                     | 0                           |
| backgroundGames, currentWeek           | GamePlayState        | Once per game, occasional updates | 0-1                         |
| gameState, stats                       | GamePlayState        | Every play (2-5 seconds)          | 12-30                       |
| plays array                            | GamePlayState        | Every play (appends)              | 12-30                       |
| isPlaying, isPaused, speed             | GamePlayState        | User interaction                  | 5-10                        |
| isAwaitingDecision, tacticalPrompt     | GamePlayState        | Game events                       | 5-15                        |
| isLoading, error                       | GamePlayState        | Async operations                  | 2-5                         |
| ceremonyPhase, coinToss, kickoff       | GamePlayState        | Game phase transitions            | 1-5                         |
| Action functions                       | GamePlayContextValue | Never (stable refs)               | 0                           |

**Problem:** All components consuming GamePlayContext re-render 12-30 times/minute, even if they only use static data like team names.

### Component Breakdown

**LiveGameBroadcast.tsx - 815 lines** (exceeds STYLE_GUIDE.md limit of 200 lines)

**Sub-components currently in same file:**

- Team display (header)
- Score display
- Field visualization
- Play-by-play commentary
- Player stats panel
- Week scoreboard
- Game controls (pause, resume, speed)
- Tactical prompts
- Coin toss modal
- Kickoff modal
- Pause modal

**Dependencies:**

- Uses all of GamePlayContext (14 values, 12 actions)
- 14 local useState hooks
- 8 useEffect hooks for orchestration

**Hooks breakdown:**

```typescript
// Local UI state (14 useState hooks)
const [isMuted, setIsMuted] = useState(false);
const [showGameStatus, setShowGameStatus] = useState(false);
const [hasViewedStatus, setHasViewedStatus] = useState(false);
const [isAdvancing, setIsAdvancing] = useState(false);
const [advanceMessage, setAdvanceMessage] = useState('');
const [showPauseModal, setShowPauseModal] = useState(false);
const [pendingPauseModal, setPendingPauseModal] = useState(false);
const [showField, setShowField] = useState(false);
// ... 6 more local state hooks

// Effect hooks (8 useEffect)
useEffect(() => { initializeGame(...) }, [gameId, homeTeam, awayTeam, userTeamId]);
useEffect(() => { auto-start coin toss... }, [ceremonyPhase]);
useEffect(() => { auto-resume after kickoff... }, [kickoffResult]);
// ... 5 more effects
```

### Performance Baseline (Current State)

**Metrics to Capture:**

1. **Render counts per component** (use React DevTools Profiler)
   - LiveGameBroadcast
   - ScoreDisplay
   - PlayByPlayCommentary
   - PlayerStatsPanel
   - FieldVisualization

2. **Render time per component** (Profiler flame graph)
   - Self time (time spent in component itself)
   - Total time (including children)

3. **Re-render causes** (Profiler "Why did this render?")
   - Context value changes
   - Props changes
   - State changes

4. **Bundle size impact**
   - Current: 3,081 lines in one file
   - After: Estimated 5-6 context files, 5-6 component files

**Expected improvements after split:**

- Components using only static data: 0-1 re-renders/minute (vs 12-30 currently)
- Components using game state: 12-30 re-renders/minute (unchanged, but expected)
- Components using only actions: 0 re-renders/minute (vs 12-30 currently)
- Overall render reduction: ~40-60% for most components

### Next Steps for Planning

1. **Capture baseline metrics** using React DevTools Profiler
2. **Create context split plan** with specific state assignment
3. **Create component decomposition plan** following STYLE_GUIDE.md
4. **Design migration strategy** with feature flags and incremental rollout
5. **Define testing strategy** for both unit and integration tests
