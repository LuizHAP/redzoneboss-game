# Implementation Plan: The Live Game Keeps Pace for Many Players at Once

**Branch**: `lpansarini/red-85-performance-e-concorrencia-das-requisicoes-do-jogo-antes-de` |
**Date**: 2026-10-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/085-game-request-performance/spec.md`

## Summary

A snap costs about 84 round trips to the database today: postgres.js describes every query with
parameters before running it (two round trips each behind the transaction pooler), the worker is
rebuilt from ten queries every snap, and the week's other games update one row at a time. The site's
connection moves to node-postgres (one round trip per query, measured), a small pool per instance
with Vercel's pool hook and an error listener; a snap drops to about 16 queries (rosters saved with
the live game at kickoff, the other games' scores in one statement, the action's checks folded);
Sim to End plays the rest of the game in one transaction; the kickoff loads the week's rosters at
once. The screen asks for the next computer-called snap while the current one replays. A load test
of 1, 5 and 20 games through the pooler with network delay proves the targets, and every game action
logs its time and query count for a real session in production.

## Technical Context

**Language/Version**: TypeScript, Node 24

**Primary Dependencies**: Next 16.1.1 (Server Actions, Fluid compute), React 19.2, Drizzle ORM 0.36
(`drizzle-orm/node-postgres` for the site, `postgres-js` stays for the Express), new `pg` 8.23.1 and
`@types/pg` 8.23.1, new `@vercel/functions` 3.9.11 (the newest at least two weeks old), Vitest

**Storage**: Supabase Postgres through the transaction pooler (us-east-2); one new nullable column,
`live_games.rosters`

**Testing**: Vitest on PGlite (league, site `server` and `game` projects); the live game's seeded
plays compared before and after (FR-009); the load test and the connection drop on the spare
Supabase with the pooler (584xx) behind a delay hop

**Target Platform**: Vercel functions in cle1 (Fluid compute), the owner's machine for checks

**Project Type**: web app in a yarn-workspaces monorepo

**Performance Goals**: snap p95 ≤ 300 ms with 1 game and ≤ 500 ms with 20 at once, kickoff ≤ 1.5 s,
Sim to End ≤ 10 s, all at 5 ms each way through the pooler; at fast, the gap between routine replays
within 10% of the pause

**Constraints**: the server decides every play from the same seeds (constitution IV, FR-009); no
game state kept in memory between requests (RED-81: the rosters saved with the live game are in the
database); one query in flight per connection behind the pooler (RED-84); the Express keeps working

**Scale/Scope**: the site's connection factory, the live facade's load and save path (worker
rebuild, reveal, finish, kickoff), two action checks, `playerAction`'s timing, `useGameEngine`'s
scheduling; a load-test script

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | Check                                                                                                                                                                                                                                  | Result  |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| I. Spec-driven from Linear               | Started with `/start-issue RED-85`; the issue and the owner's report copied; the three answers recorded; every task maps to an FR                                                                                                      | Pass    |
| II. Tested rules                         | Seeded plays equal before and after each server change; the driver change through the real pooler with whole games (RED-84's lesson); the prefetch's order and its 4th-down stop tested in the hook; each fix shown failing without it | Pass    |
| III. Code organization                   | New code one responsibility per file; the facade only gets smaller where its load and save paths move out                                                                                                                              | Pass    |
| IV. Server-authoritative, deterministic  | Plays are still decided only on the server, one snap after another, from the same seeds; the screen shows an answer only after the previous replay; the saved rosters make a game's plays depend only on its kickoff                   | Pass    |
| V. Isolated environments, versioned data | One additive migration; the load test runs only on the spare Supabase; production is read from its logs                                                                                                                                | Pass    |
| Quality gates                            | Full suites, typecheck, lint, lint:arch, prettier; the running game at fast with the owner; OpenQodex before the push; `yarn ci:local`                                                                                                 | Planned |

Re-checked after Phase 1: no violations.

## Project Structure

### Documentation (this feature)

```text
specs/085-game-request-performance/
├── plan.md
├── research.md          # D1–D10, with the measurements
├── data-model.md        # live_games.rosters, the action timing line
├── quickstart.md        # the load test, the connection drop, fast in the running game, production
├── contracts/
│   └── prefetch.md      # when the screen asks ahead, and what it shows when
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/website/game/server/db/
├── database.ts                      # the pooler connection through pg, pool size, attachDatabasePool
└── poolerDatabase.ts                # new: pg pool + drizzle node-postgres + error listener

packages/website/game/server/actions/
├── playerAction.ts                  # logs action, time, queries, outcome
└── games/currentWeekGame.ts         # first unfinished week from the database

packages/website/game/server/session/verifyPlayer.ts   # user and career in one query
packages/website/game/server/telemetry/                # new: request query counter (logger + store)

packages/database/src/schema/liveGames.ts              # rosters column
supabase/migrations/<timestamp>_live_game_rosters.sql

packages/league/src/services/backgroundGameSimulation/
├── backgroundGameSimulationFacade.ts  # load from the saved rosters; finish in one transaction
├── liveGameStore/                     # save and read the rosters with the situation
├── revealWeekGames/                   # the other games' scores in one statement
└── decideWeekGames/                   # the week's rosters loaded at once

packages/website/game/lib/gamePlay/useGameEngine.ts   # ask for the next snap during the replay

scripts/liveGameLoad/                  # new: the load test and the delay hop (quickstart)
```

**Structure Decision**: the existing layout; the driver change stays in the site's connection (the
Express keeps postgres.js), the save/load changes stay in the league's live game services, and the
load test lives with the repository's other scripts.

## Complexity Tracking

None.
