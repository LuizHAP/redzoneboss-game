# Architecture

**Analysis Date:** 2026-02-02

## Pattern Overview

**Overall:** Monorepo with separated concerns architecture

**Key Characteristics:**

- Three-package npm workspace structure
- Backend/strict separation between frontend and backend
- Decoupled simulation engine testable independently
- React Context for state management with database persistence
- File-based routing with TanStack Router
- Drizzle ORM for SQLite database layer

## Layers

**Frontend Layer (`packages/frontend`):**

- Purpose: React UI with Electron desktop app support
- Location: `packages/frontend/src/`
- Contains: Components, routes, contexts, utilities
- Depends on: `@endzone/shared` types and schemas
- Used by: End users via Electron app

**Backend Layer (`packages/backend`):**

- Purpose: REST API and simulation engine
- Location: `packages/backend/src/`
- Contains: Express routes, controllers, simulation engine, database models
- Depends on: `@endzone/shared` schemas, Drizzle ORM, Express
- Used by: Frontend via HTTP API calls

**Shared Layer (`packages/shared`):**

- Purpose: Shared types, constants, and utilities
- Location: `packages/shared/src/`
- Contains: TypeScript interfaces, Zod schemas, constants, utility functions
- Depends on: Zod for validation
- Used by: Both frontend and backend

**Simulation Engine (`packages/backend/src/simulation/`):**

- Purpose: Core game logic and play-by-play simulation
- Location: `packages/backend/src/simulation/`
- Contains: GameState, PlayGenerator, MatchEngine, StatsTracker
- Depends on: RandomGenerator, player attributes, play types
- Used by: SimulationService for game outcomes

## Data Flow

**Game Simulation Flow:**

1. **Frontend** → `/api/simulation/*` → **Backend API**
2. **Backend API** → `SimulationService.simulateGame()`
3. **SimulationService** → `createMatchEngineInstance()`
4. **MatchEngine** → `createGameState()` + `createPlayGenerator()`
5. **MatchEngine** → `createStatsTracker()` for tracking
6. **PlayGenerator** → `RandomGenerator` + player attributes
7. **MatchEngine** → Processes play results → Updates GameState
8. **MatchEngine** → Updates StatsTracker
9. **MatchEngine** → Returns final game result
10. **Backend API** → Returns JSON game data
11. **Frontend** → React Contexts update UI state

**Authentication Flow:**

1. **User** → Login/signup form → **Frontend**
2. **Frontend** → Supabase client → **Supabase API**
3. **Supabase** → Authentication → JWT token
4. **Frontend** → Stores token in AuthContext
5. **Frontend** → Includes token in API headers
6. **Backend** → Validates JWT via Supabase middleware
7. **Backend** → Processes authenticated requests

## Key Abstractions

**GameState:**

- Purpose: Immutable game state representation
- Examples: `packages/backend/src/simulation/GameState.ts`
- Pattern: Factory function with class wrapper for backward compatibility

**PlayGenerator:**

- Purpose: Generates play outcomes based on player attributes
- Examples: `packages/backend/src/simulation/playGenerator/index.ts`
- Pattern: Factory function with position-specific logic

**MatchEngine:**

- Purpose: Orchestrates play-by-play game flow
- Examples: `packages/backend/src/simulation/matchEngine/index.ts`
- Pattern: State machine with phases (pregame, playing, halftime, final)

**Context Providers:**

- Purpose: React state management with persistence
- Examples: `packages/frontend/src/lib/franchise.tsx`, `lib/auth.tsx`
- Pattern: React Context with localStorage/database sync

## Entry Points

**Frontend Entry Point:**

- Location: `packages/frontend/src/main.tsx`
- Triggers: Electron app startup
- Responsibilities: React app initialization, context providers, router setup

**Backend Entry Point:**

- Location: `packages/backend/src/index.ts`
- Triggers: Express server startup
- Responsibilities: Middleware setup, route mounting, database initialization, port detection

**Simulation Entry Point:**

- Location: `packages/backend/src/simulation/index.ts`
- Triggers: Game simulation requests
- Responsibilities: Exports factory functions and standalone simulation APIs

**Shared Package Entry Point:**

- Location: `packages/shared/src/index.ts`
- Triggers: Import from other packages
- Responsibilities: Re-exports types, schemas, constants, utilities

## Error Handling

**Strategy:** Global error handlers with HTTP status codes

**Patterns:**

- Express global error handler middleware
- React error boundaries for UI errors
- Try-catch blocks in simulation engine
- Validation with Zod schemas

## Cross-Cutting Concerns

**Logging:** Morgan request logger + console logging in development
**Validation:** Zod schemas for API inputs and shared types
**Authentication:** Supabase JWT middleware for protected routes
**Database:** Drizzle ORM with SQLite migrations and seeding

---

_Architecture analysis: 2026-02-02_
