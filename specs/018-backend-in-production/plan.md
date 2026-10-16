# Implementation Plan: Where the Game's Server Runs in Production

**Branch**: `lpansarini/red-18-decidir-onde-o-express-roda-em-producao` | **Date**: 2026-10-16 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/018-backend-in-production/spec.md`

## Summary

RED-18 asks where the Express runs in production. The answer recorded here: it doesn't. The game's
server logic moves into the site's Next app on Vercel (redzoneboss.com/play): pages read their data
in Server Components and every change, the live snap included, is a Server Action; there is no
public API (owner's choice, research D2). It scales by adding instances once no game lives in a
server's memory between requests. That takes five deliveries, each its own Linear issue: the game
without in-memory state; the game's server moved into the Next app with the caller from the
session; one career per user (RED-11), then invite-only access with analytics in the game, after
which the owner turns the `game` flag on; the Express's removal (RED-32) runs beside the last two.
This issue writes the decision (research D1–D14), the target shapes (data-model), the function map
(contracts), creates and links the delivery issues, closes the replaced NestJS plan, and updates
`CLAUDE.md`. No product code changes.

## Technical Context

**Language/Version**: TypeScript (Node 24 on Vercel, as the site builds today)

**Primary Dependencies**: Next.js 16 App Router (`packages/website`: Server Components, Server
Actions, `server-only`), Drizzle ORM with `postgres-js`,
`@supabase/ssr`, `@vercel/functions` (`attachDatabasePool`); the engine from
`packages/backend/src/simulation` as its own package

**Storage**: Supabase Postgres (local stack in development, the real project through CI), reached
from functions through Supabase's transaction pooler

**Testing**: Vitest (PGlite for the database) in each delivery; this issue has no code to test, its
checks are in `quickstart.md`

**Target Platform**: Vercel (the existing `website` project, Hobby plan for the beta)

**Project Type**: web app (one Next app holding the site, the game and the game's server)

**Performance Goals**: 95% of snaps under 1 second in production (SC-007)

**Constraints**: no game state in a server's memory between requests; one play at a time per game
across instances; same seed and decisions give the same plays; connections bounded by the pooler,
not by the number of instances

**Scale/Scope**: about 45 routes become queries or actions (of about 100), about 25,000 backend lines without tests are
touched over the deliveries; this issue: 6 documents, `CLAUDE.md`, and about 14 Linear changes

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | Check                                                                                                                                                            | Result          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| I. Spec-driven from Linear               | Started with `/start-issue RED-18`; the spec copies the issue verbatim; new work becomes Linear issues, not code here                                            | Pass            |
| I. Every hunk maps to an FR              | Documents (FR-001–FR-007), `CLAUDE.md` (FR-008); no product code (FR-009)                                                                                        | Pass            |
| II. Tested rules                         | No rule or bug fix in this issue; each delivery carries its tests (data-model rules, SC-005–SC-008)                                                              | Pass (n/a here) |
| III. Code organization                   | No code; the target adds `game/server/data/<domain>/<query>.ts` and `game/server/actions/<domain>/<action>.ts`, one function per camelCase file, no index files  | Pass            |
| IV. Server-authoritative, deterministic  | The server still decides every play; per-play seeding (D5) keeps replay from the seed; a failed snap still pauses with a retry                                   | Pass            |
| V. Isolated environments, versioned data | Development stays on the local Supabase; schema changes stay migrations applied by CI; the two-release rule covers the window between migration and publish (D3) | Pass            |
| Quality gates                            | Prettier on the documents; no UI change                                                                                                                          | Pass            |

Re-check after Phase 1: unchanged. The design adds no exception, so Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/018-backend-in-production/
├── plan.md              # this file
├── research.md          # D1–D14: the decision, its conditions and the backlog
├── data-model.md        # target shapes: live game state, week's other games
├── quickstart.md        # how to check this issue
├── contracts/
│   └── functionMap.md   # the Express routes the game calls → queries and Server Actions
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

This issue changes only `CLAUDE.md`. The target the deliveries build:

```text
packages/
├── engine/                      # delivery 2: the engine, out of packages/backend/src/simulation
├── website/
│   ├── app/play/**/page.tsx     # delivery 2: Server Components read through the data layer
│   ├── game/server/data/        # delivery 2: data-access queries, server-only (contracts/functionMap.md)
│   ├── game/server/actions/     # delivery 2: Server Actions, the live snap included
│   └── proxy.ts                 # already gates /play/** (actions too); delivery 5 adds the invite check
├── backend/                     # delivery 1 changes it in place; delivery 4 removes it
└── shared/                      # unchanged
supabase/migrations/             # delivery 1 (live game state), RED-11 (careers)
```

**Structure Decision**: one Next app (`packages/website`) holds the site, the game and the game's
server; the engine becomes `packages/engine`; `packages/backend` is changed in place by delivery 1
(where its tests are) and removed by delivery 4.

## Complexity Tracking

No constitution violations.
