# Implementation Plan: Simulation calibration in the database

**Branch**: `lpansarini/red-33-levar-a-calibragem-da-simulacao-para-o` | **Date**: 2026-11-08 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/033-simulation-calibration-in-db/spec.md`

## Summary

The tuning numbers of the simulation move from `nfl.constants.ts` into a table with one row per
group, delivered by a migration written from the constants. A game loads them once when it starts
and hands them to the engine as an option; the engine reads only what it was handed, so a seed and a
calibration still make one game, and a game keeps its numbers to the end. The default stays in code for
tests and as the fallback. Decisions and what was rejected: [research.md](research.md).

**The groups that move (20)**: `NFL_SCORING`, `NFL_YARDAGE`, `PASS_COMPLETION_RATES`,
`PASS_YARDAGE_RANGES`, `RUN_YARDAGE_DISTRIBUTION`, `BIG_PLAY_SETTINGS`, `SCRAMBLE`, `TWO_POINT`,
`FIELD_GOAL`, `PUNTING`, `KICKOFF`, `TURNOVER_RATES`, `SACK_SETTINGS`, `PLAY_TIMING`, `RED_ZONE`,
`FUMBLES`, `RETURN_TOUCHDOWN`, `FOURTH_DOWN`.

**The groups that stay in code (3)**, as rules of the sport: `OVERTIME`, `TIMEOUTS`, `GAME_TIMING`.

## Technical Context

**Language/Version**: TypeScript (Node 22)

**Primary Dependencies**: Drizzle ORM and drizzle-kit (schema and migration), Vitest with PGlite; no
new package

**Storage**: Postgres (Supabase), a new table `simulation_calibration`

**Testing**: Vitest. The engine and league suites; PGlite built from the migrations for the loader and
the equality test

**Target Platform**: the site's server (live, background and instant simulation); the engine is pure

**Project Type**: monorepo packages `shared`, `database`, `engine`, `league`, `tools`

**Performance Goals**: one database read per game start, none per play

**Constraints**: same seed and same calibration give the same game; the engine has no database access;
the migration adds a table and changes nothing the previous release reads; tests run on the default

**Scale/Scope**: 20 groups, about 115 numbers, 33 importing files (about 25 change a signature), one
migration

## Constitution Check

- **I. Spec-driven from Linear**: the spec holds the original issue. Pass.
- **II. Tested rules**: the rules here are the loader's, the fallback's and the equality of default
  and migration, each with a test; the simulation's bands are not changed and keep passing on the
  default. Pass.
- **III. Code organization**: new code in named files under camelCase folders, types separate, no
  barrels, files under the limits (the calibration types and schemas split by concern). Pass.
- **IV. Server-authoritative, deterministic**: the server loads and the engine takes it as an input,
  seeded as before. Pass.
- **V. Isolated environments and versioned data**: the numbers arrive by migration generated from the
  code; the migration only adds a table and rows, so the running release is untouched. Pass.
- **VI. Measured features**: Measurement is None, with its reason. Pass.

No violation, so no Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/033-simulation-calibration-in-db/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/calibration.md
├── checklists/requirements.md
└── tasks.md             # by /speckit-tasks
```

### Source Code (repository root)

```text
packages/shared/src/
├── constants/nfl.constants.ts               # stays: the default values, and the 3 rule groups
├── constants/defaultCalibration.ts          # DEFAULT_CALIBRATION, built from the constants
├── types/calibration.ts                     # Calibration, CalibrationGroupKey, LoadedCalibration
└── utils/conformCalibrationGroup.ts         # reads a stored group against the default's shape

packages/database/src/schema/simulationCalibration.ts   # the table
supabase/migrations/<timestamp>_simulation_calibration.sql   # the table and the 20 rows

packages/tools/src/db/calibration/              # `yarn db:calibration` writes the rows from DEFAULT_CALIBRATION

packages/engine/src/                         # ~25 files take `calibration` instead of importing a group
├── matchEngine/matchEngine.ts               # option `calibration`
├── playGenerator/playGenerator.ts           # parameter `calibration`, passed down
├── playGenerator/{passPlay,runPlay,screen,qbSneak,fumbles,turnoverReturn,specialTeams,playCalling}/
├── yardage/, punt/, kickoff/, randomGenerator.ts
└── (the compiler lists the rest: remove a moved group's import and it fails where it is read)

packages/league/src/services/
├── calibration/loadSimulationCalibration.ts # one read, validation, fallback, log
├── instantGame/simulateInstantGame.ts       # loads once, passes to the engine
└── backgroundGameSimulation/                # loads once when a worker is created (2 places)

packages/website/game/lib/gamePlay/          # one file reads a group: keep the default or use what the server sends
```

**Structure Decision**: the calibration type and the default live in `packages/shared` because the
engine, the league and the tests all need them; the loader lives in `packages/league`, the only layer
with the database; the engine takes the object and never the loader.

## Phases

- **Phase 0**: [research.md](research.md).
- **Phase 1**: [data-model.md](data-model.md), [contracts/calibration.md](contracts/calibration.md),
  [quickstart.md](quickstart.md).
- **Re-check after design**: unchanged, all pass.
