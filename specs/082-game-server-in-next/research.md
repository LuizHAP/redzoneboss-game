# Research: The Game's Server in the Site, the Player from the Session

Facts read at main `d5cd7220` on 2026-10-17, from three surveys (the engine, the screens and the
session, Next and Vercel). Each decision says what was chosen, why, and what was set aside. RED-18's
research (`specs/018-backend-in-production/research.md`) is the base; where a fact read here changes
it, the decision says so.

## D1. Three pull requests, the game playable after each (FR-017)

- **Decision**:
  1. **Foundation and the player's own data**: the engine package (D2), the database package and
     its connection for the pooler (D3, D4), the verified player (D5), the action and query
     conventions (D6–D8), and the screens of the player's own data moved: the shell (team,
     onboarding), choosing a franchise, the profile.
  2. **The league screens**: the Central, roster (with the player details modal), schedule and
     playoffs, standings and stats, simulating a game, advancing the week, and the development
     tools, development only (D10).
  3. **The live game**: the game page, reopening, kickoff, snaps, Sim to End, the pipeline split
     between the engine and the server (D11), the reload after a deploy (D12), two copies of the
     server, the measurement; then nothing calls the Express (`NEXT_PUBLIC_API_URL` leaves).
- **Rationale**: the owner's choice (2026-10-17). Each pull request leaves the game playable: a
  screen not yet moved keeps calling the Express, which keeps running on the developer's machine.
- **Alternatives considered**: one pull request (one review of everything); several issues (more
  bookkeeping, the same order).

## D2. The engine package (`packages/engine`, `@endzone/engine`)

- **Decision**: the pure core of `packages/backend/src/simulation` (about 8,200 of its 9,000 lines)
  moves to `packages/engine/src`, with `ovrModifiers` (158 lines, pure) and
  `defensiveStatsFromPlay` (26, pure), and the 53 pure tests (the 4 that need a database stay in
  the backend with `simulationService`). It is set up like `@endzone/shared`: TypeScript source as
  the entry (`main`/`exports` to `src`), `transpilePackages` in `next.config.ts`, added to the
  backend bundle's inline filter (`src/bundle/bundleServer.ts`), to CI's test matrix, to
  `lint:arch`'s paths and to `eslint-legacy-debt.json`'s moved paths.
- **What stays in the backend**: `simulationService.ts` (instant games, rosters, season stats: all
  database), `roster/rosterPreparer.ts` (no callers) and the `simulation.ts` barrel (no importers),
  until RED-32 removes the Express; they import the engine.
- **What leaves the engine**: `matchEngine.ts`'s season-stats writes through
  `playerStatsTracker` (database), which run only when `options.seasonId` is set and no caller sets
  it; removing them is what lets the engine have no database access (FR-012). The one type import
  of the Drizzle schema (`roster/playerConverter.ts:5`) becomes a plain row type.
- **Imports**: engine files import each other relatively (the website's `@/` means its own root, so
  an `@/` left in the engine would resolve wrong there); the 31 `@/simulation` self-imports of the
  tests become relative.
- **Alternatives considered**: importing the backend's sources from the website (the backend exports
  only its bundled server; it would also drag Express and the database into the engine).

## D3. The database package (`packages/database`, `@endzone/database`)

- **Decision**: the Drizzle schema (`packages/backend/src/db/schema`), its types and a
  `createDatabase(url, options)` factory move to a package both the backend and the site import;
  `drizzle.config.ts` points to it, so `yarn db:generate` keeps writing to `supabase/migrations`.
  The PGlite test database built from the migrations (`initTestDatabase`) moves with it, under a
  `testing` entry, so the site's server tests use the same database the backend's do.
- **Rationale**: the issue's "o schema e os repositórios mudam de lugar junto com as consultas"; the
  site's queries need the schema, and the backend may not import the site (dependency-cruiser rule).
- **Alternatives considered**: a copy of the schema in the site (two schemas to keep in step); the
  schema in the engine (the engine has no database, D2).

## D4. The connection from many short-lived instances (refines RED-18 D8)

- **Decision**: `postgres-js` and Drizzle stay. The site's connection (`game/server/db/database.ts`,
  `server-only`) is created once per instance (kept on `globalThis` in development so hot reloads do
  not open new ones), with `prepare: false` (the transaction pooler does not accept prepared
  statements), `max: 1` by default (Supabase's advice for serverless, raised only with evidence of
  queuing), and a short `idle_timeout` so an idle connection closes on its own. In development it
  refuses a `DATABASE_URL` that is not on this machine, as the backend's guard does
  (constitution V).
- **Changed from RED-18 D8**: `attachDatabasePool` from `@vercel/functions` does not accept a
  `postgres-js` client (it supports `pg`, `mysql2` and others, and throws "Unsupported database pool
  type"; read in `@vercel/functions@3.10.1`, `db-connections/index.js`). It is not used; the short
  idle timeout and the one-connection pool stand in. If the pooler's client limit is reached, the
  move to `pg` with `drizzle-orm/node-postgres` is the next step, measured first.
- **Rationale**: the row lock RED-81 takes holds within a transaction, which transaction pooling
  keeps on one connection.

## D5. The verified player (FR-004, FR-005, FR-007)

- **Decision**: `game/server/session/verifyPlayer.ts`, wrapped in React `cache`, reads the session
  with the existing server client (`lib/supabase/server.ts`, `getClaims`, validated by Supabase as
  `lib/readGameSession.ts` already does) and returns the player: their user row and their team, or
  nothing. Pages call `requirePlayer()` (redirects to `/play/login` without a session, to
  `/play/franchise` without a team where the screen needs one); actions call it through the action
  wrapper (D6) and fail as `not_signed_in`. No query or action takes a user id or a team id of the
  player from the screen.
- **The E2E identity**: today it lives only in the browser (`game/lib/auth.tsx`, localStorage), so
  the server cannot see it. `verifyPlayer` returns the fixed E2E user when
  `NEXT_PUBLIC_E2E_AUTH=1` and `NODE_ENV` is not `production`, and never otherwise (FR-007).
- **`POST /users/sync` and `POST /users`** leave: the `handle_new_user` trigger creates the user row
  (FR-006); the profile screen's create-on-404 goes with them.
- **Redirects move to the server**: today every redirect happens in the browser after the client
  mounts (`gameSessionGuard`, `protectedRoute`, per-screen franchise checks). Pages redirect before
  rendering; the client guards stay for screens not yet moved and leave with them.

## D6. Server Actions: one per file, one result shape

- **Decision**: every action is `game/server/actions/<domain>/<action>.ts` with `'use server'`, built
  with one wrapper (`game/server/actions/playerAction.ts`) that, in order: checks the game is open
  (the flag, D9), verifies the player (D5), parses the input with the shared Zod schema, runs the
  change, and calls `refresh()` when it changed what pages show. It returns
  `{ ok: true, data } | { ok: false, error }`, with `error` one of `not_signed_in`,
  `invalid_input`, `not_allowed`, `game_closed`, `stale_snap` (with the current snap) or `failed`.
- **Rationale**: an error thrown by a Server Action reaches the client without its message in
  production, so expected failures are results the screen can act on (the snap's retry, the
  sign-in redirect). `refresh()` re-renders the per-request pages in the same response; there is
  nothing in a shared cache to revalidate (FR-011).
- **Reads on demand**: the roster's player details modal reads a player's OVR analysis when opened
  (`/ovr/*` today, missed by RED-18's map); it becomes an action too, the one place a read is an
  action, because it depends on which player the coach clicks.

## D7. Data queries: one per file, from the verified player

- **Decision**: `game/server/data/<domain>/<query>.ts`, `import 'server-only'`, one query per file,
  each taking the verified player (or league-wide inputs) and returning what the screen renders.
  Pages (`app/play/**/page.tsx`) call them inside the layout's `Suspense` and pass the results as
  props; filters come from `searchParams` (FR-002).
- **Rendering**: with `cacheComponents`, reading the session (`cookies()`) makes the page render per
  request; the existing `Suspense` in `app/play/layout.tsx` covers every page. The session is read
  before the first query, so a build-time prerender stops there and never queries the database.

## D8. Testing the server functions

- **Decision**: a `server` Vitest project in the site (node environment) for `game/server/**`, on
  the PGlite database of D3, with `server-only` aliased to Next's empty module, `next/cache` mocked
  (`refresh`, `revalidatePath`), and the session seam (`lib/supabase/server`) replaced by a test
  player. `redirect()` is not mocked: tests assert its `NEXT_REDIRECT` digest. Screens are tested
  with their data as props, without the Express mocks (29 game test files use msw on the Express
  and 17 stub `fetch`; each moves with its screen).
- **Rationale**: Vitest does not render async Server Components; the functions are plain async
  functions, as RED-18 D14 planned.

## D9. The flag covers the actions (FR-010)

- **Decision**: `proxy.ts` keeps answering 404 for the game's pages when the flag is off. For a
  Server Action call (`next-action` header) it answers a plain-text 404 with
  `x-nextjs-action-not-found: 1`, which the client turns into the same "unrecognized action" error
  as after a deploy, so the page reloads into the 404. Every action also checks the flag itself
  (D6): the proxy is the screen's answer, the action's own check is the rule.
- **Rationale**: Next's docs and code: Server Actions are POSTs to the page's address and go
  through the proxy, but the check must also live in the function itself.

## D10. The development tools, development only (FR-018)

- **Decision**: generate the schedule, create a season, reset the season and generate the playoffs
  become actions that answer `not_allowed` when `NODE_ENV` is `production`, and the Central, the
  schedule's "Create season" and the playoffs' "Generate" hide them there. "Change team" (leave the
  franchise) is not a development tool: it stays for every player.

## D11. The live game's pipeline: rules to the engine, persistence to the server (PR 3)

- **Decision**: RED-81's facade (1,581 lines) splits along the line its sink already draws: the play
  rules (`playLivePlay`, `playBackgroundPlay`, the kickoff, scoring, overtime and try handlers,
  `seedForChange`, the formatters) and the pure pieces next to it (`chooseBackgroundPlay`,
  `playSummary`, `playPath`, `teamStatsTracker`, `workerTimeouts`, `workerQuarterScores`,
  `workerUtils`, `snapSeed`, `elapsedSeconds`, the situation and its schema, `decideGame`,
  `playExecution/`) move to the engine; `runLiveChange`, the worker's loading, the store, the sink's
  flush, the week's decision and reveal and the scoreboard become the server's
  (`game/server/liveGame/...`), used by `games/kickoff`, `games/playSnap`, `games/finishGame` and
  the game page's read. The `db` argument the rules pass around only for null checks and
  `insertPlay` goes: every write already goes to the sink.
- **Kept as is**: the rules' behavior; RED-81's tests move with the code and keep passing.
- **Update (2026-10-18, PR 3)**: after D14 the pipeline's home is `@endzone/league`, not
  `game/server/liveGame/`: the Express cannot import the site, and both run the live game until
  RED-32. The facade and everything around it moved to `league/src/services/backgroundGameSimulation`
  (next to `revealWeekGames`), the facade taking the `db` its callers pass. The rules stay with the
  pipeline: the worker carries the sink, whose rows are the database's types, and the engine has no
  database dependency; splitting them out changes no behavior and can follow RED-32. RED-81's unit
  tests moved with the code; its 35 database tests drive the Express's test database and
  controllers, so they stay in the backend and reach the moved code through its imports.

## D12. A page from before a deploy (FR-009)

- **Decision**: the game's action calls go through one client helper that catches
  `unstable_isUnrecognizedActionError` (exported by `next/navigation` in `next@16.1.1`; the server
  answers 404 with `x-nextjs-action-not-found`, the client throws `UnrecognizedActionError`) and
  reloads the page once, remembered in `sessionStorage` so a reload that fails again does not loop.
  The live game reopens from the saved state (RED-81) at the same snap.
- **Rationale**: Skew Protection is a paid Vercel feature (RED-18 D13, confirmed).

## D13. Measuring (FR-016)

- **Decision**: RED-81's `measure:live-game` script becomes a browser-free measurement against the
  site: it signs in the local account, opens a game page and drives kickoff and snaps through the
  same actions the page calls, timing each. Recorded next to RED-81's numbers.

## D14. The league logic as a package (`packages/league`, `@endzone/league`, PR 2)

Read at main `fff58a01` on 2026-10-18, when PR 2 started.

- **Facts**: the league screens' routes rest on 68 backend files (5,770 lines without tests): the
  repositories, `domains/hub`, `domains/standings`, `domains/season` (`recordGameResult`,
  `recalculateSeason`), and the hub snapshot, season (current season, playoffs, season
  management), roster, stats, OVR analysis, player stats tracker and game finalization services,
  plus `revealWeekGames`, which the advance and RED-81's `runLiveChange` both call. Only 8 of them
  read the global `getDatabase()` or import Express (the error classes in
  `middleware/errorHandler.ts`); the rest already take a `db` or repositories. Another ~2,000
  lines are reads written inline in the schedule and standings controllers.
- **Decision**: those files move, with their tests, into `packages/league` (set up like
  `@endzone/engine`), as the issue asks: "o schema e os repositórios mudam de lugar junto com as
  consultas". A function that read the global database takes a `db`; the Express's callers pass
  `getDatabase()`, the site's pass its own connection. The error classes move with the services
  and `errorHandler.ts` keeps answering them. The schedule generator, the development predictions
  and the instant game's database part (`simulateGame`, from `simulationService`) move too. The
  reads written inline in the controllers are written again as the site's queries (one per file,
  research D7), with PGlite tests; the controllers keep theirs until RED-32 removes them.
- **Rationale**: one implementation for both servers while the Express lives (FR-014); the
  advance and the live game keep sharing `revealWeekGames` and `finalizeGame` instead of drifting
  copies. It is the same move as D2 and D3, and what remains of the Express after RED-32 is the
  routes.
- **Alternatives considered**: porting the services into `game/server/` (a second copy of ~4,000
  lines until RED-32, the reveal shared with the live game duplicated); importing the backend's
  sources from the site (the dependency-cruiser rule, and the backend exports only its bundle).
