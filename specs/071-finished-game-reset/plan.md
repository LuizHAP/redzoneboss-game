# Implementation Plan: A Finished Game Stays Finished, and a Reset Game Starts Clean

**Branch**: `lpansarini/red-71-reabrir-um-jogo-ao-vivo-terminado-conta-o-resultado-duas` |
**Date**: 2026-10-13 | **Spec**: [spec.md](spec.md)

## Summary

The game page restarts any game it opens that isn't scheduled. On a finished game, the restart
leaves its result counted, and the server keeps the old game in memory, so the page gets stuck on
"Game Final". The server will refuse to restart a finished game, and a restart will make it forget
the live game (research D1, D2). The page of a finished game will open on the "Game Final" summary,
with the stored score and box score, and its button will go back to the Central (D3–D5).

## Technical Context

**Language/Version**: TypeScript 5; Node (Express backend), React 19 / Next (the game under
`/play`)

**Primary Dependencies**: none new

**Storage**: Supabase Postgres; reads `team_game_stats` and `plays`, no schema change, no migration

**Testing**: Vitest; backend integration on PGlite (`initTestDatabase`) with supertest; website
hooks and components with Testing Library

**Target Platform**: browser game and its REST backend

**Project Type**: web app (backend + website workspaces)

**Performance Goals**: none

**Constraints**:

- never start dev servers;
- minimal comments;
- services ≤150 lines and components ≤200;
- don't grow the 1,794-line `scheduleController.ts`, the 59 KB facade or the 917-line
  `useGameEngine.ts` beyond a call or a branch.

**Scale/Scope**: one route made safe, one live game cleanup, one read for the box score, and the
page's load for a finished game

## Constitution Check

| Principle                  | Status                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-71, issue verbatim, the owner's decision and answers recorded.                                         |
| II. Tested rules           | Pass: every fix has a test shown failing without it (D6).                                                        |
| III. Code organization     | Pass: new logic goes into small new files; oversized files get only a call.                                      |
| IV. Server-authoritative   | Pass: the server decides whether a game can restart; the page shows the stored result and invents nothing.       |
| V. Isolated environments   | Pass: no schema or data change. The local data already affected stays as it is (the owner's call, out of scope). |

## Project Structure

```text
specs/071-finished-game-reset/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md
└── contracts/gameRestartAndDetails.md

packages/backend/src/
├── services/gameReset/restartGame.ts (+ test)           # D1: refuses a finished game, under the game lock
├── services/gameBoxScore/loadGameBoxScore.ts (+ test)   # D3: stored box score + punts from plays
├── services/backgroundGameSimulation/
│   ├── backgroundGameSimulationFacade.ts                # D2: forgetLiveGame → liveGameService.cleanup
│   ├── backgroundGameSimulation.ts                      # D2: the proxy exposes it
│   └── __tests__/restartLiveGame.integration.test.ts    # D6 (a), (b)
├── controllers/scheduleController/scheduleController.ts # resetGame calls restartGame; 409 for a finished game
└── controllers/gamesController/gamesController.ts       # details carry boxScore

packages/website/game/
├── lib/gamePlay/engineActions.ts (+ test)               # D4: no restart for a finished game; reads details
├── lib/gamePlay/finishedGame.ts (+ test)                # D4: game_over state and stats from the box score
├── lib/gamePlay/useGameEngine.ts                        # D4: one branch for a finished game
├── hooks/useLiveGameBroadcast/usePostGameAdvance.ts (+ test) # D5: back to the Central, no advance
└── components/liveGameUi/gameFinalModal/gameFinalModal.tsx (+ test) # D5: "Back to Central"
```

No new entities, so no `data-model.md`. The two server answers that change are in
`contracts/gameRestartAndDetails.md`.

## Complexity Tracking

None.
