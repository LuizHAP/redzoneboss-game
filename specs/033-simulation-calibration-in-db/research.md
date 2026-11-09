# Research: Simulation calibration in the database

## What the code does today

- `packages/shared/src/constants/nfl.constants.ts` (512 lines) exports 21 groups (23 once RED-79 merged) of `as const` objects
  (115 or so numbers, two keyed tables). It is imported directly by 33 files: the engine's play
  generator, yardage, punt, kickoff, timeouts and game state, the league's live and background
  simulation, and one file of the website's game code.
- The engine takes a seeded random generator and rosters; it has no database access (constitution IV,
  `CLAUDE.md`). Games are made by `createMatchEngineInstance` (instant games, `simulateInstantGame.ts`)
  and by `createPlayGenerator` in the background and live simulation
  (`backgroundGameSimulationFacade.ts`, two places).
- The league rules are the precedent for data that moved to the database: `league_rules`, one
  row, read through a repository that throws when the row is missing ("a rule must never fall back to
  a constant"). Calibration differs on purpose: it has a default in code, and FR-007 and FR-008 say a
  broken or missing calibration plays with the default.

## Decisions

### 1. Which constants move

- **Decision:** 20 groups move: `NFL_SCORING`, `NFL_YARDAGE`, `PASS_COMPLETION_RATES`,
  `PASS_YARDAGE_RANGES`, `RUN_YARDAGE_DISTRIBUTION`, `BIG_PLAY_SETTINGS`, `SCRAMBLE`, `TWO_POINT`,
  `FIELD_GOAL`, `PUNTING`, `KICKOFF`, `TURNOVER_RATES`, `SACK_SETTINGS`, `PLAY_TIMING`, `RED_ZONE`,
  `FUMBLES`, `RETURN_TOUCHDOWN`, `FOURTH_DOWN`. Three stay in code because they are rules of the
  sport, not tuning: `OVERTIME`, `TIMEOUTS` and `GAME_TIMING` (periods, lengths, counts).
- **Rationale:** the group is the unit the owner thinks in ("the fumble rates"), and the issue's own
  list (points per game, yards per play, completion rates, run distribution) is these groups. A group
  that mixes a rule with a rate (`FIELD_GOAL.MAX_ATTEMPT_DISTANCE`) moves whole; splitting a group is
  more churn than it saves.
- **The owner sees this list before it is built**, as the spec promises: it is the first thing the
  report says.

### 2. Storage

- **Decision:** a table `simulation_calibration` with one row per group: `group_key text primary key`,
  `values jsonb not null`, `updated_at text`. 20 rows, each `values` holding the group exactly as the
  constants object has it (same keys, same nesting).
- **Rationale:** the groups are nested objects and two keyed tables, which do not fit columns; a row
  per group lets the owner edit one group in Supabase Studio and lets one bad group fall back alone.
  The shape equals the code's, so nothing is translated but the keyed tables' numeric keys, which
  JSON turns into strings.
- **Alternatives rejected:** one column per number (115 columns, a migration for every new constant);
  one row with the whole calibration as one JSON (one typo falls the whole calibration back to the
  default, and Studio edits a 4 KB blob).

### 3. How a game gets the calibration

- **Decision:** a `Calibration` type (the 20 groups, read-only) and `DEFAULT_CALIBRATION` in
  `packages/shared`, built from today's constants. The caller loads a calibration once, when the game
  starts, and hands it to the engine as an option: `createMatchEngineInstance(..., { calibration })`
  and `createPlayGenerator(rng, ovrModifier, calibration)`, both defaulting to the default. Every
  engine function that imported a group takes it from the calibration it was given, down from those two
  entry points.
- **Rationale:** the engine stays pure and deterministic (same seed and same calibration, same game),
  a game keeps one calibration for its whole life because it holds the object it started with, and a
  test that passes nothing gets the default. A module-wide "current calibration" would be shared by
  the games the server steps at the same time and would break FR-003.
- **Cost:** about 25 engine files change a signature. The compiler finds every one: removing the
  import of a moved group from `nfl.constants.ts` fails the build where it is still read. The 33
  imports are the checklist.
- **Alternatives rejected:** a global setter (concurrent games, hidden state, test leaks);
  `AsyncLocalStorage` (the live game is stepped from timers, so each tick would have to re-enter it,
  and the replay is browser code).

### 4. Loading, validation and fallback

- **Decision:** `loadSimulationCalibration` in `packages/league/src/services/calibration/` reads the 20
  rows in one query, reads each `values` against the shape of its group's default (`conformCalibrationGroup`: the same
  keys and nesting, every number finite, a number that is a probability today still between 0 and 1,
  every other number within +-1000; a table keyed by lead may have any whole-number keys), and returns the calibration plus a list of the groups that fell
  back. A missing row, an invalid row or a failed read uses that group's default. Each fallback is
  logged with `console.error` and the group name and, once RED-101's error tracking is merged, reaches
  PostHog through it.
- **Rationale:** FR-007 and FR-008 (never stop a game from starting, make the problem visible). A
  per-group fallback keeps a typo in one group from discarding the others the owner tuned.
- **Where it loads:** at the start of each game, once: the instant game (`simulateInstantGame.ts`),
  and the background and live worker when it is created (both `createPlayGenerator` calls). A game
  already running keeps its object.

### 5. The migration and the old release

- **Decision:** one migration creates `simulation_calibration` and inserts the 20 rows with today's
  values. The SQL is written by a script from `DEFAULT_CALIBRATION` (like `yarn db:reference-data`
  does for teams), so the code stays the single source and no number is copied by hand.
- **Old release:** it ignores the new table and plays with its built-in constants, so it keeps working
  until the deploy (constitution V, `docs/DATABASE_MIGRATIONS.md`). Nothing it reads changes.
- **Equality test:** a test builds the database from the migrations, reads the 20 rows, and fails if
  any differs from `DEFAULT_CALIBRATION` (FR-006).

### 6. Proving nothing moved

- **Decision:** the seeded games the suite already pins are the proof: `seededLiveGame.week.json`
  (the live game snapshot, which RED-79 regenerates once), the instant game and whole-game checks, and
  the realism bands. They must pass unchanged on a calibration read from the database. A new test
  also changes one rate in the database, plays a large seeded sample and checks the statistic moved
  the right way (FR-004, SC-002), and one that changes it mid-game and checks the game kept its value
  (FR-003, SC-003).
- **Order with RED-79 (settled):** RED-79 merged first (#90). Its constants `PASS_SIDE` and
  `RETURN_YARDS` joined the calibration here as two more groups (20 in all), and `FIELD_GOAL.BLOCK_RATE`
  rides in `FIELD_GOAL`. This branch's data migration had not reached main, so it was regenerated with
  the 20 groups instead of adding a second one. The live snapshot RED-79 regenerated passes unchanged.

### 7. The replay's use of a constant

- One file of the website's game code imports a group. The browser has no database and plays no
  simulation of its own, so it keeps reading the default from `packages/shared`; if that group is a
  value the server decides, the plan's first task checks which and moves it onto what the server
  sends.

## Found while building

- **Seven groups are not read by the engine today**: `NFL_SCORING`, `NFL_YARDAGE`, `PUNTING`,
  `KICKOFF`, `TURNOVER_RATES`, `SACK_SETTINGS` and `RED_ZONE` are reference numbers or unused
  constants; the engine's rates for those behaviors are literals in the code (the field goal base
  probabilities, the kickoff and punt distances, the sack rate). They are in the database like the
  rest, so the owner finds them, but changing them moves nothing yet. The league reads two
  (`NFL_SCORING.EXTRA_POINT_SUCCESS_RATE` and `TWO_POINT_SUCCESS_RATE` in the fallback paths).
  Turning those literals into calibration numbers is a recalibration against the NFL data and
  changes results, so it is a later issue, not this move.
- **`PASS_COMPLETION_RATES` was never read either**: `calculatePassCompletionProbability` uses its
  own base rates (0.71, 0.56, 0.33), not the group's (0.72, 0.58, 0.42). To keep every seeded game
  unchanged and still let the group act, the base rate moves by how far the group's value sits from
  its default. At the default the result is identical; a changed group shifts completions.
- **The browser keeps the default**: `executePlayAsync.ts` offers a field goal up to
  `FIELD_GOAL.MAX_ATTEMPT_DISTANCE`, read from the default. If the owner changes that number, the
  server (which reads the database) turns a kick the screen still offers into the play caller's call.
- **A live game keeps its calibration with its rosters**: the live game's situation lives in
  `live_games` between requests, so the worker is rebuilt on every request. The calibration is stored
  with the opening kickoff's rosters (`live_games.rosters`, no schema change) and read back with
  them. A game begun before this release has none stored and plays the default, which are the
  numbers it was already playing.
- **The week's other games share one read**: the opening kickoff prepares 15 games; reading the
  table per game cost 16 statements and broke the statement budget of `kickoffQueries.test.ts`.
