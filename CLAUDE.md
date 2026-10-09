# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## CRITICAL: Development Environment

**NEVER attempt to start the frontend or backend servers.** They are always running during development:

- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Website: http://localhost:3000

Do not run `yarn dev`, `yarn dev:frontend`, or `yarn dev:backend`. Only test endpoints and UI directly.

### ⚠️ Hot Reload for Shared Package

**When modifying files in `packages/shared`:**

The `yarn dev` script at the **root level** now automatically watches `@endzone/shared` and rebuilds it when changes are detected. This ensures changes to constants, types, and schemas are immediately available to backend and frontend.

**If you're running services separately**, you need to rebuild the shared package manually:

```bash
# From project root
yarn build:shared

# Or from packages/shared
yarn build
```

**Never manually restart the backend** - the user manages this themselves. The hot reload from `tsc --watch` in the shared package will make changes available automatically.

## IMPORTANT: Code Style Requirements

**Before writing ANY code, read `docs/STYLE_GUIDE.md`.**

Key rules that MUST be followed:

1. **camelCase FOLDERS** - Every folder is `camelCase`: `componentName/`, `gameState/`.
2. **camelCase FILES, DESCRIPTIVE** - Every file is `camelCase` and named for exactly what it
   does (SRP): `recordGameResult.ts`, `simulationService.ts`. No `PascalCase`/`kebab-case`
   filenames. The exported symbol keeps its natural casing (`export function GameCard`).
3. **NO `index.ts`/`index.tsx`** - A unit's main file is named after the unit
   (`componentName/componentName.tsx`), never `index`. Only two exceptions: TanStack Router
   route files under `routes/**` + `routeTree.gen.ts`, and published package entrypoints
   (`shared/src/index.ts`, `shared/src/schemas/index.ts`). Backend entry is `server.ts`.
4. **NO BARREL RE-EXPORTS** - Never create a file that re-exports multiple modules.
5. **FILE SIZE LIMITS** - Components max 200 lines, services max 150 lines.
6. **SOLID PRINCIPLES** - Single responsibility per file/function.
7. **TYPES SEPARATE** - Types in `componentName/types.ts`.
8. **SUB-COMPONENTS** - In `componentName/components/subName/subName.tsx`.

Example structure:

```
componentName/
├── componentName.tsx        # Main component (same name as folder)
├── types.ts                 # Types
├── componentName.test.tsx   # Tests
└── components/
    └── subComponent/
        └── subComponent.tsx
```

## IMPORTANT: Bug Fix Testing Policy

**Every bug fix must ship with a unit or integration test that proves it — no exceptions.**

1. Write a test that reproduces the actual failure (same error/symptom the bug caused), not
   just a generic "happy path" test near the fix.
2. Verify the test is meaningful: temporarily revert the fix and confirm the test fails with
   the original symptom, then reapply the fix and confirm it passes. A test that passes both
   before and after the fix proves nothing — don't skip this verification step.
3. Before committing, run the full test suite for every workspace touched (`yarn test`,
   not just the new test file) — a local fix can silently break unrelated tests elsewhere.
4. `.husky/pre-push` runs the full test suite (`yarn test`) and
   blocks the push if anything fails. Do not bypass it with `--no-verify` unless the user
   explicitly asks — if it's blocking you, fix the failure, don't skip the gate.

## Workflow: Linear + Spec Kit

- Linear holds future work only (backlog and roadmap). Work in progress and the record of
  finished work live in `specs/NNN-slug/`, where NNN is the Linear issue number (`RED-12` →
  `specs/012-slug`).
- Start with `/start-issue RED-n`, then `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`.
  Title the PR `RED-n: <title>`. After the merge into main, `/finish-issue RED-n` deletes the
  issue from Linear and removes its worktree and local branch.
- Project rules: `.specify/memory/constitution.md`.
- The old GSD planning is archived in `docs/archive/gsd/`. Don't add to it.
- Worktrees live inside the repo at `.worktrees/<issue>`, never next to it:
  `git worktree add .worktrees/red-12 <branch>`. Git and the root ESLint config ignore that folder.
  A new worktree needs its own `yarn install` and a copy of `.env` and `.env.development.local`.

## Project Overview

Endzone Simulator is an NFL football manager simulation game played in the browser. Players can manage a franchise, call plays in real-time games, and compete through seasons.

## Tech Stack

- **Frontend**: React 18 + Vite + TanStack Router + Tailwind CSS + Radix UI
- **Backend**: Express.js + Drizzle ORM + Supabase Postgres
- **Shared**: Zod schemas and TypeScript types shared between frontend/backend
- **Auth**: Supabase

## Common Commands

```bash
# Development
yarn dev              # Run shared, backend, frontend and website concurrently
yarn dev:frontend     # Frontend only (Vite on :5173)
yarn dev:backend      # Backend only (Express on :3001)
yarn dev:website      # Website only (Next.js on :3000)

# Testing
yarn test             # Run all workspace tests (Vitest)
yarn test:backend     # Backend tests only
yarn test:frontend    # Frontend tests only
yarn test:e2e         # Playwright E2E tests

# Run specific test file
yarn workspace @endzone/backend run test path/to/test.ts

# Database (Drizzle + Supabase Postgres)
yarn db:start              # Start the local Supabase (Docker), on ports 544xx
yarn db:stop               # Stop it
yarn db:reset              # Rebuild the local database from supabase/migrations, then the local account
yarn db:generate           # Write a new migration in supabase/migrations from schema changes
yarn db:reference-data     # Export teams, stadiums and players into a new migration
yarn db:studio             # Open Supabase Studio (http://localhost:54423)

# Build
yarn build            # Build all workspaces
yarn deploy:website   # Publish origin/main to redzoneboss.com (manual; Vercel is not connected to Git)
yarn typecheck        # Type check all workspaces
yarn lint             # Lint all workspaces
```

## Local Supabase

The game data lives in Supabase Postgres. Development and manual tests run only against a local
Supabase; the real project is never reached from a developer machine.

- **Prerequisites**: Docker and the Supabase CLI.
- **First run**: `yarn db:start`, copy the local values from `supabase status` into
  `.env.development.local` at the repository root (see `.env.example`), then `yarn db:reset`.
  With `LOCAL_ACCOUNT_EMAIL` and `LOCAL_ACCOUNT_PASSWORD` there, every reset creates that account.
- **Settings**: the shared `.env` may point to the real project. `.env.development.local` is
  git-ignored and wins in development. The backend refuses to start when `SUPABASE_URL` or
  `DATABASE_URL` points anywhere but this machine.
- **Migrations**: `supabase/migrations`, generated by drizzle-kit from
  `packages/backend/src/db/schema`. An applied migration is never edited; every change is a new
  one. Teams, stadiums, players and the 2026 season come from migrations, so the local database
  and the real project start from the same data. Supabase's GitHub integration applies them to
  the real project on a push to main; the rules, the CI checks and what to do when a deployment
  fails are in `docs/DATABASE_MIGRATIONS.md`.
- **Tests**: run on an in-memory Postgres (PGlite) built from the same migrations, so `yarn test`
  needs no Docker.
- **One stack at a time**: the main checkout and a worktree share the local database, and the
  background games of one stack are invisible to the other. Restart the backend after
  `yarn db:reset`.

## Architecture

### Monorepo Structure (Yarn workspaces)

- `packages/frontend` (@endzone/frontend) - React UI
- `packages/backend` (@endzone/backend) - REST API and simulation engine
- `packages/shared` (@endzone/shared) - Shared types, schemas, constants
- `packages/website` (@endzone/website) - Landing page at redzoneboss.com (Next.js, React 19); its
  dependencies stay in its own `node_modules` (`hoistingLimits`), and the App Router names under
  `app/` are a style guide exception

### Simulation Engine (`packages/backend/src/simulation/`)

The core game logic is a decoupled, testable simulation engine:

- **GameState** - Immutable game state (quarter, clock, score, down/distance, possession)
- **PlayGenerator** - Generates play outcomes based on player attributes and play calls
- **MatchEngine** - Orchestrates play-by-play game flow
- **StatsTracker** - Accumulates player and team statistics
- **RandomGenerator** - Seeded RNG for deterministic replay
- **SimulationService** - High-level API: `simulateGame()`, `simulateWeek()`

The engine uses factory functions (preferred) with class-based APIs for backward compatibility.

### Frontend State Management

- **FranchiseContext** (`lib/franchise.tsx`) - Selected team persistence per user
- **GamePlayContext** (`lib/gamePlay.tsx`) - Real-time game state, play events, tactical decisions
- **AuthContext** (`lib/auth.tsx`) - Supabase authentication
- **OnboardingContext** (`lib/onboarding.tsx`) - Tutorial and new user flow

### Database Schema (`packages/backend/src/db/schema/`)

Drizzle schemas: users, teams, players, playerStats, games, seasons, stadiums, gameSettings,
leagueRules. Migrations live in `supabase/migrations`.

### TanStack Router

File-based routing in `packages/frontend/src/routes/`. Route tree auto-generated to `routeTree.gen.ts`.

## Key Patterns

- Player attributes are position-specific (QBAttributes, RBAttributes, etc.) with 1-100 ratings
- Play calls are typed: `OffensivePlayCall` and `DefensivePlayCall`
- Game phases: `pregame`, `playing`, `halftime`, `final`
- Simulation speeds: `instant`, `fast`, `normal`, `detailed`
