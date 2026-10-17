# Implementation Plan: The Game Without State in the Server's Memory

**Branch**: `lpansarini/red-81-jogo-sem-estado-em-memoria-estado-da-partida-no-banco-a-cada` |
**Date**: 2026-10-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/081-stateless-live-game/spec.md`

## Summary

Every live game request (kickoff, play, each Sim to End step) becomes: load the rosters, then in one
transaction lock the game's saved situation, check the request's snap number, rebuild the worker
from the situation, run today's play code with its database writes collected by a sink, and write
the plays, the game row, the new situation and the answer through the transaction (research D1–D3).
Randomness comes from the game's seed and the snap number (D4). The player's kickoff decides the
week's other games once, by the same background play code, into `decided_plays`; each answer reveals
them up to the live clock (D5). Opening a game reads its saved state instead of resetting it (D6);
advancing the week reveals first, and every timer route and in-memory map goes (D7).

## Technical Context

**Language/Version**: TypeScript, Node 24

**Primary Dependencies**: Express 4 (`packages/backend`), Drizzle ORM with postgres-js, Zod;
Next.js 16 game client (`packages/website/game`)

**Storage**: Supabase Postgres; two new tables, `live_games` and `decided_plays` (data-model), one
migration

**Testing**: Vitest; PGlite built from the migrations for the backend; React Testing Library for the
client hooks

**Target Platform**: the local Express server now; Vercel functions in RED-82

**Project Type**: web app (backend package and the game in the Next app)

**Performance Goals**: 95% of requests under 1 s over a whole local game (SC-006); the kickoff's
week decision measured (FR-014)

**Constraints**: nothing about a game kept in a process between requests; all writes of a request
in one transaction through `tx` (PGlite has one connection); one change per snap number across
processes

**Scale/Scope**: the facade (about 1,700 lines) changes its write sites, not its football rules;
about 10 files leave (timers, orchestration, orphan replay, reset); at least 13 test suites move off
the in-memory workers; 4 client modules change (`executeBackendPlay`, `openingKickoff`,
`finishLiveGame`, `engineActions`, plus `useGameEngine`'s week start)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | Check                                                                                                                                                                                                     | Result                            |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| I. Spec-driven from Linear               | Started with `/start-issue RED-81`; the issue is copied verbatim; every task maps to an FR                                                                                                                | Pass                              |
| II. Tested rules                         | Every new behavior gets a test shown failing without it (D8); statistical suites keep asserting NFL bands, so the one-time change of sequences (D4) passes them                                           | Pass                              |
| III. Code organization                   | New code in camelCase files by job (`liveGameStore/`, `snapSink/`, `decideWeekGames/`, `revealWeekGames/`); no index files; the facade shrinks rather than grows; services stay under 150 lines where new | Pass, with the facade noted below |
| IV. Server-authoritative, deterministic  | The server still decides every play; seeding by game and snap number makes a game replayable from its seed across processes; a failed request still pauses with a retry, and no unseeded fallback remains | Pass (strengthened)               |
| V. Isolated environments, versioned data | One new migration from the Drizzle schema; tests on PGlite; no column dropped                                                                                                                             | Pass                              |
| Quality gates                            | Full suites, typecheck, lint, prettier; the running game checked with the owner                                                                                                                           | Planned (T0xx)                    |

The facade is already far over the 150-line service limit (about 1,700 lines). This issue moves its
writes out and deletes its timer code, so it shrinks; splitting it is not in scope (Complexity
Tracking).

## Project Structure

### Documentation (this feature)

```text
specs/081-stateless-live-game/
├── plan.md
├── research.md          # D1–D9
├── data-model.md        # live_games, decided_plays
├── quickstart.md
├── contracts/
│   └── liveGameRequests.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/backend/src/
├── db/schema/liveGames.ts                 # live_games, decided_plays (new)
├── services/backgroundGameSimulation/
│   ├── backgroundGameSimulationFacade.ts  # writes go to the sink; timers, orchestration and sync removed
│   ├── liveGameStore/                     # read and lock the situation, save it with the answer (new)
│   ├── snapSink/                          # collects plays, the game row and completion; flushes through tx (new)
│   ├── snapSeed/                          # seedOf(gameId, n) (new, replaces the two seedFromGameId copies)
│   ├── decideWeekGames/                   # plays the week's other games to the end into decided_plays (new)
│   ├── revealWeekGames/                   # moves decided plays into plays up to the live clock (new)
│   └── (removed) workerOrchestrationService.ts, inFlightPlays.ts, liveGameService.ts,
│       timeManagementService.ts, syncBackgroundGames.ts, replayOrphanedGames.ts, simulationControl.ts
├── services/gameReset/                    # removed (the reset)
├── routes/simulation.ts                   # snap numbers; GET state
├── routes/schedule.ts                     # timer and reset routes removed
└── controllers/scheduleController/        # advance-week reveals first
supabase/migrations/                       # one new migration
packages/website/game/lib/gamePlay/        # snap numbers, resume from state, no week start/pause
packages/website/game/hooks/useAdvanceToNextWeek/  # finishBackgroundGames removed
```

**Structure Decision**: the work stays in `packages/backend` (RED-82 moves it to Next). New pieces
get their own folders next to the facade; the facade keeps the football rules and loses its writes
and timers.

## Complexity Tracking

| Violation                       | Why Needed                                                                                        | Simpler Alternative Rejected Because                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The facade stays over 150 lines | Its football rules are what the game plays; this issue changes how they persist, not what they do | Splitting 1,700 lines of rules in the same change mixes a refactor into a behavior change and hides regressions; it shrinks here by the removed timer, sync and write code |
