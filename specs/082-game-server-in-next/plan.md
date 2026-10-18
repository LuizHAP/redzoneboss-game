# Implementation Plan: The Game's Server in the Site, the Player from the Session

**Branch**: `lpansarini/red-82-servidor-do-jogo-no-next-com-server-components-e-server` |
**Date**: 2026-10-17 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/082-game-server-in-next/spec.md`

## Summary

The game's screens stop calling the Express: pages read on the server (Server Components, one query
per file) and every change is a Server Action (one per file, one result shape), both starting from
the player the session names. The engine and the Drizzle schema become packages both the site and the
Express import, the site connects through Supabase's transaction pooler, the `game` flag and the
development-only tools are checked inside each action, and the live game reloads once after a deploy.
Delivered in three pull requests, the game playable after each (research D1).

## Technical Context

**Language/Version**: TypeScript, Node 24

**Primary Dependencies**: Next 16.1.1 (App Router, `cacheComponents`, Server Actions, `proxy.ts`),
React 19.2, `@supabase/ssr`, Drizzle ORM 0.36 with `postgres` 3.4, Zod 4; Express 4 until RED-32

**Storage**: Supabase Postgres through the transaction pooler (port 6543) in production, the local
Supabase in development; PGlite from the migrations in tests. No schema change.

**Testing**: Vitest (site projects `site`, `game`, and a new `server` in node for `game/server/**`;
the engine's and the database package's own), React Testing Library for screens with props

**Target Platform**: Vercel functions (Hobby, one region) and the developer's machine

**Project Type**: web app in a yarn-workspaces monorepo: `packages/website` (site and game),
`packages/backend` (Express, local only), `packages/shared`; new `packages/engine` and
`packages/database`

**Performance Goals**: 95% of snaps under 1 s over a whole local game on the site's server (SC-006);
RED-81's baseline 21 ms median, 27 ms p95 on the Express

**Constraints**: no game state in a server's memory (RED-81); no player data in a shared cache; every
action checks the flag and the player itself; a development guard refuses a non-local database
(constitution V); the Express keeps its tests green until RED-32

**Scale/Scope**: about 45 calls in 26 files move (`contracts/functionMap.md`); the engine package takes
about 8,200 lines and 53 tests; 29 game test files mock the Express with msw and 17 stub `fetch`; the
live game's facade (1,581 lines) splits between the engine and the server in PR 3

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | Check                                                                                                                                                                                                           | Result                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| I. Spec-driven from Linear               | Started with `/start-issue RED-82`; the issue copied verbatim; the owner's two answers recorded (FR-017, FR-018); every task maps to an FR                                                                      | Pass                              |
| II. Tested rules                         | Every new query and action gets a server test on PGlite, shown failing without it; the engine's tests move with it and keep asserting NFL bands; the full suites run before each pull request                   | Pass                              |
| III. Code organization                   | One query or action per camelCase file under `game/server/...`; packages with named entries (no index besides the published entrypoint); the facade's split shrinks it (it is over the 150-line limit today)    | Pass, with the facade noted below |
| IV. Server-authoritative, deterministic  | The live game keeps RED-81's seeded snaps and saved situation; the client still renders what the server decided; a failed or stale change pauses with a retry, and a deploy reloads instead of inventing a play | Pass                              |
| V. Isolated environments, versioned data | Migrations stay in `supabase/migrations`, generated from the schema package; the site's connection refuses a non-local database in development; production reaches the real database only from Vercel           | Pass                              |
| Quality gates                            | Full suites, typecheck, lint, prettier per pull request; the running game checked with the owner after each                                                                                                     | Planned                           |

## Project Structure

### Documentation (this feature)

```text
specs/082-game-server-in-next/
├── plan.md
├── research.md          # D1–D13
├── data-model.md        # the verified player, the action result
├── quickstart.md
├── contracts/
│   └── functionMap.md   # each Express call and what replaces it, by pull request
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/engine/                              # new: @endzone/engine (the simulation core, pure)
├── package.json  tsconfig.json  vitest.config.ts
└── src/
    ├── <today's simulation folders>          # gameState, playGenerator, matchEngine, statsTracker, ...
    ├── ovrModifiers/  stats/defensiveStatsFromPlay.ts
    └── liveGame/                             # PR 3: the live game's rules from the facade (research D11)

packages/database/                            # new: @endzone/database
└── src/
    ├── schema/                               # moved from packages/backend/src/db/schema
    ├── createDatabase.ts                     # postgres-js + Drizzle, pooler options
    └── testing/testDatabase.ts               # PGlite from supabase/migrations

packages/website/
├── proxy.ts                                  # action calls answer "not found" when the flag is off
├── app/play/**/page.tsx                      # read on the server, pass props
└── game/server/
    ├── db/database.ts                        # server-only connection (research D4)
    ├── session/verifyPlayer.ts, requirePlayer.ts
    ├── actions/playerAction.ts               # the wrapper: flag, player, input, refresh, result
    ├── actions/<domain>/<action>.ts          # 'use server', one per file
    ├── data/<domain>/<query>.ts              # 'server-only', one per file
    └── liveGame/                             # PR 3: runLiveChange, store, sink flush, week decide/reveal

packages/backend/                             # imports @endzone/engine and @endzone/database until RED-32
```

**Structure Decision**: two new packages so the site and the Express share one engine and one schema
without the backend importing the site (dependency-cruiser rule); everything the site's server does
lives under `game/server/`, split into data (reads), actions (changes) and the live game.

## Complexity Tracking

| Violation                                            | Why Needed                                                                | Simpler Alternative Rejected Because                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Two new packages (`engine`, `database`)              | The site and the Express both need the engine and the schema until RED-32 | The site cannot import the backend's sources; a copied schema or engine would drift |
| A third package (`league`, PR 2, research D14)       | The league screens and the Express share the league logic until RED-32    | A copy in the site would drift from the Express's, the reveal from the live game's  |
| The facade stays over 150 lines until PR 3 splits it | Its rules are the live game; PR 1 and 2 do not touch them                 | Splitting it early mixes a refactor into the foundation and the league screens      |
