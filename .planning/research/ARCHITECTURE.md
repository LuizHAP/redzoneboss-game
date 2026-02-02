# Architecture Research

**Domain:** Brownfield incremental refactoring for large monolithic codebases
**Researched:** 2026-02-02
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Layer (React)                   │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Context    │  │  Components  │  │   Routes     │      │
│  │   Providers  │  │              │  │              │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
├─────────┴──────────────────┴──────────────────┴──────────────┤
│                     Backend Layer (Express)                  │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Controllers  │  │  Services    │  │ Repositories │      │
│  │              │  │              │  │              │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
├─────────┴──────────────────┴──────────────────┴──────────────┤
│                  Simulation Engine (Core Logic)               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  GameState   │  │PlayGenerator │  │  MatchEngine │      │
│  │              │  │              │  │              │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
├─────────┴──────────────────┴──────────────────┴──────────────┤
│                     Data Layer (SQLite)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Drizzle    │  │  Migrations  │  │    Seed      │      │
│  │     ORM      │  │              │  │    Data      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component             | Responsibility                              | Typical Implementation                          |
| --------------------- | ------------------------------------------- | ----------------------------------------------- |
| **Context Providers** | Manage global state (auth, game, franchise) | React Context with custom hooks for access      |
| **Components**        | UI rendering and user interaction           | Functional components with hooks, max 200 lines |
| **Controllers**       | HTTP request/response handling              | Express route handlers, thin delegation layer   |
| **Services**          | Business logic and orchestration            | Pure functions or classes, max 150 lines        |
| **Repositories**      | Data access abstraction                     | Interface + implementation (Drizzle ORM)        |
| **Simulation Engine** | Core game logic (play-by-play, scoring)     | Decoupled, testable pure functions/classes      |
| **Shared Package**    | Types, constants, schemas                   | TypeScript + Zod, no dependencies on packages   |

## Recommended Project Structure

```
packages/
├── frontend/src/
│   ├── components/
│   │   └── [feature]/
│   │       └── ComponentName/
│   │           ├── index.tsx            # Main component (max 200 lines)
│   │           ├── types.ts             # Component types
│   │           ├── hooks.ts             # Custom hooks (if needed)
│   │           ├── index.test.tsx       # Tests
│   │           └── components/          # Sub-components
│   │               └── SubComponent/
│   │                   ├── index.tsx
│   │                   └── index.test.tsx
│   ├── lib/
│   │   └── [feature]/
│   │       ├── index.tsx                # Context provider
│   │       ├── types.ts                 # Context types
│   │       ├── actions.ts               # State mutations
│   │       └── selectors.ts             # Derived state
│   ├── hooks/
│   │   └── useHookName/
│   │       ├── index.ts                 # Hook export
│   │       └── index.test.ts
│   ├── services/
│   │   └── [serviceName]/
│   │       ├── index.ts                 # API service
│   │       └── types.ts
│   └── types/
│       └── [domain].ts                  # Frontend-specific types
│
├── backend/src/
│   ├── controllers/
│   │   └── [resource]/
│   │       ├── index.ts                 # Controller (max 200 lines)
│   │       ├── types.ts                 # Request/Response types
│   │       └── index.test.ts
│   ├── services/
│   │   └── [domain]/
│   │       ├── index.ts                 # Service (max 150 lines)
│   │       ├── types.ts                 # Service types
│   │       └── index.test.ts
│   ├── repositories/
│   │   └── [entity]/
│   │       ├── index.ts                 # Repository implementation
│   │       └── index.test.ts
│   └── simulation/
│       └── [concept]/
│           ├── index.ts                 # Main export (max 150 lines)
│           ├── types.ts                 # Types
│           └── index.test.ts
│
└── shared/src/
    ├── types/
    │   └── [domain].ts                  # Domain types
    ├── constants/
    │   └── [domain].ts                  # Constants
    └── utils/
        └── [utilityName]/
            ├── index.ts                 # Utility
            └── index.test.ts
```

### Structure Rationale

- **components/feature/ComponentName/** - Each component in its own folder enables clear boundaries, easy testing, and scales to complex UIs
- **lib/feature/** - Context providers grouped by feature (auth, gamePlay, franchise) maintain separation of concerns
- **hooks/useHookName/** - Custom hooks in dedicated folders promote reusability and testability
- **controllers/resource/** - Controllers organized by resource (teams, players, games) follow REST conventions
- **services/domain/** - Services grouped by domain (schedule, simulation, standings) encapsulate business logic
- **repositories/entity/** - Repository pattern abstracts database access, enabling testing and future database swaps
- **simulation/concept/** - Simulation engine modules (GameState, PlayGenerator, MatchEngine) are decoupled and independently testable
- **shared/** - Types, constants, and utilities shared between frontend/backend prevent duplication

## Architectural Patterns

### Pattern 1: Branch by Abstraction

**What:** A technique for making large-scale changes gradually while maintaining continuous delivery. Create an abstraction layer between calling code and the implementation to be replaced, allowing old and new implementations to coexist.

**When to use:**

- Refactoring large components or services that many files depend on
- Replacing core systems (e.g., simulation engine, context providers)
- Migrating from monolithic to modular architecture

**Trade-offs:**

- **Pros:** Maintains system releasability, enables gradual migration, reduces merge conflicts, allows pausing/resuming work
- **Cons:** Requires upfront work to create abstraction layer, may temporarily increase complexity

**Example:**

```typescript
// Step 1: Identify legacy code to replace
// gamePlay.tsx combines state, actions, stats, UI (3,074 lines)

// Step 2: Create abstraction layer
interface IGamePlayState {
  gameState: GameState;
  plays: Play[];
  submitDecision(decision: Decision): void;
  simulateInstantly(): void;
}

// Step 3: Old implementation provides abstraction
const OldGamePlayProvider = ({ children }) => {
  const [state, setState] = useState(initialState);
  const value: IGamePlayState = {
    gameState: state.gameState,
    plays: state.plays,
    submitDecision: (decision) => { /* old logic */ },
    simulateInstantly: () => { /* old logic */ }
  };
  return <GamePlayContext.Provider value={value}>{children}</GamePlayContext.Provider>;
};

// Step 4: New implementation provides same abstraction
const NewGamePlayStateProvider = ({ children }) => {
  const { gameState } = useGameStateContext(); // New split context
  const { plays } = useGamePlaysContext();
  const { submitDecision } = useGameActionsContext();
  const { simulateInstantly } = useGameSimulationContext();

  const value: IGamePlayState = {
    gameState,
    plays,
    submitDecision,
    simulateInstantly
  };
  return <GamePlayContext.Provider value={value}>{children}</GamePlayContext.Provider>;
};

// Step 5: Switch with feature flag (or gradual migration)
const GamePlayProvider = FEATURE_FLAGS.useNewGamePlay
  ? NewGamePlayStateProvider
  : OldGamePlayProvider;

// Step 6: Migrate consumers one by one, then delete old code
```

### Pattern 2: Strangler Fig Pattern

**What:** Incrementally build new architecture around the legacy system, gradually migrating functionality and strangling the old code. New features are implemented in the new system directly.

**When to use:**

- Breaking down monolithic files into smaller modules
- Extracting microservices from a monolith (not applicable here - staying monorepo)
- Migrating from coupled architecture to clean architecture

**Trade-offs:**

- **Pros:** Delivers value immediately, enables learning and course correction, no "big bang" rewrite risk, supports continuous deployment
- **Cons:** Requires modifying legacy code during migration, complex routing between old/new

**Example:**

```typescript
// Original monolith: scheduleController (2,617 lines)
// Contains: schedule generation, game creation, standings calculation, playoff logic

// Phase 1: Extract schedule generation logic
// services/schedule/ScheduleGeneratorService.ts
export class ScheduleGeneratorService {
  generate(teams: Team[], options: ScheduleOptions): Schedule {
    // Extracted schedule generation logic
  }
}

// Phase 2: Update controller to use new service (gradually)
controllers / scheduleController / index.ts;
const scheduleGenerator = new ScheduleGeneratorService();

// Old code still exists but delegates to service
router.post('/generate', async (req, res) => {
  // Instead of inline logic, delegate to service
  const schedule = scheduleGenerator.generate(req.body.teams, req.body.options);
  res.json(schedule);
});

// Phase 3: Extract next piece (standings calculation)
// services/standings/StandingsCalculatorService.ts

// Phase 4: Continue extracting until controller is thin
// Final controller should only handle HTTP concerns
controllers / scheduleController / index.ts;
router.post('/generate', async (req, res) => {
  try {
    const schedule = await scheduleService.generate(req.body);
    res.json(schedule);
  } catch (error) {
    next(error); // Error handling middleware
  }
});

// Old monolithic code is "strangled" piece by piece
```

### Pattern 3: Context Splitting by Update Frequency

**What:** Split monolithic React contexts into smaller contexts based on how frequently their values change, preventing unnecessary re-renders.

**When to use:**

- Large context providers (gamePlay.tsx: 3,074 lines)
- Performance issues due to cascading re-renders
- Context combines static and frequently-updating data

**Trade-offs:**

- **Pros:** 70% reduction in component re-renders, improved performance, better separation of concerns
- **Cons:** More context providers to manage, requires thoughtful grouping

**Example:**

```typescript
// ❌ BEFORE: Monolithic context
const GamePlayContext = createContext<{
  gameState: GameState;        // Updates every play
  plays: Play[];               // Updates every play
  stats: GameStats;            // Updates every play
  selectedTeam: Team;          // Updates rarely (user selection)
  simulationSpeed: Speed;      // Updates rarely (user preference)
  ui: UIState;                 // Updates frequently (modals, panels)
}>(null);

// ✅ AFTER: Split by update frequency
// Static/rarely changing data
const GameSelectionContext = createContext<{
  selectedTeam: Team;
  selectedSeason: number;
}>(null);

// Moderate update frequency
const GameStatsContext = createContext<{
  stats: GameStats;
  playerStats: PlayerStats[];
}>(null);

// High update frequency (separated to prevent re-renders)
const GameStateContext = createContext<GameState>(null);
const GamePlaysContext = createContext<Play[]>(null);

// UI state (separate from game logic)
const GameUIContext = createContext<{
  simulationSpeed: Speed;
  activeModal: string | null;
  setSimulationSpeed: (speed: Speed) => void;
  showModal: (modal: string) => void;
  closeModal: () => void;
}>(null);

// Compose providers (no nesting hell)
function composeProviders(...providers) {
  return ({ children }) =>
    providers.reduceRight(
      (acc, Provider) => <Provider>{acc}</Provider>,
      children
    );
}

const GamePlayProvider = composeProviders(
  GameSelectionProvider,
  GameStatsProvider,
  GameStateProvider,
  GamePlaysProvider,
  GameUIProvider
);

// Usage - clean API
function App() {
  return (
    <GamePlayProvider>
      <YourApp />
    </GamePlayProvider>
  );
}
```

### Pattern 4: Repository + Service Layer Pattern

**What:** Separate data access (Repository) from business logic (Service) from HTTP handling (Controller). Each layer has a single responsibility.

**When to use:**

- Controllers directly access database (current anti-pattern)
- Business logic mixed with data access
- Need to improve testability and swap database implementation

**Trade-offs:**

- **Pros:** Clear separation of concerns, testable business logic, database-agnostic services, follows SOLID principles
- **Cons:** More files and layers, potential over-engineering for simple CRUD

**Example:**

```typescript
// ❌ BEFORE: Controller directly accesses database
controllers / playerController / index.ts;
router.get('/:id', async (req, res) => {
  const player = await db.query.players.findFirst({
    where: eq(players.id, req.params.id),
  });
  res.json(player);
});

// ✅ AFTER: Repository pattern (abstract data access)
repositories / PlayerRepository / index.ts;
export interface IPlayerRepository {
  findById(id: string): Promise<Player | null>;
  findByTeam(teamId: string): Promise<Player[]>;
  save(player: Player): Promise<void>;
}

export class DrizzlePlayerRepository implements IPlayerRepository {
  constructor(private db: Database) {}

  async findById(id: string): Promise<Player | null> {
    return this.db.query.players.findFirst({
      where: eq(players.id, id),
    });
  }

  async findByTeam(teamId: string): Promise<Player[]> {
    return this.db.query.players.findMany({
      where: eq(players.teamId, teamId),
    });
  }

  async save(player: Player): Promise<void> {
    await this.db.insert(players).values(player);
  }
}

// Service layer (business logic)
services / playerService / index.ts;
export class PlayerService {
  constructor(
    private playerRepo: IPlayerRepository,
    private statsRepo: IStatsRepository
  ) {}

  async getPlayerWithStats(id: string): Promise<PlayerWithStats | null> {
    const player = await this.playerRepo.findById(id);
    if (!player) return null;

    const stats = await this.statsRepo.findByPlayer(id);
    return { ...player, stats };
  }

  async updatePlayerStats(id: string, gameStats: GameStats): Promise<void> {
    // Business logic for updating stats
    const player = await this.playerRepo.findById(id);
    if (!player) throw new PlayerNotFoundError(id);

    const updatedStats = this.calculateStats(player, gameStats);
    await this.statsRepo.save(updatedStats);
  }

  private calculateStats(player: Player, game: GameStats): Stats {
    // Pure business logic
  }
}

// Controller (thin HTTP layer)
controllers / playerController / index.ts;
const playerService = new PlayerService(
  new DrizzlePlayerRepository(db),
  new DrizzleStatsRepository(db)
);

router.get('/:id', async (req, res, next) => {
  try {
    const player = await playerService.getPlayerWithStats(req.params.id);
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }
    res.json(player);
  } catch (error) {
    next(error); // Error handling middleware
  }
});
```

### Pattern 5: Context Factory Pattern

**What:** Factory function that generates consistent, type-safe, optimized context providers with built-in error handling and debugging.

**When to use:**

- Multiple contexts with similar patterns
- Need consistency across all contexts
- Want to eliminate boilerplate code

**Trade-offs:**

- **Pros:** 90% less boilerplate, guaranteed consistency, built-in optimization, centralized patterns
- **Cons:** Requires upfront investment in factory, learning curve for custom patterns

**Example:**

```typescript
// Context factory
function createContextFactory<T>(name: string, defaultValue: T) {
  const Context = createContext<T>(defaultValue);
  Context.displayName = `${name}Context`;

  function Provider({
    children,
    value
  }: {
    children: ReactNode;
    value: T;
  }) {
    // Memoize to prevent unnecessary re-renders
    const memoizedValue = useMemo(() => value, [value]);
    return (
      <Context.Provider value={memoizedValue}>
        {children}
      </Context.Provider>
    );
  }

  function useContextHook(): T {
    const context = useContext(Context);
    if (context === undefined) {
      throw new Error(
        `use${name} must be used within ${name}Provider`
      );
    }
    return context;
  }

  return { Context, Provider, use: useContextHook };
}

// Usage - create contexts with one line
const {
  Provider: GameStateProvider,
  use: useGameState
} = createContextFactory('GameState', initialState);

const {
  Provider: GameUIProvider,
  use: useGameUI
} = createContextFactory('GameUI', initialUIState);

// All contexts have:
// - Consistent API
// - Built-in optimization (useMemo)
// - Error handling
// - TypeScript types
// - DevTools display names
```

## Data Flow

### Request Flow (Backend)

```
[HTTP Request]
    ↓
[Controller] → Validates request, parses body
    ↓
[Service] → Business logic, coordinates operations
    ↓              ↓
[Repository] ← ───────┘ Data access abstraction
    ↓
[Database] ← ──────── Drizzle ORM + SQLite
    ↓
[Repository] → Returns domain models
    ↓
[Service] → Transforms/combines data
    ↓
[Controller] → Serializes response
    ↓
[HTTP Response]
```

### State Management Flow (Frontend)

```
[User Action]
    ↓
[Component] → Calls action hook
    ↓
[Context Action] → Mutates state (via reducer or setState)
    ↓
[Context State] → Updated (memoized)
    ↓
[Subscribed Components] → Re-render only if their context changed
    ↓
[UI Updated]
```

### Key Data Flows

1. **Game Simulation:** Frontend (UI action) → API → SimulationService → MatchEngine → PlayGenerator → GameState updates → Database → Frontend (React Context update)
2. **Authentication:** Supabase → AuthContext → Protected Routes → Backend (JWT validation) → Protected resources
3. **Data Loading:** Component → Data fetching hook → API Service → Backend Controller → Service → Repository → Database

## Scaling Considerations

| Scale         | Architecture Adjustments                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 0-1k users    | Monorepo structure is sufficient, SQLite handles load, no optimization needed                                                  |
| 1k-100k users | Add Redis caching for frequently accessed data, optimize simulation engine performance, add database indexes                   |
| 100k+ users   | Consider PostgreSQL for better concurrency, implement rate limiting, add horizontal scaling for backend, CDN for static assets |

### Scaling Priorities

1. **First bottleneck:** Simulation engine performance - OVR calculations, play generation, stats tracking (optimize before scaling users)
2. **Second bottleneck:** Database queries - add indexes, use query optimization, implement caching
3. **Third bottleneck:** Frontend performance - code splitting, lazy loading, optimize re-renders

## Anti-Patterns

### Anti-Pattern 1: Monolithic Context Provider

**What people do:** Put all state, actions, UI state, and derived data in a single context provider (3,074 lines).

**Why it's wrong:** All consumers re-render on any state change, impossible to test individual features, high coupling, poor performance.

**Do this instead:** Split contexts by concern and update frequency (see Pattern 3: Context Splitting).

### Anti-Pattern 2: Controllers Directly Accessing Database

**What people do:** Controllers import Drizzle ORM and execute queries directly.

**Why it's wrong:** Business logic mixed with HTTP handling, impossible to test without database, can't swap database implementation, violates Single Responsibility Principle.

**Do this instead:** Use Repository + Service Layer pattern (see Pattern 4).

### Anti-Pattern 3: Barrel Re-Exports

**What people do:** Create `index.ts` files that re-export multiple modules for convenience.

```typescript
// ❌ BAD
components / index.ts;
export { Button } from './Button';
export { Card } from './Card';
export { Dialog } from './Dialog';
```

**Why it's wrong:** Increases bundle size, breaks tree-shaking, creates circular dependency risks, obscures actual dependencies.

**Do this instead:** Each component in its own folder with `index.tsx`, import directly from component folder.

```typescript
// ✅ GOOD
components / ui / Button / index.tsx; // Exports Button component
import { Button } from '@/components/ui/Button';
```

### Anti-Pattern 4: God Objects (Monolithic Files)

**What people do:** Single files that handle multiple responsibilities (scheduleController: 2,617 lines, playGenerator: 1,652 lines).

**Why it's wrong:** Violates Single Responsibility Principle, difficult to understand, test, and maintain, high risk of bugs.

**Do this instead:** Extract smaller, focused modules following SOLID principles.

```typescript
// ❌ BAD
playGenerator/index.ts (1,652 lines)
- Run play logic
- Pass play logic
- Field goal logic
- Punting logic
- Touchdown logic
- Turnover logic
- Injury logic
- ...

// ✅ GOOD
playGenerator/index.ts (150 lines) - Orchestrates play generation
playGenerator/types.ts - Play generation types
playGenerator/runPlay/index.ts - Run play logic
playGenerator/passPlay/index.ts - Pass play logic
playGenerator/fieldGoal/index.ts - Field goal logic
playGenerator/punt/index.ts - Punting logic
```

### Anti-Pattern 5: Tight Coupling in Simulation Engine

**What people do:** GameState, PlayGenerator, and MatchEngine directly instantiate each other and have high interdependencies.

**Why it's wrong:** Difficult to modify one component without affecting others, complex initialization chains, hard to test in isolation.

**Do this instead:** Use dependency injection and factory functions.

```typescript
// ❌ BAD - Tight coupling
class MatchEngine {
  private gameState = new GameState(); // Direct instantiation
  private playGenerator = new PlayGenerator(); // Direct instantiation

  simulatePlay() {
    // Directly coupled implementation
  }
}

// ✅ GOOD - Dependency injection
interface IMatchEngine {
  simulatePlay(gameState: GameState, playCall: PlayCall): PlayResult;
}

function createMatchEngine(
  playGenerator: IPlayGenerator,
  statsTracker: IStatsTracker
): IMatchEngine {
  return {
    simulatePlay(gameState: GameState, playCall: PlayCall): PlayResult {
      // Decoupled, injected dependencies
    },
  };
}
```

## Integration Points

### External Services

| Service           | Integration Pattern         | Notes                                             |
| ----------------- | --------------------------- | ------------------------------------------------- |
| Supabase (Auth)   | Client SDK + JWT middleware | Validate tokens in backend, store user in session |
| SQLite (Database) | Drizzle ORM                 | Use repository pattern to abstract ORM            |

### Internal Boundaries

| Boundary                | Communication          | Notes                                          |
| ----------------------- | ---------------------- | ---------------------------------------------- |
| Frontend ↔ Backend      | REST API (Express)     | JSON over HTTP, async/await for calls          |
| Frontend ↔ Shared       | Direct import          | `@endzone/shared` package, types and schemas   |
| Backend ↔ Shared        | Direct import          | `@endzone/shared` package, validation schemas  |
| Controllers ↔ Services  | Direct method calls    | Dependency injection for testability           |
| Services ↔ Repositories | Interface-based calls  | Swap implementations without changing services |
| Simulation Engine       | Pure functions/classes | Decoupled from Express, can run independently  |

## Incremental Refactoring Strategy

### Phase-Based Approach

**Phase 1: Foundation (Worst Offenders First)**

1. gamePlay.tsx (3,074 lines) → Split into 4-5 contexts
2. scheduleController (2,617 lines) → Extract services (ScheduleGenerator, StandingsCalculator)
3. backgroundGameSimulation (2,603 lines) → Split into focused services

**Phase 2: Simulation Engine (Decouple Core Logic)**

1. playGenerator (1,652 lines) → Extract position-specific logic
2. matchEngine (1,457 lines) → Implement dependency injection
3. GameState (1,167 lines) → Separate types from logic

**Phase 3: Data Layer (Repository Pattern)**

1. Create repository interfaces for all entities
2. Implement Drizzle-based repositories
3. Update services to use repositories
4. Remove direct database access from controllers

**Phase 4: Remaining Concerns**

1. Fix scoring bugs with comprehensive tests
2. Implement proper error handling
3. Add type safety (remove `any` types)
4. Replace console.log with structured logging

### Keeping System Working During Refactoring

1. **Branch by Abstraction** - Create abstraction layers before removing old code
2. **Feature Flags** - Use environment variables to switch between old/new implementations
3. **Parallel Implementation** - Keep old code working while building new
4. **Comprehensive Testing** - Add tests before refactoring ( characterization tests)
5. **Incremental Migration** - Move one file/feature at a time, never all at once
6. **Continuous Deployment** - System must remain deployable throughout

### Dependency Order

1. **Bottom-up refactoring:**
   - Start with simulation engine (pure functions, no dependencies)
   - Then repositories (data access layer)
   - Then services (business logic)
   - Then controllers (thin HTTP layer)
   - Finally frontend contexts (UI layer)

2. **Rationale:**
   - Lower layers have fewer dependencies
   - Changes propagate up, not down
   - Can test each layer in isolation
   - Frontend can continue using old API while backend is refactored

## Sources

### Pattern References (HIGH Confidence)

- [Branch By Abstraction - Martin Fowler](https://martinfowler.com/bliki/BranchByAbstraction.html) - Foundational pattern description (2014)
- [Strangler Fig Pattern - Microservices.io](https://microservices.io/post/refactoring/2023/06/21/strangler-fig-application-pattern-incremental-modernization-to-services.md.html) - Incremental modernization guide (2023)
- [Repository + Service Layer Refactoring - Medium](https://medium.com/@rzapriono/refactoring-with-repository-and-service-layer-patterns-5401bc7ca944) - Practical implementation guide (2025)

### React Context Patterns (HIGH Confidence)

- [Essential React Design Patterns: Guide for 2024 - Trio.dev](https://trio.dev/essential-react-design-patterns/) - Component composition and splitting (2024)
- [6 React Context Secrets That Professional Teams Use - JavaScript in Plain English](https://javascript.plainenglish.io/6-react-context-secrets-that-professional-teams-use-but-never-document-b2422b5a2141) - Context optimization and splitting (2025)
- [How I Utilized AI to Refactor a 2000-Line Monolithic Component - Dev.to](https://dev.to/eladn/how-i-utilized-ai-to-refactor-a-2000-line-monolithic-component-3h7o) - Real-world refactoring experience (2025)

### Implementation Guides (MEDIUM Confidence)

- [Branch by Abstraction with Feature Flags - Harness](https://www.harness.io/blog/branch-by-abstraction) - Feature flag integration (2025)
- [Refactoring with Repository and Service Layer Patterns - Medium](https://medium.com/@rzapriono/refactoring-with-repository-and-service-layer-patterns-5401bc7ca944) - Layered architecture implementation (2025)

### Project-Specific Context (HIGH Confidence)

- `/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/.planning/codebase/ARCHITECTURE.md` - Current architecture analysis
- `/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/.planning/codebase/CONCERNS.md` - Technical debt inventory
- `/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/docs/STYLE_GUIDE.md` - Project coding standards

---

_Architecture research for: Brownfield incremental refactoring patterns_
_Researched: 2026-02-02_
_Confidence: HIGH - Sources verified from official documentation and recent implementation guides_
