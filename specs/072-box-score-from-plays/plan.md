# Implementation Plan: A Finished Game's Box Score Counts First Downs, Third Downs, Time of Possession and Possessions

**Branch**: `lpansarini/red-72-box-score-de-jogo-terminado-guarda-0-em-first-downs-posses-3` |
**Date**: 2026-10-15 | **Spec**: [spec.md](spec.md)

## Summary

Games played snap by snap are closed by `finalizeGame`, whose box score left first downs, third
downs, time of possession and possessions at 0. The plan derives them from the saved plays with the
worker's own rules (research D2), keeps time of possession to the clock that ran (D3, D4), and checks
it over 16 whole games against the worker's in-memory count, plus one test per rule (D6).

## Technical Context

**Language/Version**: TypeScript 5, Node 22 (backend)

**Primary Dependencies**: none new

**Storage**: `team_game_stats` (no schema change), read from `plays`

**Testing**: Vitest on PGlite (the backend's test database), whole games through
`backgroundGameSimulation.finishLiveGame`

**Target Platform**: the Express backend

**Project Type**: web app (backend workspace only)

**Performance Goals**: none; one pass over a game's ~150 plays at finalization

**Constraints**:

- never start dev servers without the owner's ask;
- minimal comments;
- services stay under 150 lines: the derivation is its own module.

**Scale/Scope**: one new 82-line module and its test, a few lines in the box score calculator, one
whole-game integration test

## Constitution Check

| Principle                  | Status                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear | Pass: RED-72 verbatim; the owner's answers recorded.                                    |
| II. Tested rules           | Pass: a whole-game check fails on today's zeros; each rule has a test that fails alone. |
| III. Code organization     | Pass: a camelCase module next to its caller; the calculator stays at 122 lines.         |
| IV. Server-authoritative   | Pass: the box score comes from the server's saved plays.                                |
| V. Isolated environments   | Pass: no migration, no data change.                                                     |

Re-checked after design: no change.

## Project Structure

```text
specs/072-box-score-from-plays/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md

packages/backend/src/services/stats/
├── driveStatsFromPlays.ts            # D2–D5: the four numbers from the plays
├── driveStatsFromPlays.test.ts       # D6: one test per rule
└── teamGameStatsCalculator.ts        # D2: merges them into the box score

packages/backend/src/services/gameFinalization/
└── boxScoreMatchesGame.integration.test.ts   # D6: 16 whole games against the worker
```

## Complexity Tracking

None.
