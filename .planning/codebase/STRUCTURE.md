# Codebase Structure

**Analysis Date:** 2026-02-02

## Directory Layout

```
endzone-simulator/
├── packages/                    # npm workspaces
│   ├── frontend/               # React UI + Electron
│   │   ├── src/
│   │   │   ├── routes/         # TanStack file-based routes
│   │   │   ├── lib/            # Context providers and utilities
│   │   │   ├── components/    # React components
│   │   │   └── styles/         # Global CSS and Tailwind
│   │   ├── electron/           # Electron main process
│   │   └── public/             # Static assets
│   ├── backend/                # Express API + simulation
│   │   ├── src/
│   │   │   ├── routes/         # API endpoints
│   │   │   ├── simulation/     # Game simulation engine
│   │   │   ├── db/             # Database setup and models
│   │   │   ├── controllers/   # Business logic
│   │   │   └── middleware/    # Express middleware
│   │   └── data/               # Database seeds
│   └── shared/                 # Shared types and schemas
│       ├── src/
│       │   ├── types/         # TypeScript interfaces
│       │   ├── schemas/       # Zod validation schemas
│       │   ├── constants/     # App constants
│       │   └── utils/         # Shared utilities
│   ├── tests/                  # E2E test files
│   └── docs/                  # Project documentation
├── scripts/                    # Build and deployment scripts
├── .planning/codebase/         # Generated architecture docs
└── data/                      # Runtime data files
```

## Directory Purposes

**packages/frontend/ (@endzone/frontend):**

- Purpose: React frontend and Electron desktop application
- Contains: UI components, routes, contexts, electron main process
- Key files:
  - `src/main.tsx` - React app entry point
  - `src/routes/` - File-based routing
  - `src/lib/` - Context providers (auth, franchise, onboarding)
  - `electron/` - Electron desktop shell

**packages/backend/ (@endzone/backend):**

- Purpose: REST API and game simulation engine
- Contains: Express routes, simulation engine, database models, controllers
- Key files:
  - `src/index.ts` - Express server entry point
  - `src/routes/` - API endpoint routes
  - `src/simulation/` - Core game logic
  - `src/db/` - Database schema and migrations
  - `src/controllers/` - Business logic controllers

**packages/shared/ (@endzone/shared):**

- Purpose: Shared types and utilities between frontend/backend
- Contains: TypeScript interfaces, Zod schemas, constants, utilities
- Key files:
  - `src/index.ts` - Main export file
  - `src/types/` - TypeScript interfaces
  - `src/schemas/` - Zod validation schemas
  - `src/constants/` - App constants

**packages/frontend/src/routes/:**

- Purpose: File-based routing with TanStack Router
- Naming: `[routeName].tsx` or `[routeName].$param.tsx`
- Examples: `dashboard.tsx`, `game.$gameId.tsx`

**packages/backend/src/simulation/:**

- Purpose: Game simulation engine
- Structure:
  - `GameState.ts` - Game state management
  - `playGenerator/` - Play outcome generation
  - `matchEngine/` - Game flow orchestration
  - `statsTracker/` - Statistics tracking
  - `RandomGenerator.ts` - Seeded randomization

## Key File Locations

**Entry Points:**

- `packages/backend/src/index.ts`: Backend server entry
- `packages/frontend/src/main.tsx`: Frontend app entry
- `packages/shared/src/index.ts`: Shared exports

**Configuration:**

- `vite.config.ts`: Frontend build and dev server config
- `tsconfig.json`: TypeScript configuration
- `package.json`: Dependencies and scripts

**Core Logic:**

- `packages/backend/src/simulation/index.ts`: Simulation engine exports
- `packages/backend/src/routes/index.ts`: API routes mounting
- `packages/frontend/src/lib/franchise.tsx`: Franchise state management

**Testing:**

- `packages/backend/src/tests/`: Backend test utilities
- `packages/frontend/src/routes/__tests__/`: Frontend component tests
- `tests/`: E2E test files with Playwright

## Naming Conventions

**Files:**

- Components: `ComponentName/index.tsx`
- Tests: `*.test.ts` or `*.spec.ts`
- Routes: `routeName.tsx` or `routeName.$param.tsx`
- Types: `types.ts`

**Functions:**

- Factory functions: `createXyz()` or `xyzFactory()`
- Class constructors: `Xyz()` (legacy)
- Utilities: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`

**Classes/Interfaces:**

- Types: `TypeName` (PascalCase)
- Interfaces: `InterfaceName` (PascalCase)
- Classes: `ClassName` (PascalCase)

## Where to Add New Code

**New API Endpoint:**

- Implementation: `packages/backend/src/routes/[feature].ts`
- Controller: `packages/backend/src/controllers/[feature]Controller.ts`
- Types: `packages/shared/src/types/[feature].ts`
- Schema: `packages/shared/src/schemas/[feature].ts`

**New UI Component:**

- Implementation: `packages/frontend/src/components/ComponentName/index.tsx`
- Types: `packages/frontend/src/components/ComponentName/types.ts`
- Sub-components: `packages/frontend/src/components/ComponentName/components/`
- Test: `packages/frontend/src/components/ComponentName/index.test.tsx`

**New Simulation Feature:**

- Implementation: `packages/backend/src/simulation/[feature]/index.ts`
- Tests: `packages/backend/src/simulation/__tests__/[feature].test.ts`
- Types: `packages/backend/src/simulation/[feature]/types.ts`

**New Database Schema:**

- Model: `packages/backend/src/db/schema/[table].ts`
- Migration: Generated via `npm run db:generate`
- Seed data: `packages/backend/src/db/seeds/data/[table].json`

**Shared Types:**

- Interfaces: `packages/shared/src/types/[feature].ts`
- Schemas: `packages/shared/src/schemas/[feature].ts`
- Constants: `packages/shared/src/constants/[feature].ts`

## Special Directories

**packages/shared/ (Shared Package):**

- Purpose: Types and schemas shared between frontend/backend
- Generated: Yes (compiled to `dist/`)
- Committed: Yes (source code and dist)

**packages/frontend/electron/:**

- Purpose: Electron desktop application shell
- Generated: No (source code only)
- Committed: Yes

**packages/backend/src/db/:**

- Purpose: Database schema and migrations
- Generated: Migrations generated manually
- Committed: Yes (migrations and seeds)

**tests/:**

- Purpose: E2E tests with Playwright
- Generated: Test reports
- Committed: No (in .gitignore)

---

_Structure analysis: 2026-02-02_
