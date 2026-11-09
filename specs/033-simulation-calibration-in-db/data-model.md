# Data Model: Simulation calibration in the database

## Table `simulation_calibration`

| Column       | Type    | Notes                                                                  |
| ------------ | ------- | ---------------------------------------------------------------------- |
| `group_key`  | `text`  | primary key; one of the 20 group names, in the constants' own spelling |
| `values`     | `jsonb` | not null; the group as the constants object has it                     |
| `updated_at` | `text`  | `now()::text`, like the other tables                                   |

- 20 rows, inserted by the migration from `DEFAULT_CALIBRATION`.
- A check keeps `values` an object (`jsonb_typeof(values) = 'object'`); ranges are checked by the
  loader, not by the table, so the owner can edit in Studio and a bad edit still never starts a game
  with a bad number.
- Row-level security follows `docs/DATABASE_MIGRATIONS.md` and the other game tables: the plan's first
  task reads that rule and copies it; players get no access, the site's server reads the table.

## Types (`packages/shared`)

- `CalibrationGroupKey`: the 20 names.
- `Calibration`: `{ [K in CalibrationGroupKey]: Readonly<…> }`, each group's type being the type of
  today's constant (`typeof NFL_SCORING`, and so on, widened from literals to numbers).
- `DEFAULT_CALIBRATION`: built from the 20 constants, frozen.
- `conformCalibrationGroup(shape, stored)`: reads a stored group against the default's shape: the
  same keys and nesting, finite numbers, a probability stays between 0 and 1, anything else within
  +-1000.
- `LoadedCalibration`: `{ calibration: Calibration; fellBack: CalibrationGroupKey[] }`.

## Keyed tables

`TWO_POINT.LATE` and `TWO_POINT.EARLY` are tables keyed by a lead (`-16` to `15`). JSON stores the keys
as strings; the schema accepts whole-number strings and the loader turns them back into numbers.

## State

A game holds one `Calibration` from its first play to its last. The database is read once at its
start; a later change reaches only games that start after it.
