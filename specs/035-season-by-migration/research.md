# Research: Current Season by Migration, No Local Seed

Checked on 2026-10-08 against `main` at `040802b`.

## R1. What the seed creates today

- **Decision**: the migration carries only the 2026 season, its 32 standings rows at zero and its
  256 games. The four past seasons and their random standings are dropped (spec FR-003).
- **Findings** (`packages/backend/src/db/seeds`):
  - `data/seasons.ts` builds seasons from the machine's clock, `currentYear - 4` to `currentYear`.
    The past ones are `completed`, at week 18, with random wins and points. The current one is
    `regular`, at week 1, from `<year>-09-07` to `<year+1>-02-09`, 18 weeks.
  - `generateTeamStats(seasonId, false)` gives the current season one row per team at zero, which
    `recordGameResult` increments as games finish.
  - `seedCurrentSeasonSchedule.ts` runs `ScheduleGeneratorService` on the current season, with its
    start date: 256 games.

## R2. A schedule that comes out the same every time

- **Decision**: `buildCurrentSeasonSql` calls `groupTeamsByDivision` and `createNFLSchedule`
  directly on the reference teams (`data/teams.ts`). While it runs, `Math.random` is replaced by
  `createRandomGenerator(CURRENT_SEASON_SEED)`, the same technique the reference data uses for
  players. The game ids are then replaced in schedule order with UUIDs drawn from that generator,
  and `createdAt` and `updatedAt` are left to the database.
- **Findings** (`services/scheduleGenerator/scheduleHelper.ts`):
  - `createNFLSchedule` is pure and returns the rows `createMany` would insert;
  - its only randomness is a Fisher-Yates `shuffleArray` on `Math.random`;
  - ids come from `uuidv4()`, which reads the crypto source, not `Math.random`, so they must be
    replaced;
  - `scheduledDate` is the start date plus whole weeks, computed in local time, then
    `toISOString()`.
- **Consequence**: the export runs with `TZ=UTC`, so the dates do not depend on the machine.
  UUID-shaped ids keep games from the migration looking like games the app creates later.
- **Alternatives considered**: readable ids such as `season-2026-week-01-game-01`, rejected because
  every game the app creates has a UUID; running the real service against a test database and
  reading the rows back, rejected because it is slower and still needs the same overrides.

## R3. Reusing the reference data exporter

- **Decision**: move the private `insertStatement` of `buildReferenceDataSql.ts` to its own file,
  `db/referenceData/insertStatement.ts`, and use it from both builders. The export script and the
  file naming follow `exportReferenceData.ts`: `<UTC timestamp>_current_season.sql`, written once,
  never overwritten.

## R4. The test harness

- **Decision**: `initTestDatabase` stops calling the seeder. Its `seed` option now means "keep the
  migrations' season": when it is false, the harness deletes `games`, `team_stats` and `seasons`,
  as it already deletes teams, stadiums and players unless `referenceData` is set.
- **Findings**:
  - the 7 suites that use invented ids (`season-2024`, `season-2025`) all ask for
    `seed: false` and insert their own seasons, so they do not depend on the seed (FR-006 needs no
    rewrite there);
  - the 41 suites on the default database read the current season and its games, never a past
    one.
- **Consequence**: the background-game suites seed each game's random generator from the game id.
  Fixed ids make those games the same on every run, so the flakiness noted in earlier work turns
  into a fixed outcome that the full suite run confirms.

## R5. What goes away

- `db/seeds/run-seed.ts`, `seeder.ts`, `seeder.test.ts`, `seeds.ts`, `seedCurrentSeasonSchedule.ts`,
  `data/seasons.ts`, `data/seasons.test.ts`, `data/data.ts` and `db/seed.ts`.
- The `export * from './seeds/seeds'` line of `db/db.ts`, whose only importer takes
  `getDatabase` from it.
- The `db:seed` scripts in both `package.json` files. The root `db:reset` becomes
  `supabase db reset`.
- `data/players.ts`, `data/stadiums.ts` and `data/teams.ts` stay: the reference data and the new
  builder read them.

## R6. The real project

- Its `seasons`, `team_stats` and `games` tables are empty: RED-5's migration created them on
  2026-10-08, and no game server runs against the real project (RED-18). The migration inserts
  plainly, with `ON CONFLICT DO NOTHING` like the reference data.
- SC-002 is checked by comparing a fingerprint of the games, `md5` of their ids, weeks and teams in
  order, between a local reset and the real project (quickstart).
