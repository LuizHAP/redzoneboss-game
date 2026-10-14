# Implementation Plan: The Final Summary Counts Every Field Goal of the Game

**Branch**: `lpansarini/red-65-resumo-do-fim-de-jogo-conta-field-goals-errados` | **Date**:
2026-10-14 | **Spec**: [spec.md](spec.md)

## Summary

"Sim to End" plays the rest of the game on the server, and the screen keeps the stats of the plays it
ran itself. The summary then misses every field goal, yard and punt the server played. After "Sim to
End", the screen will read the whole game's box score the server stored, which RED-71 already reads
for a reopened game, and the summary will show it (research D1). The issue's case (one missed and two
made field goals in the same game) is pinned for a game played in the browser and for the server's
box score (D2).

## Technical Context

**Language/Version**: TypeScript 5, React 19 (the game under `/play`), Node (Express backend)

**Primary Dependencies**: none new

**Storage**: reads the stored box score through `GET /api/games/:id/details` (RED-71); no change

**Testing**: Vitest (engine hook with Testing Library, `executePlayAsync` harness, backend unit)

**Target Platform**: browser game

**Project Type**: web app (website workspace; one backend test)

**Performance Goals**: none

**Constraints**:

- never start dev servers;
- minimal comments;
- `useGameEngine.ts` (937 lines) gets only a call;
- the box score reading and its mapping already exist (`loadFinishedGame.ts`, `finishedGame.ts`)
  and are reused, not copied.

**Scale/Scope**: one engine action, one shared reader, tests

## Constitution Check

| Principle                  | Status                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-65, issue verbatim, owner's answer recorded; RED-72 filed for the rest.   |
| II. Tested rules           | Pass: the fix has a test shown failing without it; the issue's case is pinned (D2). |
| III. Code organization     | Pass: the reader and the mapping are shared; the oversized hook gets a call.        |
| IV. Server-authoritative   | Pass: the summary after "Sim to End" shows the server's stored numbers.             |
| V. Isolated environments   | Pass: no data change.                                                               |

## Project Structure

```text
specs/065-final-summary-field-goals/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/website/game/lib/gamePlay/
├── loadFinishedGame.ts            # D1: the box score reading on its own (loadBoxScore), reused
├── finishedGame.ts                # D1: the box score → team stats mapping, exported
├── useGameEngine.ts               # D1: simulateInstantly takes the box score's stats
├── useGameEngine.test.ts          # D1: Sim to End after a missed field goal, two made on the server
└── executePlayAsync.test.ts       # D2: one missed and two made, each its own snap

packages/backend/src/services/stats/teamGameStatsCalculator.test.ts  # D2: the server's count
```

No data model or interface changes, so no `data-model.md` or `contracts/`.

## Complexity Tracking

None.
