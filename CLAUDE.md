# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## CRITICAL: Development Environment

**NEVER attempt to start the site's dev server.** It is always running during development:

- Game: http://localhost:3000/play
- Website: http://localhost:3000

When another app already holds 3000, `yarn dev` starts the site on the next free port and prints
its address. Find the ports in use with `lsof -iTCP -sTCP:LISTEN` and the process's folder
(`lsof -a -p <pid> -d cwd`).

Do not run `yarn dev` or `yarn dev:website`. Only test the UI directly.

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

**Never manually restart the dev server** - the user manages this themselves. The hot reload from `tsc --watch` in the shared package will make changes available automatically.

## IMPORTANT: Code Style Requirements

**Before writing ANY code, read `docs/STYLE_GUIDE.md`.**

Key rules that MUST be followed:

1. **camelCase FOLDERS** - Every folder is `camelCase`: `componentName/`, `gameState/`.
2. **camelCase FILES, DESCRIPTIVE** - Every file is `camelCase` and named for exactly what it
   does (SRP): `recordGameResult.ts`, `simulationService.ts`. No `PascalCase`/`kebab-case`
   filenames. The exported symbol keeps its natural casing (`export function GameCard`).
3. **NO `index.ts`/`index.tsx`** - A unit's main file is named after the unit
   (`componentName/componentName.tsx`), never `index`. Only two exceptions: Next's App Router
   names under `packages/website/app/**` (`page.tsx`, `layout.tsx`, URL-segment folders), and
   published package entrypoints (`shared/src/index.ts`, `shared/src/schemas/index.ts`).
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
  Title the PR `RED-n: <the Linear issue's title, verbatim>` and fill its body from
  `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations). After the merge
  into main, `/finish-issue RED-n` deletes the issue from Linear and removes its worktree and local
  branch.
- An issue that adds or redesigns a screen gets its artboards drawn first on the Design canvas
  "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), and the build follows
  them. `/start-issue` checks this.
- GitHub Actions does not run for this repository (the account's billing, by the owner's choice).
  After opening or updating a PR, run `yarn ci:local` on its pushed head: it runs every CI job on a
  clean copy of the commit and posts the `local-ci` status the owner reads before merging. The owner
  then runs `yarn ship <PR>`, which merges on a green `local-ci` (running `yarn ci:local` itself when
  the status is missing), waits for the Supabase check and publishes. `yarn deploy:website` stays for
  a publish without a merge.
  Every publish also records a release (a `v<major>.<minor>.<patch>` tag and a GitHub Release);
  `yarn release --commit <sha> --url <address>` finishes one that failed after the upload
  (`deployWebsite.sh` exits 3). A spec whose work no player sees (tooling) carries a
  `**Player notes**: none` header line, which keeps it out of the game's "What's new". A feature
  worth a headline on the site's home carries `**Home highlight**: <headline> — <sentence>` in
  Portuguese in its spec header (limits 40 and 140 characters); the Release and the home pick it up
  with no change to the home's code.
- Project rules: `.specify/memory/constitution.md`.
- The old GSD planning is archived in `docs/archive/gsd/`. Don't add to it.
- Worktrees live inside the repo at `.worktrees/<issue>`, never next to it:
  `git worktree add .worktrees/red-12 <branch>`. Git and the root ESLint config ignore that folder.
  A new worktree needs its own `yarn install` and a copy of `.env` and `.env.development.local`.

## Project Overview

Redzone Boss is an NFL football manager simulation game played in the browser. Players can manage a franchise, call plays in real-time games, and compete through seasons.

## Tech Stack

- **Game and site**: React 19 + Next.js App Router (the game under `/play` in the site's app) +
  Tailwind CSS + Radix UI
- **Server**: Drizzle ORM + Supabase Postgres, reached from the site's Next app through Server
  Components and Server Actions (decision in `specs/018-backend-in-production`; the Express server
  was removed in `specs/032-remove-express-server`)
- **Shared**: Zod schemas and TypeScript types shared by the packages
- **Auth**: Supabase

## Common Commands

```bash
# Development
yarn dev              # Run shared and the website concurrently
yarn dev:website      # Site and game only (Next.js on :3000, the game under /play)

# Testing
yarn test             # Run all workspace tests (Vitest)
yarn test:league      # League tests (the simulation suites run here)
yarn test:website     # Site and game tests (Vitest projects site and game)
yarn test:e2e         # Playwright E2E tests

# Run specific test file
yarn workspace @endzone/league run test path/to/test.ts

# Database (Drizzle + Supabase Postgres)
yarn db:start              # Start the local Supabase (Docker), on ports 544xx
yarn db:stop               # Stop it
yarn db:reset              # Rebuild the local database from supabase/migrations, then the local account
yarn db:generate           # Write a new migration in supabase/migrations from schema changes
yarn db:reference-data     # Export teams and stadiums into a new migration
yarn db:real-rosters <dir> # Write the real NFL rosters into a new migration, from downloaded nflverse files (specs/060-real-rosters/quickstart.md)
yarn db:player-photos <dir> # Write the players' photo links into a new migration, from the nflverse roster file (specs/099-player-photos)
yarn db:calibration        # Write the simulation's default calibration into a new migration (rows the owner tuned stay; specs/033-simulation-calibration-in-db)
yarn db:demo-league        # Load the fictional demo league into the local database for the site's HQ print (yarn db:reset brings the real league back)
yarn db:demo-match         # Write the two teams and rosters of the public demo match (specs/143-demo-match) into packages/website/game/server/demo/data
yarn db:studio             # Open Supabase Studio (http://localhost:54423)

# Build
yarn build            # Build all workspaces
yarn ship <PR>        # Merge the PR on a green local-ci, wait for Supabase, then publish the site
yarn deploy:website   # Publish origin/main to redzoneboss.com (CI's Publish site does it when Actions runs)
yarn release --commit <sha> [--url <address>]  # Record a published commit's tag and GitHub Release (deploy:website runs it)
yarn ci:local [sha]   # Run CI's jobs on a clean copy of a commit and post its `local-ci` status
yarn typecheck        # Type check all workspaces (the website's covers the game's tests)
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
  git-ignored and wins in development. The database scripts refuse to run when `SUPABASE_URL` or
  `DATABASE_URL` points anywhere but this machine.
- **Migrations**: `supabase/migrations`, generated by drizzle-kit from
  `packages/database/src/schema`. An applied migration is never edited; every change is a new
  one. Teams, stadiums, the real players and the 2026 season come from migrations, so the local database
  and the real project start from the same data. Supabase's GitHub integration applies them to
  the real project on a push to main; the rules, the CI checks and what to do when a deployment
  fails are in `docs/DATABASE_MIGRATIONS.md`.
- **Tests**: run on an in-memory Postgres (PGlite) built from the same migrations, so `yarn test`
  needs no Docker.
- **One stack at a time**: the main checkout and a worktree share the local database, and the
  background games of one stack are invisible to the other. Restart the site's dev server after
  `yarn db:reset`.
- **Sign-in redirects**: `supabase/config.toml` allows `http://localhost:<any port>/play/**`. After a
  change there, restart the local Supabase (`yarn db:stop && yarn db:start`).
- **The game's release flag**: the `game` row of `feature_flags` starts off, as in the real
  project, so every `/play` address but the account screens sends anyone neither invited nor admin
  to the maintenance page (`/maintenance`, 503 without a session), and the site shows no game
  button. Admins switch it in `/admin/flags`. To work on the
  game locally: `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`
  (or Supabase Studio). Every `yarn db:reset` turns it off again; the site keeps the answer for 15
  seconds.

## Architecture

### Monorepo Structure (Yarn workspaces)

- `packages/tools` (@endzone/tools) - The repository's tools: scripts that set up, export and check
  the database (`yarn db:*`) and the tests of its migrations, the ship command (`yarn ship`) and the
  release step (`yarn release`, `src/release/`)
- `packages/database` (@endzone/database) - The Drizzle schema, the connection and the PGlite test
  database built from the migrations
- `packages/league` (@endzone/league) - The league's logic over the database (repositories, hub,
  standings, seasons, rosters, stats, the live and instant simulation), used by the site
- `packages/shared` (@endzone/shared) - Shared types, schemas, constants
- `packages/website` (@endzone/website) - Landing page at redzoneboss.com and the game under
  `/play` (Next.js, React 19); the App Router names under `app/` are a style guide exception

### Simulation Engine (`@endzone/engine`, private)

The match simulation lives in the private repository `LuizHAP/redzoneboss-engine` and is installed as
`@endzone/engine` (`npm:@luizhap/redzoneboss-engine@<version>` in `league`, `tools` and `website`) from
GitHub Packages. Its rules, its specs and the rule documents (`GAME_RULES.md`) are there, not here:
this repository is public. A change to the engine lands there, a new version is published, and this
repository bumps the dependency. Installing needs `GITHUB_PACKAGES_TOKEN` (`.yarnrc.yml`): on a
developer machine `export GITHUB_PACKAGES_TOKEN=$(gh auth token)` after
`gh auth refresh -s read:packages`.

The package ships TypeScript source, read through these modules:

- **GameState** - Immutable game state (quarter, clock, score, down/distance, possession)
- **PlayGenerator** - Generates play outcomes based on player attributes and play calls
- **MatchEngine** - Orchestrates play-by-play game flow
- **StatsTracker** - Accumulates player and team statistics
- **RandomGenerator** - Seeded RNG for deterministic replay
- **Instant and live simulation** - in `packages/league/src/services/instantGame/` and
  `packages/league/src/services/backgroundGameSimulation/`

The engine uses factory functions (preferred) with class-based APIs for backward compatibility.

### Game State Management (`packages/website/game/lib/`)

- **FranchiseContext** (`franchise.tsx`) - Selected team persistence per user
- **GamePlayContext** (`gamePlay/gamePlayProvider.tsx`) - Real-time game state, play events, tactical decisions
- **AuthContext** (`auth.tsx`) - Supabase authentication

### Database Schema (`packages/database/src/schema/`)

Drizzle schemas: users, teams, players, playerStats, games, seasons, stadiums, gameSettings,
leagueRules. Migrations live in `supabase/migrations`.

### Game pages (Next.js App Router)

Each game screen is a page under `packages/website/app/play/` (`roster/page.tsx`,
`game/[gameId]/page.tsx`) that renders a screen from `packages/website/game/screens/<name>Screen/`.
The game's code lives in `packages/website/game/` (alias `@game/*`); `game/navigation/gamePaths.ts`
holds its addresses. The site's landing page is in `app/(site)/`.

The session lives in cookies (`@supabase/ssr`), shared by the site and the game. `/play` sends a
visitor without a session to `/play/login`, a player without a franchise to `/play/franchise`, and
everyone else to `/play/dashboard` (the Central). Every screen but the entry, login and signup
requires a session. Signing out lands on the site's `/`.

### Admin area (`/admin`)

`packages/website/admin/` (alias `@admin/*`) holds the admin area, with its pages in
`app/admin/`: the game's invites, the welcome email sent through Resend, the partner prospects the
Grok bot finds (pasted in `/admin/partners/import` or posted by the bot to `app/api/admin/prospects`
with the `PROSPECTS_API_TOKEN` bearer, which also lets the bot set a prospect's status at
`app/api/admin/prospects/status`), the feature flags, and Resend's delivery webhook at
`app/api/webhooks/resend`. Only accounts in the `admins` table open it;
everyone else gets the not-found page, whatever the game's flag. Admins also play while the game is
closed, and the game's header links them to `/admin`. `yarn db:reset` makes the local account an
admin.

The public demo match at `/demo` (`specs/143-demo-match`) is behind its own `demo` flag: off by
default, independent of `game`, switched in `/admin/flags` and read by `lib/demoAvailability.ts`.
While it is off, `/demo` is not found for everyone but admins.

A friends league (`specs/020-friends-league`) is one shared world, a `careers` row owned by the league
instead of a user. `verifyPlayer` returns it as the active career of a member who plays it. Its
deadline is closed by `/api/internal/leagues/close-due` with the `LEAGUE_CRON_TOKEN` bearer
(`docs/LEAGUE_DEADLINE_TRIGGER.md`).

## Analytics (PostHog)

Every feature ships its events and dashboard changes (constitution principle VI); the spec's
Measurement section names them.

- **Catalog**: `packages/website/lib/analytics/eventProperties.ts` types each event's properties
  (browser or server), `eventCatalog.ts` describes it, `featureCatalog.ts` names the parts of the
  game counted by `feature_used`. A new event is one entry in each and one call.
- **Sending**: `trackEvent` (`@/lib/analytics/trackEvent`) in the browser for what only the browser
  sees; `captureServerEvent` (`@game/server/analytics/captureServerEvent`) in Server Actions and
  routes for funnel and outcome events, sent after the response with the account id and `is_admin`,
  `invited`, `team_id`. Nothing is sent without `NEXT_PUBLIC_POSTHOG_KEY`. No other code calls
  PostHog (`noRawCapture.test.ts`).
- **Tests**: server tests read what was sent with `serverEventsForTest('<event>')`
  (`@game/server/testing/testAnalytics`); browser tests mock `@/lib/analytics/trackEvent`.
- **Dashboards**: declared in `packages/website/lib/analytics/dashboards/` against catalog events;
  `catalogCoverage.test.ts` fails when an event is on no chart and gives no `offDashboard` reason.
  `/sync-dashboards` writes them to Redzone's PostHog through the connector (it refuses another
  project); `/finish-issue` runs it when the merge changed the analytics.

## Key Patterns

- Player attributes are position-specific (QBAttributes, RBAttributes, etc.) with 1-100 ratings
- Play calls are typed: `OffensivePlayCall` and `DefensivePlayCall`
- Game phases: `pregame`, `playing`, `halftime`, `final`
- Simulation speeds: `instant`, `fast`, `normal`, `detailed`
