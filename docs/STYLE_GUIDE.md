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

### Golden Rules (read first)

These three rules govern every folder and file in the repo:

1. **Folders are `camelCase`.** No `PascalCase`, no `kebab-case` folders. `gameState/`, not
   `GameState/` or `game-state/`.
2. **Files are `camelCase` and named for exactly what they do.** One responsibility per file
   (SRP). The filename must tell you the contents without opening it: `recordGameResult.ts`,
   `drizzleGameRepository.ts`, `computeTeamRecordDeltas.ts`. No `PascalCase` filenames — a
   file that exports a `Button` component lives at `button/button.tsx`, a file that exports a
   `SimulationService` class lives at `simulation/simulationService.ts`.
3. **No `index.ts` / `index.tsx` files** (see the two narrow exceptions below). A unit's main
   file is named after the unit, not `index`. A folder `gameFinalization/` contains
   `finalizeGame.ts`, never `index.ts`. Tests are named after the file under test:
   `finalizeGame.test.ts`, `button.test.tsx`.

### The ONLY allowed `index` files (exceptions)

`index` is permitted **only** where a tool or published contract owns the filename:

- **TanStack Router file-based routes** — the entire `packages/frontend/src/routes/**` tree
  (`index.tsx` is the `/` route, `__root.tsx`, `game.$gameId.tsx`, …) and the generated
  `routeTree.gen.ts`. The router treats these filenames as route paths; do not rename them.
- **Published package entrypoints referenced by `package.json`** — `packages/shared/src/index.ts`
  (its `main`/`types`/`exports "."`) and `packages/shared/src/schemas/index.ts` (its `./schemas`
  export). These are the package's public door, not barrels.
- **Next.js App Router files in the website** — the `packages/website/app/**` tree. Next owns
  `page.tsx`, `layout.tsx`, `route.ts`, `globals.css` and `favicon.ico`, and every folder there is
  a URL segment (`api/rate-limit/clear`), so those names follow Next and the URLs, not the
  camelCase rule. Everything outside `app/` follows this guide.

Everything else uses a descriptive filename. The backend server entry is `server.ts`
(referenced by `package.json` scripts + `main`), not `index.ts`.

### Directory Structure

```
packages/
├── frontend/src/
│   ├── components/
│   │   └── [feature]/
│   │       └── componentName/
│   │           ├── componentName.tsx        # Main component (same name as folder)
│   │           ├── types.ts                 # Types for this component
│   │           ├── hooks.ts                 # Hooks (if needed)
│   │           ├── utils.ts                 # Utilities (if needed)
│   │           ├── componentName.test.tsx   # Tests
│   │           └── components/               # Sub-components folder
│   │               ├── subComponentOne/
│   │               │   ├── subComponentOne.tsx
│   │               │   └── subComponentOne.test.tsx
│   │               └── subComponentTwo/
│   │                   ├── subComponentTwo.tsx
│   │                   └── subComponentTwo.test.tsx
│   ├── hooks/
│   │   └── useHookName/
│   │       ├── useHookName.ts                # Hook (same name as folder)
│   │       └── useHookName.test.ts           # Tests
│   ├── lib/
│   │   └── [feature]/
│   │       ├── [feature]Provider.tsx         # Context provider
│   │       ├── types.ts                      # Types
│   │       ├── actions.ts                    # Actions/mutations
│   │       └── selectors.ts                  # Derived state
│   ├── services/
│   │   └── [serviceName]/
│   │       ├── [serviceName].ts              # Service (same name as folder)
│   │       └── types.ts                      # Service types
│   ├── routes/                               # EXCEPTION: TanStack owns these names
│   └── types/
│       └── [domain].ts                       # Shared frontend types
│
├── backend/src/
│   ├── domains/
│   │   └── [domain]/
│   │       └── [useCase]/
│   │           ├── [useCase].ts              # The domain operation
│   │           ├── [useCase].test.ts         # Tests
│   │           └── types.ts                  # Types (if needed)
│   ├── controllers/
│   │   └── [resource]/
│   │       ├── [resource]Controller.ts       # Controller (same name as folder + suffix)
│   │       ├── types.ts                       # Request/Response types
│   │       └── [resource]Controller.test.ts   # Tests
│   ├── services/
│   │   └── [domain]/
│   │       ├── [domain]Service.ts             # Service
│   │       ├── types.ts                        # Service types
│   │       └── [domain]Service.test.ts         # Tests
│   ├── repositories/
│   │   └── [entity]/
│   │       ├── drizzle[Entity]Repository.ts   # Concrete impl
│   │       ├── [entity]Repository.ts           # Interface (I-prefix optional)
│   │       └── drizzle[Entity]Repository.test.ts
│   ├── db/
│   │   └── schema/
│   │       └── [table].ts                     # One table per file
│   ├── server.ts                              # Server entry (NOT index.ts)
│   └── simulation/
│       └── [concept]/
│           ├── [concept].ts                   # Main file (same name as folder)
│           ├── types.ts                        # Types
│           └── [concept].test.ts               # Tests
│
└── shared/src/
    ├── index.ts                               # EXCEPTION: package entrypoint
    ├── types/
    │   └── [domain].ts                        # Domain-specific types
    ├── constants/
    │   └── [domain].ts                        # Domain constants
    ├── schemas/
    │   └── index.ts                           # EXCEPTION: ./schemas export entrypoint
    └── utils/
        └── [utilityName]/
            ├── [utilityName].ts               # Utility (same name as folder)
            └── [utilityName].test.ts           # Tests
```

### Component Folder Structure Example

```
components/
└── liveGameUi/
    └── coinTossModal/
        ├── coinTossModal.tsx      # Main CoinTossModal component
        ├── types.ts               # CoinTossModalProps, etc.
        ├── coinTossModal.test.tsx # Tests for CoinTossModal
        └── components/
            ├── animatedCoin/
            │   ├── animatedCoin.tsx
            │   └── animatedCoin.test.tsx
            └── teamDisplay/
                ├── teamDisplay.tsx
                └── teamDisplay.test.tsx
```

The folder is `camelCase`; the file inside repeats the folder name; the exported symbol keeps
its natural casing (`export function CoinTossModal`, `export class SimulationService`).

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
export { Button } from './button/button';
export { Card } from './card/card';
export { Dialog } from './dialog/dialog';

// ❌ BAD - Importing from barrel
import { Button, Card, Dialog } from '@/components/ui';

// ✅ GOOD - Each component in its own folder, imported directly by file path
import { Button } from '@/components/ui/button/button';
import { Card } from '@/components/ui/card/card';
import { Dialog } from '@/components/ui/dialog/dialog';
```

### FORBIDDEN: `index` as a unit's main file

Do not name a unit's main file `index.ts`/`index.tsx` (that is what the Golden Rules
forbid). Name it after the unit and import it by its explicit path:

```typescript
// ✅ GOOD - Folder holds a same-named file; import the file explicitly
// components/ui/button/button.tsx  - exports Button component
// components/ui/button/types.ts    - Button types

import { Button } from '@/components/ui/button/button';
import type { ButtonProps } from '@/components/ui/button/types';
```

The only `index` files allowed are the tool/entrypoint exceptions listed under
[File Organization](#file-organization).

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
import { Button } from '@/components/ui/button/button';
import { useAuth } from '@/hooks/useAuth/useAuth';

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

| File Type  | Max Lines | Action if Exceeded                 |
| ---------- | --------- | ---------------------------------- |
| Component  | 200       | Split into sub-components          |
| Hook       | 100       | Extract helper functions           |
| Service    | 150       | Split by responsibility            |
| Controller | 200       | Create sub-controllers or services |
| Types      | 150       | Split by domain                    |
| Utils      | 100       | One utility per file               |
| Test       | 300       | Split into multiple test files     |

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
  generateSchedule() {
    /* ... */
  }
  simulateGame() {
    /* ... */
  }
  calculateStandings() {
    /* ... */
  }
  saveToDatabase() {
    /* ... */
  }
}

// ✅ GOOD - Single responsibility each
class ScheduleService {
  generate(teams: Team[]): Schedule {
    /* ... */
  }
}

class SimulationService {
  simulate(game: Game): GameResult {
    /* ... */
  }
}

class StandingsService {
  calculate(results: GameResult[]): Standings {
    /* ... */
  }
}

class GameRepository {
  save(game: Game): Promise<void> {
    /* ... */
  }
}
```

### Open/Closed Principle (OCP)

Open for extension, closed for modification. Use composition and strategies.

```typescript
// ❌ BAD - Must modify to add new schedule type
function generateSchedule(type: string) {
  if (type === 'nfl') {
    /* NFL logic */
  } else if (type === 'college') {
    /* College logic */
  }
  // Must add new else-if for each type
}

// ✅ GOOD - Extend without modification
interface ScheduleStrategy {
  generate(teams: Team[]): Schedule;
}

class NFLScheduleStrategy implements ScheduleStrategy {
  generate(teams: Team[]): Schedule {
    /* NFL logic */
  }
}

class CollegeScheduleStrategy implements ScheduleStrategy {
  generate(teams: Team[]): Schedule {
    /* College logic */
  }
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
// componentName/componentName.tsx - Max 200 lines

// 1. Imports
import * as React from 'react';
import { Button } from '@/components/ui/button/button';
import type { ComponentProps } from './types';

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

**All folders and files are `camelCase`.** The exported symbol keeps its natural casing
(a `camelCase` file can export a `PascalCase` component or class). Filenames describe exactly
what the file does — one responsibility per file.

| Type            | Convention                            | Example                                              |
| --------------- | ------------------------------------- | ---------------------------------------------------- |
| Folder          | camelCase                             | `gameState/`, `liveGameUi/`                          |
| Component       | camelCase, same name as folder        | `gameCard/gameCard.tsx` (exports `GameCard`)         |
| Hook            | camelCase with `use` prefix           | `useGameState.ts`                                    |
| Utility         | camelCase                             | `formatScore.ts`                                     |
| Type file       | `types.ts` in the unit folder         | `gameCard/types.ts`                                  |
| Constant file   | camelCase with `.constants`           | `scoring.constants.ts`                               |
| Test file       | Same as source with `.test`           | `gameCard.test.tsx`                                  |
| Service         | camelCase with `Service` suffix       | `simulationService.ts` (exports `SimulationService`) |
| Repository      | camelCase, `drizzle`/interface prefix | `drizzleGameRepository.ts`, `gameRepository.ts`      |
| Domain use case | camelCase verb phrase                 | `recordGameResult.ts`, `computeTeamRecordDeltas.ts`  |

**Never** `index.ts`/`index.tsx` except the tool/entrypoint exceptions in
[File Organization](#file-organization). **Never** `PascalCase` or `kebab-case` filenames.

### Code Naming

```typescript
// Constants - SCREAMING_SNAKE_CASE
const MAX_PLAYERS_PER_TEAM = 53;
const API_BASE_URL = 'http://localhost:3001';

// Types/Interfaces - PascalCase
interface GameState {}
type GamePhase = 'playing' | 'paused';

// Functions - camelCase, verb-first for actions
function calculateScore() {}
function handleClick() {}
function formatTime() {}

// Boolean variables - is/has/should prefix
const isLoading = true;
const hasError = false;
const shouldRefresh = true;

// Event handlers - handle prefix
const handleSubmit = () => {};
const handleChange = () => {};

// React components - PascalCase
function GameCard() {}
function PlayerStatsPanel() {}
```

---

## Quick Reference Checklist

Before committing code, verify:

- [ ] All folders are `camelCase`
- [ ] All files are `camelCase` and named for exactly what they do (SRP)
- [ ] No `index.ts`/`index.tsx` files (except TanStack routes + package entrypoints)
- [ ] No barrel imports / re-exports
- [ ] All files under line limits
- [ ] Direct imports only, by explicit file path (no `from '@/components'`)
- [ ] One responsibility per file
- [ ] Types in `types.ts` within the unit folder
- [ ] Services use repository pattern
- [ ] Components under 200 lines
- [ ] Tests exist for new code (`*.test.ts(x)` named after the file under test)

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

_Last updated: 2026-07-12_
_Version: 2.0.0 — camelCase folders + files, no `index` barrels (tool/entrypoint exceptions only)_
