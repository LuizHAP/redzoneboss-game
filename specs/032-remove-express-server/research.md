# Research: Remove the Express server

## D1. Where the database tooling lands

**Decision**: a new workspace `packages/tools` (`@endzone/tools`) takes `src/db/**` (reference data,
real rosters, demo league, current season, local account, migration checks, seeds), the
migration/RLS tests that sit in `src/db/*.test.ts`, `src/config/{loadEnvironment,assertLocalServices}`,
`drizzle.config.ts` and `src/measurements/timeLiveGame`. Its root scripts keep their names
(`yarn db:*`).

**Rationale**: these tools need `@endzone/league` and `@endzone/engine` (demo names, generated
ratings, live-game timing) and the `database` package must not depend on `league`
(`.dependency-cruiser.cjs`). A workspace named for what it holds (operational scripts) is the
smallest move that keeps layering intact.

**Alternatives**: put them in `packages/database` (breaks layering); in `packages/league` (a domain
package would carry scripts, `drizzle-kit`, `hyparquet`); in the site (scripts do not belong to a
Next app and the site must not own migration tooling).

## D2. The simulation suites

**Decision**: the live-game, week, scoring, stats, finalization and season-integrity suites move to
`packages/league/src/...` next to the code they exercise, with the test-database helpers
(`testDatabase`, `liveGameTestHelpers`, `weekGameTestHelpers`) in `packages/league/src/testing`.
Suites that go through an Express handler (`scheduleController`, `standingsController`) are
rewritten against the league function the handler called, or deleted when the handler held logic no
screen uses.

**Rationale**: 40 of the 50-odd integration suites already build `BackgroundGameSimulationFacade`
from `@endzone/league` directly and only borrow the backend's database singleton.

## D3. What is deleted without replacement

Server, routes, controllers, middleware, the server bundle, `lib/supabase.ts`, `userSyncService`,
the roster transaction and trade services (RED-17 rebuilds them with screens), `simulation/`
(instant-game wrapper; the site plays through league), the `depthChart`, `playerMatchup`,
`playerOverallRating`, `usernameRules` wrappers when nothing imports them, the `.swarm`, `ruvector.db`
and SQLite `data/` leftovers, and the backend-only docs.

`playerGenerator` stays only if the seeds (`db/seeds/data/players.ts`) still need it; then it moves
with them.

## D4. Searching for leftovers

`rg -n "@endzone/backend|dev:backend|start:backend|build:backend|test:backend|3001|NEXT_PUBLIC_API_URL"`
outside `specs`, `docs/archive` and git history must be empty at the end; `yarn.lock` is regenerated
by `yarn install`.
