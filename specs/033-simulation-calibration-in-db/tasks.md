---
description: 'Tasks for RED-33: the simulation calibration in the database'
---

# Tasks: Simulation calibration in the database

**Input**: `specs/033-simulation-calibration-in-db/` (spec.md, plan.md, research.md, data-model.md, contracts/calibration.md, quickstart.md)

**Tests**: required (constitution II): the loader, the fallbacks, the equality of default and migration, the per-game calibration and the guards that keep moved groups out of the engine and the league.

## Phase 1: The calibration itself

- [x] T001 Add `Calibration`, `CalibrationGroupKey`, `CALIBRATION_GROUP_KEYS` and `LoadedCalibration` in `packages/shared/src/types/calibration.ts`, and `DEFAULT_CALIBRATION` in `packages/shared/src/constants/defaultCalibration.ts` (the 20 groups; `OVERTIME`, `TIMEOUTS` and `GAME_TIMING` stay in code)
- [x] T002 Add `conformCalibrationGroup` in `packages/shared/src/utils/conformCalibrationGroup.ts`: the stored group against the default's shape, finite numbers, probabilities in 0..1, keyed tables by lead
- [x] T003 Add the table `simulation_calibration` in `packages/database/src/schema/simulationCalibration.ts` (RLS on, `values` an object) and its migration with `yarn db:generate`
- [x] T004 Add `yarn db:calibration` (`packages/tools/src/db/calibration/`) and write the data migration with the 20 rows from the default; test that the migrated rows equal `DEFAULT_CALIBRATION`, that the export never overwrites a tuned row, and that a non-object value is refused

## Phase 2: The engine takes the calibration (US1, US2)

- [x] T005 Thread `calibration` through `packages/engine/src` (done by the engine agent): `createMatchEngineInstance` and `MatchEngine` take `options.calibration`, `createPlayGenerator(rng, ovrModifier, calibration)`, every moved group is read from it, defaults to `DEFAULT_CALIBRATION`
- [x] T006 Guard test in the engine: no source file imports a moved group from `nfl.constants`
- [x] T007 Engine test: an explicit default calibration plays the same games as none; a changed calibration changes the games; two engines with different calibrations interleaved do not affect each other

## Phase 3: The league loads it once per game (US1, US2)

- [x] T008 `loadSimulationCalibration` in `packages/league/src/services/calibration/`: one read, each group against its default's shape, a missing, wrong or failed read plays the default and is reported
- [x] T009 Load it once when the live and background worker is built (`worker.calibration`, kept for all its plays, reused by `seedForChange`) and when an instant game starts; the league's four own reads of a moved group use it (`calibrationOfWorker`)
- [x] T010 League tests: the migrated rows read back as the default; a changed value is read; a bad group falls back alone and is reported; a missing row and a failed read fall back; one read of the table
- [x] T011 Guard test in the league: no source file imports a moved group from `nfl.constants`
- [x] T012 Game tests: a value changed in the database changes the next instant games; a live game keeps the calibration it started with, stored with its rosters, and the next game starts with the new one; a broken group never stops a game; the week's games share one read

## Phase 4: Polish

- [x] T013 The seeded games the suite pins pass unchanged (`seededLiveGame.week.json`, the instant game and whole-game checks), and the whole suite passes with a changed database
- [x] T014 Mutation checks: revert each production change and see its test fail
- [x] T015 Measurement (constitution VI): None, nothing to add
- [ ] T016 `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test`, push, `yarn ci:local <head>`, open the PR "RED-33: Levar a calibragem da simulação para o banco" only after it is green
- [ ] T017 After the merge, record the PR, the merge commit and the checks here, then `/finish-issue RED-33`
