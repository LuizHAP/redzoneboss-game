# STYLE_GUIDE.md

This document defines the coding standards, patterns, and architectural guidelines for the Endzone Simulator project. **All AI assistants (Claude, Cursor, Copilot) and developers MUST follow these rules.**

---

## Table of Contents

1. [File Organization](#file-organization)
2. [Import Rules](#import-rules)
3. [File Size Limits](#file-size-limits)
4. [SOLID Principles](#solid-principles)
5. [Component Patterns](#component-patterns)
6. [State Management](#state-management)
7. [API & Data Layer](#api--data-layer)
8. [Type Definitions](#type-definitions)
9. [Testing Standards](#testing-standards)
10. [Naming Conventions](#naming-conventions)

---

## File Organization

### Directory Structure

```
packages/
├── frontend/src/
│   ├── components/
│   │   └── [feature]/
│   │       └── ComponentName/
│   │           ├── index.tsx            # Main component export
│   │           ├── types.ts             # Types for this component
│   │           ├── hooks.ts             # Hooks (if needed)
│   │           ├── utils.ts             # Utilities (if needed)
│   │           ├── index.test.tsx       # Tests
│   │           └── components/          # Sub-components folder
│   │               ├── SubComponent1/
│   │               │   ├── index.tsx
│   │               │   └── index.test.tsx
│   │               └── SubComponent2/
│   │                   ├── index.tsx
│   │                   └── index.test.tsx
│   ├── hooks/
│   │   └── useHookName/
│   │       ├── index.ts                 # Hook export
│   │       └── index.test.ts            # Tests
│   ├── lib/
│   │   └── [feature]/
│   │       ├── index.tsx                # Context provider
│   │       ├── types.ts                 # Types
│   │       ├── actions.ts               # Actions/mutations
│   │       └── selectors.ts             # Derived state
│   ├── services/
│   │   └── [serviceName]/
│   │       ├── index.ts                 # Service export
│   │       └── types.ts                 # Service types
│   └── types/
│       └── [domain].ts                  # Shared frontend types
│
├── backend/src/
│   ├── controllers/
│   │   └── [resource]/
│   │       ├── index.ts                 # Controller export
│   │       ├── types.ts                 # Request/Response types
│   │       └── index.test.ts            # Tests
│   ├── services/
│   │   └── [domain]/
│   │       ├── index.ts                 # Service export
│   │       ├── types.ts                 # Service types
│   │       └── index.test.ts            # Tests
│   ├── repositories/
│   │   └── [entity]/
│   │       ├── index.ts                 # Repository export
│   │       └── index.test.ts            # Tests
│   ├── db/
│   │   └── schema/
│   │       └── [table].ts               # One table per file
│   └── simulation/
│       └── [concept]/
│           ├── index.ts                 # Main export
│           ├── types.ts                 # Types
│           └── index.test.ts            # Tests
│
└── shared/src/
    ├── types/
    │   └── [domain].ts                  # Domain-specific types
    ├── constants/
    │   └── [domain].ts                  # Domain constants
    └── utils/
        └── [utilityName]/
            ├── index.ts                 # Utility export
            └── index.test.ts            # Tests
```

### Component Folder Structure Example

```
components/
└── live-game-ui/
    └── CoinTossModal/
        ├── index.tsx              # Main CoinTossModal component
        ├── types.ts               # CoinTossModalProps, etc.
        ├── index.test.tsx         # Tests for CoinTossModal
        └── components/
            ├── AnimatedCoin/
            │   ├── index.tsx      # AnimatedCoin component
            │   └── index.test.tsx
            └── TeamDisplay/
                ├── index.tsx      # TeamDisplay component
                └── index.test.tsx
```

---

## Import Rules

### FORBIDDEN: Barrel Imports (Re-exporting)

**DO NOT** create `index.ts` files that re-export from multiple modules. This pattern:
- Increases bundle size
- Creates circular dependency risks
- Makes tree-shaking less effective
- Obscures actual dependencies

```typescript
// ❌ BAD - Barrel file that re-exports multiple components
// components/ui/index.ts
export { Button } from './Button';
export { Card } from './Card';
export { Dialog } from './Dialog';

// ❌ BAD - Importing from barrel
import { Button, Card, Dialog } from '@/components/ui';

// ✅ GOOD - Each component has its own folder with index.tsx
// Import directly from component folder
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
```

### ALLOWED: Single Component index.tsx

Using `index.tsx` as the main file for a SINGLE component is correct:

```typescript
// ✅ GOOD - Component folder structure
// components/ui/Button/index.tsx - exports Button component
// components/ui/Button/types.ts - Button types

// Import from folder (resolves to index.tsx)
import { Button } from '@/components/ui/Button';
import type { ButtonProps } from '@/components/ui/Button/types';
```

### Import Order

Organize imports in this order, separated by blank lines:

```typescript
// 1. React and framework imports
import * as React from 'react';
import { useNavigate } from '@tanstack/react-router';

// 2. External library imports
import { z } from 'zod';
import { eq, and } from 'drizzle-orm';

// 3. Internal absolute imports (@/)
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';

// 4. Internal relative imports
import { formatScore } from './utils';
import type { GameState } from './types';

// 5. Type-only imports (always last)
import type { TeamInfo } from '@/types/team.types';
```

### Path Aliases

Use path aliases for cleaner imports:

```typescript
// Frontend
'@/' → 'packages/frontend/src/'

// Backend
'@/' → 'packages/backend/src/'

// Shared (from other packages)
'@endzone/shared' → 'packages/shared/src/'
```

---

## File Size Limits

### Maximum Lines Per File

| File Type | Max Lines | Action if Exceeded |
|-----------|-----------|-------------------|
| Component | 200 | Split into sub-components |
| Hook | 100 | Extract helper functions |
| Service | 150 | Split by responsibility |
| Controller | 200 | Create sub-controllers or services |
| Types | 150 | Split by domain |
| Utils | 100 | One utility per file |
| Test | 300 | Split into multiple test files |

### When a File Exceeds Limits

1. **Identify responsibilities** - List all things the file does
2. **Group related logic** - Find cohesive groups
3. **Extract to new files** - One responsibility per file
4. **Update imports** - Use direct imports to new files

---

## SOLID Principles

### Single Responsibility Principle (SRP)

Each module/class/function should have ONE reason to change.

```typescript
// ❌ BAD - Multiple responsibilities
class GameController {
  generateSchedule() { /* ... */ }
  simulateGame() { /* ... */ }
  calculateStandings() { /* ... */ }
  saveToDatabase() { /* ... */ }
}

// ✅ GOOD - Single responsibility each
class ScheduleService {
  generate(teams: Team[]): Schedule { /* ... */ }
}

class SimulationService {
  simulate(game: Game): GameResult { /* ... */ }
}

class StandingsService {
  calculate(results: GameResult[]): Standings { /* ... */ }
}

class GameRepository {
  save(game: Game): Promise<void> { /* ... */ }
}
```

### Open/Closed Principle (OCP)

Open for extension, closed for modification. Use composition and strategies.

```typescript
// ❌ BAD - Must modify to add new schedule type
function generateSchedule(type: string) {
  if (type === 'nfl') { /* NFL logic */ }
  else if (type === 'college') { /* College logic */ }
  // Must add new else-if for each type
}

// ✅ GOOD - Extend without modification
interface ScheduleStrategy {
  generate(teams: Team[]): Schedule;
}

class NFLScheduleStrategy implements ScheduleStrategy {
  generate(teams: Team[]): Schedule { /* NFL logic */ }
}

class CollegeScheduleStrategy implements ScheduleStrategy {
  generate(teams: Team[]): Schedule { /* College logic */ }
}

function generateSchedule(strategy: ScheduleStrategy, teams: Team[]) {
  return strategy.generate(teams);
}
```

### Liskov Substitution Principle (LSP)

Subtypes must be substitutable for their base types.

```typescript
// ✅ GOOD - All players can be used interchangeably
interface Player {
  id: string;
  name: string;
  getOverallRating(): number;
}

class QuarterBack implements Player {
  id: string;
  name: string;
  armStrength: number;

  getOverallRating(): number {
    return this.armStrength * 0.4 + /* other factors */;
  }
}
```

### Interface Segregation Principle (ISP)

Clients should not depend on interfaces they don't use.

```typescript
// ❌ BAD - Large interface forces unused dependencies
interface GamePlayContext {
  gameState: GameState;
  plays: Play[];
  stats: Stats;
  initializeGame(): void;
  startGame(): void;
  pauseGame(): void;
  resumeGame(): void;
  submitDecision(): void;
  simulateInstantly(): void;
}

// ✅ GOOD - Segregated interfaces
interface GamePlayState {
  gameState: GameState;
  plays: Play[];
  stats: Stats;
}

interface GamePlayControls {
  startGame(): void;
  pauseGame(): void;
  resumeGame(): void;
}

interface GamePlayActions {
  initializeGame(): void;
  submitDecision(): void;
  simulateInstantly(): void;
}
```

### Dependency Inversion Principle (DIP)

Depend on abstractions, not concretions.

```typescript
// ❌ BAD - Direct dependency on concrete implementation
class GameService {
  private db = getDatabase(); // Concrete dependency

  async saveGame(game: Game) {
    await this.db.insert(games).values(game);
  }
}

// ✅ GOOD - Depend on abstraction
interface GameRepository {
  save(game: Game): Promise<void>;
  findById(id: string): Promise<Game | null>;
}

class GameService {
  constructor(private repository: GameRepository) {}

  async saveGame(game: Game) {
    await this.repository.save(game);
  }
}

// Concrete implementation
class DrizzleGameRepository implements GameRepository {
  constructor(private db: Database) {}

  async save(game: Game) {
    await this.db.insert(games).values(game);
  }

  async findById(id: string) {
    return this.db.query.games.findFirst({ where: eq(games.id, id) });
  }
}
```

---

## Component Patterns

### Component Structure

```typescript
// ComponentName.tsx - Max 200 lines

// 1. Imports
import * as React from 'react';
import { Button } from '@/components/ui/Button';
import type { ComponentProps } from './ComponentName.types';

// 2. Sub-components (if small, otherwise separate file)
function SubComponent({ value }: { value: string }) {
  return <span>{value}</span>;
}

// 3. Main component
export function ComponentName({ prop1, prop2 }: ComponentProps) {
  // 3a. Hooks (at the top)
  const [state, setState] = React.useState<string>('');
  const { data } = useCustomHook();

  // 3b. Derived state
  const derivedValue = React.useMemo(() => /* ... */, [dep]);

  // 3c. Callbacks
  const handleClick = React.useCallback(() => {
    // handler logic
  }, [dependencies]);

  // 3d. Effects
  React.useEffect(() => {
    // effect logic
  }, [dependencies]);

  // 3e. Early returns
  if (!data) return <Loading />;
  if (error) return <Error />;

  // 3f. Render
  return (
    <div>
      <SubComponent value={state} />
      <Button onClick={handleClick}>Click</Button>
    </div>
  );
}
```

### Component Splitting Rules

Split a component when:
- It exceeds 200 lines
- It has more than 3 useState hooks
- It renders multiple distinct sections
- It has complex conditional rendering
- It handles multiple user interactions

```typescript
// ❌ BAD - Large monolithic component
function GamePage() {
  // 500+ lines of code handling:
  // - Game state
  // - Score display
  // - Field visualization
  // - Play-by-play
  // - Stats panel
  // - Tactical decisions
}

// ✅ GOOD - Composed from smaller components
function GamePage() {
  return (
    <GameProvider>
      <GameHeader />
      <ScoreDisplay />
      <FieldVisualization />
      <div className="grid">
        <PlayByPlay />
        <StatsPanel />
      </div>
      <TacticalDecisionModal />
    </GameProvider>
  );
}
```

---

## State Management

### Context Structure

Split contexts by concern:

```typescript
// ❌ BAD - Monolithic context
const GameContext = createContext<{
  state: GameState;
  actions: GameActions;
  ui: UIState;
}>(null);

// ✅ GOOD - Separate contexts
const GameStateContext = createContext<GameState>(null);
const GameActionsContext = createContext<GameActions>(null);
const GameUIContext = createContext<UIState>(null);

// Compose in provider
function GameProvider({ children }: { children: ReactNode }) {
  return (
    <GameStateProvider>
      <GameActionsProvider>
        <GameUIProvider>
          {children}
        </GameUIProvider>
      </GameActionsProvider>
    </GameStateProvider>
  );
}
```

### Custom Hooks

One hook per file, single responsibility:

```typescript
// useGameState.ts
export function useGameState() {
  const context = useContext(GameStateContext);
  if (!context) throw new Error('useGameState must be within GameProvider');
  return context;
}

// useGameActions.ts
export function useGameActions() {
  const context = useContext(GameActionsContext);
  if (!context) throw new Error('useGameActions must be within GameProvider');
  return context;
}

// useGameScore.ts - Derived state hook
export function useGameScore() {
  const { score } = useGameState();
  return {
    homeScore: score.home,
    awayScore: score.away,
    isHomeWinning: score.home > score.away,
    isTied: score.home === score.away,
  };
}
```

---

## API & Data Layer

### Service Layer Pattern

```typescript
// services/gameApi.ts
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const gameApi = {
  async getGame(id: string): Promise<Game> {
    const response = await fetch(`${API_BASE}/games/${id}`);
    if (!response.ok) throw new ApiError(response);
    return response.json();
  },

  async simulateGame(id: string): Promise<GameResult> {
    const response = await fetch(`${API_BASE}/games/${id}/simulate`, {
      method: 'POST',
    });
    if (!response.ok) throw new ApiError(response);
    return response.json();
  },
};
```

### Repository Pattern (Backend)

```typescript
// repositories/GameRepository.ts
export interface IGameRepository {
  findById(id: string): Promise<Game | null>;
  findByWeek(week: number): Promise<Game[]>;
  save(game: Game): Promise<void>;
  updateScore(id: string, score: Score): Promise<void>;
}

export class GameRepository implements IGameRepository {
  constructor(private db: Database) {}

  async findById(id: string): Promise<Game | null> {
    return this.db.query.games.findFirst({
      where: eq(games.id, id),
    });
  }

  // ... other methods
}
```

---

## Type Definitions

### Type File Organization

```typescript
// types/game.types.ts - Domain types only

// Enums first
export type GamePhase = 'pre_game' | 'playing' | 'halftime' | 'game_over';
export type Quarter = 1 | 2 | 3 | 4;

// Base interfaces
export interface Score {
  home: number;
  away: number;
}

// Complex interfaces (composed from base)
export interface GameState {
  id: string;
  phase: GamePhase;
  quarter: Quarter;
  score: Score;
}

// Utility types last
export type GameStateUpdate = Partial<Omit<GameState, 'id'>>;
```

### Shared Types Location

Types used by multiple packages go in `packages/shared/src/types/`:

```
shared/src/types/
├── game.types.ts       # Game-related types
├── team.types.ts       # Team-related types
├── player.types.ts     # Player-related types
├── simulation.types.ts # Simulation-specific types
└── api.types.ts        # API request/response types
```

---

## Testing Standards

### Test File Location

Tests live next to the code they test:

```
ComponentName.tsx
ComponentName.test.tsx    # Unit tests
ComponentName.e2e.test.ts # E2E tests (if needed)
```

### Test Structure

```typescript
// ComponentName.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  // Group by feature/behavior
  describe('rendering', () => {
    it('renders with default props', () => {
      render(<ComponentName />);
      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });

  describe('user interactions', () => {
    it('handles click events', () => {
      const onClick = vi.fn();
      render(<ComponentName onClick={onClick} />);
      fireEvent.click(screen.getByRole('button'));
      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('edge cases', () => {
    it('handles empty data gracefully', () => {
      render(<ComponentName data={[]} />);
      expect(screen.getByText('No data')).toBeInTheDocument();
    });
  });
});
```

---

## Naming Conventions

### Files and Directories

| Type | Convention | Example |
|------|------------|---------|
| Component | PascalCase | `GameCard.tsx` |
| Hook | camelCase with `use` prefix | `useGameState.ts` |
| Utility | camelCase | `formatScore.ts` |
| Type file | kebab-case with `.types` | `game.types.ts` |
| Constant file | kebab-case with `.constants` | `game.constants.ts` |
| Test file | Same as source with `.test` | `GameCard.test.tsx` |
| Service | camelCase with `Service` suffix | `gameService.ts` |
| Repository | PascalCase with `Repository` suffix | `GameRepository.ts` |

### Code Naming

```typescript
// Constants - SCREAMING_SNAKE_CASE
const MAX_PLAYERS_PER_TEAM = 53;
const API_BASE_URL = 'http://localhost:3001';

// Types/Interfaces - PascalCase
interface GameState { }
type GamePhase = 'playing' | 'paused';

// Functions - camelCase, verb-first for actions
function calculateScore() { }
function handleClick() { }
function formatTime() { }

// Boolean variables - is/has/should prefix
const isLoading = true;
const hasError = false;
const shouldRefresh = true;

// Event handlers - handle prefix
const handleSubmit = () => { };
const handleChange = () => { };

// React components - PascalCase
function GameCard() { }
function PlayerStatsPanel() { }
```

---

## Quick Reference Checklist

Before committing code, verify:

- [ ] No barrel imports (no `index.ts` re-exports)
- [ ] All files under line limits
- [ ] Direct imports only (no `from '@/components'`)
- [ ] One responsibility per file
- [ ] Types in separate `.types.ts` files
- [ ] Hooks in separate `.hooks.ts` files (if >50 lines)
- [ ] Services use repository pattern
- [ ] Components under 200 lines
- [ ] Tests exist for new code
- [ ] Naming follows conventions

---

## Migration Guide

When refactoring existing code:

1. **Identify violations** using the analysis above
2. **Create new structure** following this guide
3. **Move code incrementally** - one file at a time
4. **Update imports** to use direct paths
5. **Delete barrel exports** after all imports updated
6. **Run tests** after each change
7. **Update documentation** if patterns change

---

*Last updated: 2025-01-11*
*Version: 1.0.0*
