# AGENTS.md

This file provides guidance to agentic coding assistants (Claude Code, Cursor, Copilot) working on this repository.

## Project Overview

Endzone Simulator is an NFL football manager simulation game built as a monorepo with:

- **Game and site**: React + Next.js App Router + Tailwind CSS (the game under `/play` in the site's app)
- **Backend**: Express.js + Drizzle ORM + Supabase Postgres (local Supabase in development)
- **Shared**: TypeScript types and Zod schemas
- **Testing**: Vitest (unit), React Testing Library (components), Playwright (E2E)

## Essential Commands

### Development

```bash
yarn dev              # Start the site and the game (:3000, game at /play) and the backend (:3001)
yarn dev:website      # Site and game only
yarn dev:backend      # Backend only
```

### Testing

```bash
yarn test             # Run all workspace tests
yarn test:website     # Site and game tests only
yarn test:backend     # Backend tests only
yarn workspace @endzone/backend run test path/to/specific.test.ts
yarn test:watch       # Watch mode
yarn test:coverage    # Coverage report
yarn test:e2e         # Playwright E2E tests
```

### Database (Drizzle + Supabase Postgres)

```bash
yarn db:start              # Start the local Supabase (Docker), on ports 544xx
yarn db:stop               # Stop it
yarn db:reset              # Rebuild the local database from supabase/migrations, then the local account
yarn db:generate           # Write a new migration in supabase/migrations from schema changes
yarn db:reference-data     # Export teams and stadiums into a new migration
yarn db:real-rosters <dir> # Write the real NFL rosters into a new migration, from downloaded nflverse files
yarn db:studio             # Open Supabase Studio (http://localhost:54423)
```

Development uses only the local Supabase; tests use PGlite and need no Docker. See the
"Local Supabase" section of `CLAUDE.md`.

### Code Quality

```bash
yarn typecheck        # Type check all workspaces
yarn lint             # Lint all workspaces
yarn build            # Build all workspaces
```

## Code Style Guidelines

### File Structure Rules

- **camelCase folders + files**, named for exactly what they do (SRP): `componentName/componentName.tsx`
- **NO `index.ts`/`index.tsx`** — main file named after the unit. Exceptions: Next's App Router
  names under `packages/website/app/**`, and package entrypoints (`shared/src/index.ts`,
  `shared/src/schemas/index.ts`). Backend entry is `server.ts`.
- **NO BARREL RE-EXPORTS** - Never create a file that re-exports multiple modules
- **Max file sizes**: Components 200 lines, Services 150 lines, Hooks 100 lines
- **Types separate**: `componentName/types.ts` for multiple type definitions
- **Sub-components**: In `componentName/components/subName/subName.tsx`

### Import Conventions

```typescript
// Game - Use the @game alias, import by explicit file path
import { Button } from '@game/components/ui/button/button';
import { useAuth } from '@game/lib/auth';

// Shared package
import { Team, Player } from '@endzone/shared';
import { APP_NAME } from '@endzone/shared/constants/app';

// Backend - Direct imports
import { teams } from '../db/schema';
import { getDatabase } from '../db/connection';
```

### Import Order

1. React/framework imports
2. External libraries (zod, drizzle, etc.)
3. Internal absolute imports (@/, @game/)
4. Internal relative imports
5. Type-only imports (last)

### Component Patterns

```typescript
// componentName/componentName.tsx (max 200 lines)
export function ComponentName({ prop1, prop2 }: ComponentProps) {
  // Hooks first
  const [state, setState] = useState('');

  // Derived state
  const derived = useMemo(() => compute(state), [state]);

  // Callbacks
  const handleClick = useCallback(() => {
    // logic
  }, [deps]);

  // Effects
  useEffect(() => {
    // effect
  }, [deps]);

  // Render
  return <div>{/* JSX */}</div>;
}
```

### Naming Conventions

- **Files/folders**: always camelCase (`gameCard/gameCard.tsx`, `formatScore.ts`); the exported symbol keeps its natural casing (`export function GameCard`)
- **Constants**: `SCREAMING_SNAKE_CASE`
- **Types/Interfaces**: PascalCase
- **Functions**: camelCase, verb-first for actions
- **Booleans**: `is/has/should` prefix
- **Event handlers**: `handle` prefix

### State Management

- Split contexts by concern (GameState, GameActions, GameUI)
- One hook per file, single responsibility
- Use derived state hooks for computed values

### Backend Patterns

- Controllers: Class-based with static methods
- Routes: Express routes using controller methods
- Services: Business logic layer
- Repository pattern for data access
- All database operations use Drizzle ORM

### SOLID Principles

- **SRP**: One reason to change per file
- **OCP**: Open for extension, closed for modification
- **LSP**: Subtypes substitutable for base types
- **ISP**: Segregated interfaces
- **DIP**: Depend on abstractions, not concretions

### Testing Standards

- Co-locate tests with source files, named after the file under test (`componentName.test.tsx`)
- Use React Testing Library for components
- Use MSW for API mocking
- Test structure: describe() > describe() > it()
- Aim for 80%+ coverage on critical paths

### Error Handling

- Throw custom error classes for domain errors
- Use Result/ Either pattern where appropriate
- Frontend: Use error boundaries for React components
- Backend: Use error middleware for consistent responses

### Styling

- Use Tailwind CSS utility classes only
- Leverage shadcn/ui components from `@/components/ui`
- Use `cn()` utility for conditional styling
- Avoid inline styles

## Path Aliases

- Site: `@/` → `packages/website/`
- Game: `@game/` → `packages/website/game/`
- Backend: `@/` → `packages/backend/src/`
- Shared: `@endzone/shared` → `packages/shared/src/`
- Engine: `@endzone/engine/<path>` → `packages/engine/src/<path>`
- Database: `@endzone/database/<path>` → `packages/database/src/<path>`
- League: `@endzone/league/<path>` → `packages/league/src/<path>`

## Monorepo Structure

```
packages/
├── website/      # Next.js: the site (app/(site)), the game's pages (app/play) and code (game/)
├── backend/      # Express.js API (local only)
├── engine/       # The simulation engine, no database access
├── database/     # Drizzle schema, connection, PGlite test database
├── league/       # League logic over the database, shared by the site and the backend
└── shared/       # Types, schemas, constants
```

## Git Commits (Agents / AI Assistants)

**Never use `git commit --no-verify` or `-n` when committing on behalf of the user.**

- Always run the full pre-commit hook (typecheck, lint, related tests).
- If typecheck, lint, or tests fail: fix the issues and retry the commit; do not suggest or use `--no-verify`.
- The user may manually use `--no-verify` when they choose; automated tools (Cursor, Claude Code, Composer, etc.) must not.

## Before Committing

- No barrel imports or deep imports
- All files under line limits
- Direct imports only (no `from '@/components'`)
- Tests exist for new code
- TypeScript strict mode compliance
- `yarn typecheck`, `yarn lint`, and `yarn test` (or related tests) must pass
- **Agents:** never bypass hooks with `--no-verify`

## Simulation Engine

Located in `packages/engine/src/`:

- GameState - Immutable game state
- PlayGenerator - Play outcomes based on attributes
- MatchEngine - Game flow orchestration
- StatsTracker - Statistics accumulation
- SimulationService - High-level API

## Common Patterns

- Player attributes: Position-specific 1-100 ratings
- Play calls: Typed OffensivePlayCall and DefensivePlayCall
- Game phases: pregame, playing, halftime, final
- Simulation speeds: instant, fast, normal, detailed

## Documentation References

- `docs/README.md` - Documentation index and overview
- `docs/FILE_STRUCTURE.md` - File organization
- `docs/TESTING.md` - Testing strategies
- `docs/clean-code.md` - Clean code principles
- `CLAUDE.md` (Local Supabase) - Local database and migrations
- `docs/GAME_GENERATION_PROCESSES.md` - Game generation and simulation processes
- `docs/BUG_FIX_SCORING_INFLATION.md` - Bug fix for scoring inflation in background games
- `docs/PLAYER_STATS_SYSTEM.md` - Player statistics system documentation
- `docs/OVR_SYSTEM_IMPLEMENTATION.md` - Overall Rating system implementation
- `docs/STYLE_GUIDE.md` - Code style and development guidelines
