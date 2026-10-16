# Research: Where the Game's Server Runs in Production

Facts read at main `12f9e854` on 2026-10-16. Each decision says what was chosen, why, and what was
set aside.

## D1. The game's server runs inside the site's Next app

- **Decision**: the game's server logic moves into `packages/website` (the Next app already
  published to redzoneboss.com on Vercel), as Server Components that read and Server Actions that
  change (D2). The Express server (`packages/backend`) never runs in production; it keeps running on
  the developer's machine until the screens stop calling it, then it is removed (RED-32).
- **Rationale**: one app, one deploy, one domain, no cross-origin setup; Vercel adds instances as
  players arrive, and each snap is a short request. The owner chose it on 2026-10-16 ("talvez até
  trazer o backend para o lado do nextjs e executar tudo no nextjs mesmo com o supabase", then "pode
  fazer").
- **Condition**: it works only once no game lives in the server's memory between requests (D4–D6).
  Today four things do: `liveGameService.ts` (`liveGames` map), `workerOrchestrationService.ts`
  (`workers` and `weekSims` maps, one `setInterval` per game), `gameLock.ts` (`tails` map) and
  `inFlightPlays.ts`. A Vercel function is suspended between requests (the platform releases idle
  pool clients "before functions suspend", `@vercel/functions` docs) and may run as several
  instances, so that state would vanish on any instance change.
- **Alternatives considered**:
  - _Always-on host (Railway, Render) for the Express as it is_: about a day of setup and no code
    change, but the in-memory design caps it at one process: no second copy can share the load,
    every deploy ends the games in progress (RED-49), and one Node thread runs every live game plus
    15 timed background games per player once RED-11 lands. Dropped by the owner: "por enquanto não
    compensa".
  - _The Express as a Vercel function, unchanged_: the state loss above on every request.
  - _NestJS API (project P-RED-3, decided 2026-10-06)_: a second service and deploy, and it would
    still need the stateless game to scale. Replaced by the owner's decision.
  - _Supabase Edge Functions_: a Deno runtime apart from the Node code, tests and local stack the
    game already has; the engine and Drizzle would have to run there too.
  - _REST route handlers under `/play/api/`_: the first draft. They keep the screens' `fetch`
    calls and only change the base address, but they mean designing and versioning a public API
    that only the game calls. The owner chose Server Components and Server Actions instead (D2).

## D2. Server Components read, Server Actions change; no public API

- **Decision**: the game stays at redzoneboss.com/play. Each game page (`app/play/**/page.tsx`) is a
  Server Component that reads what its screen needs and hands it to the screen as props; every
  change, the live snap included, is a Server Action the screen calls as a function. The server's
  code lives in `packages/website/game/server/`:
  - `game/server/data/<domain>/<query>.ts`: the data-access layer, `import 'server-only'`, one
    query per file, each starting from the verified player (D9);
  - `game/server/actions/<domain>/<action>.ts`: `'use server'` functions, one per action, each
    validating its input with the shared Zod schemas, acting for the verified player, and
    revalidating the pages whose data it changed.
    The map from today's Express routes to these functions is `contracts/functionMap.md`.
- **Rationale**: the owner's choice ("da mais autonomia pra criar funções específicas, ou organização
  melhor"). Calls are typed end to end (the screen imports the function, no URL or JSON contract to
  keep in sync), each function has one job in one file (constitution III), and there is no public
  surface beyond what the pages use. Server Actions are POSTs to the page's own address, so
  `proxy.ts`, which already matches `/play` and `/play/:path*`, gates them with the release flag
  and, in delivery 5, with the invite list.
- **What each kind is for** (from Next's guidance): Server Components and `searchParams` for reads,
  including filters (`/play/standings?team=GB` re-renders on the server); Server Actions for
  changes. The client sends Server Actions one at a time, which suits the live game (one snap at a
  time, D4) but makes them a poor fit for parallel reads; a screen that needs fresh data after a
  change gets it from the action's revalidation or `router.refresh()`.
- **Caching**: the site runs with `cacheComponents` (RED-54). Game pages read the session cookie, so
  they render per request; they stay inside the `Suspense` of `app/play/layout.tsx`, and nothing a
  player owns is put in a shared cache.
- **Alternatives considered**: REST route handlers (D1); a mix with route handlers only for the live
  snap, which keeps a second calling style for one screen with no gain once D13 covers deploys.

## D3. Deploy order: the pipeline that exists

- **Decision**: no new pipeline. On a push to main, Supabase's GitHub integration applies the new
  migrations to the real project; CI's "Publish site" job (RED-58, `scripts/deployWebsite.sh`)
  publishes the site, now with the game's server inside, only after every CI check and the
  `Supabase Preview` check are green and only for main's newest commit.
- **Rationale**: the schema always reaches production before the code that reads it. The code that
  runs between the two (the previous site on the new schema) stays correct through the
  constitution's two-release rule: a column or table is dropped only after a release stops using it.
- **What the owner sets once** (delivery 2, before the first route reads the database in
  production), in the Vercel project's Production variables: `DATABASE_URL` pointing to Supabase's
  transaction pooler (port 6543), and the function region set to the Supabase project's region.
  `NEXT_PUBLIC_API_URL` stops being needed once every route has moved.

## D4. The live game's state is saved with every play

- **Decision**: each snap is one request that, inside one database transaction, locks the game's
  row (`select … for update`), reads the saved state, makes the play, saves the play and the new
  state, and answers. The client sends the play number it expects to make; a request for a number
  already made answers with that play instead of making another (idempotent), so a double tap, a
  retry after a timeout or two tabs never make two plays.
- **Rationale**: replaces `gameLock.ts` and `inFlightPlays.ts` with the database, which every
  instance shares. A deploy or an instance change between two snaps loses nothing (SC-005), and a
  game opened the next day continues at the same snap (RED-36) instead of the reset that RED-71
  documents.
- **What is saved**: the fields of `BackgroundGameWorker` (`services/backgroundGameSimulation/types.ts`)
  that change during a game; see `data-model.md`. Rosters, modifiers, player names and OVRs are
  read from the database per request and may be kept in an instance's memory as a cache, because a
  miss only reloads them. The box score is already derived from the saved plays (RED-72).
- **Alternatives considered**: keeping the state in a cache service (Redis or similar) adds a
  second store to run and keep consistent with the plays; a transaction-level advisory lock
  (`pg_advisory_xact_lock`) also works with the transaction pooler of D8, but it needs a key derived
  from the game id, while the row lock sits on the game row the snap already reads and updates.

## D5. Each play's randomness comes from the game's seed and the play's number

- **Decision**: the play numbered `n` of a game draws from a generator seeded with the game's seed
  (today `seedFromGameId`, `liveGameWorkerFactory.ts`) combined with `n`. No generator position is
  saved between requests.
- **Rationale**: the same game, seed and decisions give the same plays (constitution principle IV,
  the spec's US3 scenario 4), with nothing to persist but the play count.
- **Consequence**: the sequences change once, when delivery 1 lands. Statistical tests assert NFL
  bands (principle II) and keep passing; a test that pinned an exact sequence is re-pinned in the
  same delivery, with the reason in its commit.
- **Alternatives considered**: saving the generator's internal state works too but ties the saved
  format to the generator's implementation.

## D6. The week's other games are played in full when the week starts

- **Decision**: when the player's game of the week starts, the server plays the week's other games
  in full from their seeds, with the engine's instant path (the one behind "Simulate instantly"),
  and saves each play with its moment on the game clock. Every snap answer carries each other
  game's score and last highlight at the live game's clock, read from those saved plays. Their
  results count in the standings when the week ends, as today.
- **Rationale**: no timers (they cannot run in a suspended function), the same view as today on the
  live screen, and results that never depend on which instance answered or when the player stops.
- **To measure in delivery 1**: the time to play 15 games in one request. If it does not fit
  comfortably in a function's limit, each game is played on the first request that needs it.
- **Alternatives considered**: playing each other game up to the live clock on every request costs
  CPU on every snap and still needs their state saved; keeping today's timers needs the always-on
  host D1 sets aside.

## D7. The engine becomes its own package

- **Decision**: `packages/backend/src/simulation` (about 9,000 lines) moves to a package of its own
  that both the Express server (until removed) and the Next app import. It is the first step of
  delivery 2.
- **Rationale**: the Next app cannot import the backend's sources (`@endzone/backend` exports its
  bundled server only), and the engine is the part every route needs.
- **What has to be untangled** (imports leaving `simulation/` today): `@/db/schema` (7, types),
  `@/db/connection` (2, database access inside the engine), `@/services/ovrModifiers` (13),
  `@/services/playerStatsTracker`, `@/services/stats/defensiveStatsFromPlay`, and
  `@/domains/season/recordGameResult` (3). The database calls leave the engine; the pure helpers
  move with it.

## D8. Database access from many short-lived instances

- **Decision**: Drizzle and `postgres-js` stay (`db/connection.ts`), connected through Supabase's
  transaction pooler (Supavisor, port 6543) with prepared statements off, a small pool per
  instance, and the pool attached with `attachDatabasePool` from `@vercel/functions` so idle
  clients are released before the function suspends. The Drizzle schema and the repositories move
  with the routes that use them; migrations stay in `supabase/migrations`.
- **Rationale**: direct connections (port 5432) are few on Supabase's plans and each instance holds
  some; the pooler shares them. The row lock of D4 holds within a transaction, which is exactly what
  transaction pooling keeps on one connection.
- **Alternatives considered**: `supabase-js` (PostgREST) for every query would rewrite every
  repository and cannot hold a row lock across a play; it stays for what the site already does with
  it (the release flag, sign-up).

## D9. The caller comes from the session

- **Decision**: every game route reads the signed-in user from the request's cookies with the
  `@supabase/ssr` server client (validated by Supabase, not decoded locally) and acts only for that
  user. One data-access function, `verifyPlayer`, reads the session once per request (React
  `cache`) and every query and action starts from it; no function takes a user id from the
  screen. Without a session, a page sends the player to `/play/login` and an action fails with
  "not signed in".
- **Rationale**: closes RED-53 by construction; the routes move once, already safe. RED-11 adds the
  career check on top (a player reads and changes only their own career).
- **`POST /users/sync` goes away**: the `on_auth_user_created` trigger (`handle_new_user`) already
  creates the `public.users` row for every account, and the session identifies the user.

## D10. Only what the game calls moves

- **Decision**: delivery 2 moves the routes the game's screens call (about 45 of the server's ~100,
  listed in `contracts/functionMap.md`). The rest (OVR tools, player development, game settings,
  stats batch updates, whole-game and week simulation endpoints, market transactions) is not moved
  and leaves with the Express in delivery 4. Market routes come back when RED-17 builds their
  screens.
- **Rationale**: no screen calls them, so moving them is work with no player-visible result.
- **The week's timer routes** (`/schedule/week/:week/start-|pause-|stop-|resume-background-simulation`,
  and `accelerate-background-simulation`, which `finishBackgroundGames` calls to finish the week's
  other games before the week advances) have no place in D6, where those games are already played
  when the week starts; they are removed with their callers, and `season/advanceWeek` closes the
  week.

## D11. Plans and limits

- **Vercel**: the project is on the free (Hobby) plan, which is for non-commercial use; the beta
  fits, and the site moves to a paid plan before the game charges anyone. Function duration and
  monthly usage limits apply per plan; a snap is short, the week's games (D6) are the longest
  request and are measured in delivery 1.
- **Supabase**: the free plan's database size (500 MB) and pooler connections are the first
  ceiling. One career per user (RED-11) multiplies the stored plays (a season of 272 games at about
  150 plays each per career), so RED-11 decides what of the other games' plays is kept.
- **Region**: the functions run in the region the owner sets for the project, matched to the
  Supabase project's region, because a snap makes several queries (SC-007).

## D12. The backlog after this issue

| Delivery                                                      | Issue              | Covers                                       | Blocked by |
| ------------------------------------------------------------- | ------------------ | -------------------------------------------- | ---------- |
| 1. The game without in-memory state                           | RED-81 (new)       | RED-52's goal, RED-49, RED-36, RED-71's root | —          |
| 2. The game's routes in the Next app, caller from the session | RED-82 (new)       | RED-53, D7, D8, D9, D10                      | 1          |
| 3. One career per user                                        | RED-11 (kept)      | —                                            | 2          |
| 4. The separate server removed                                | RED-32 (rewritten) | —                                            | 2          |
| 5. Invite-only access and analytics in the game               | RED-83 (new)       | the owner's beta plan                        | 3          |

The removal (4) waits only for 2: once the screens use the Server Components and Server Actions,
nothing in production or on the screens uses the Express, so the beta (5) does not wait for that
cleanup.

- Closed as replaced, each with a comment pointing to this spec: RED-7, RED-27, RED-28, RED-29,
  RED-30, RED-31.
- Pointed to the delivery that covers them: RED-52 (spike, closed as covered by delivery 1), RED-53
  (closed as covered by delivery 2), RED-49 and RED-36 (related to delivery 1, closed when it
  merges).
- RED-62 (Google sign-in) stays as is; delivery 5 links it as optional for the beta.

## D13. A new deployment while a game is open

- **Fact**: a Server Action is identified by an id the build generates. After a new version is
  published, a page loaded before it calls ids the new deployment does not know, and Next answers
  "Failed to find Server Action. This request might be from an older or newer deployment"
  (`next@16.1.1`, `dist/server/app-render/action-handler.js`).
- **Decision**: the game catches that answer on any action and reloads the page once. The failed
  call changed nothing, and the game's state is in the database (D4), so the reloaded page opens at
  the same snap and the player snaps again. SC-005 is checked this way: publish mid-game, the next
  snap reloads the page and the game continues with no play lost or repeated.
- **Alternatives considered**: Vercel's Skew Protection keeps old pages talking to their own
  deployment, but it is a paid-plan feature as far as checked; it can replace the reload when the
  site moves to a paid plan (D11).

## D14. Tests for the server functions

- **Decision**: data-access queries and Server Actions are plain async functions, tested in Vitest
  against PGlite like today's repositories, with the session replaced by a test player. Pages are
  tested through their screens with the data as props, as RED-54's server-component tests do
  (prerender, `cache()` passthrough).
- **Rationale**: no HTTP layer to stand up, and the same database setup the backend tests use.
