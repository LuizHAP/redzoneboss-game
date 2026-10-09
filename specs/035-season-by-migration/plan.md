# Implementation Plan: Current Season by Migration, No Local Seed

**Branch**: `lpansarini/red-35-temporada-atual-por-migration-e-fim-do-seed-local` | **Date**:
2026-10-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/035-season-by-migration/spec.md`

## Summary

The 2026 season, its 32 standings rows and its 256 games move from the local seeder into a
migration, built once from the game's own schedule rules with a fixed seed, like the reference
data. The seeder, `yarn db:seed` and the four invented past seasons go away, the local reset is the
platform reset alone, and the test harness gets the season from the migrations.

## Technical Context

**Language/Version**: TypeScript 5 on Node 24.18; SQL (Postgres 17)

**Primary Dependencies**: Drizzle ORM (table metadata for the insert builder), tsx, the existing
schedule helpers and `createRandomGenerator`

**Storage**: Supabase Postgres (local and real project); PGlite in tests

**Testing**: Vitest in the backend workspace; the CI's from-zero check also applies the migration

**Target Platform**: the backend workspace and `supabase/migrations`

**Project Type**: data migration plus removal of a local tool

**Performance Goals**: none beyond today's reset time

**Constraints**:

- the export must be byte-identical for the same seed (SC-005), so `TZ=UTC` and no clock values;
- an applied migration is never edited (constitution V);
- tests keep their assertions (constitution II).

**Scale/Scope**: 1 season, 32 standings rows, 256 games; about 10 files removed

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                                 | Result |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear   | Spec from RED-35 with the issue verbatim; Linear's branch name; every planned file maps to an FR                      | Pass   |
| II. Tested Rules             | The builder's output (counts, determinism, each team's 16 games) is tested first; the full suite runs on the new data | Pass   |
| III. Code Organization       | New `db/currentSeason/` folder in camelCase, one responsibility per file, no barrel added                             | Pass   |
| IV. Deterministic simulation | The schedule is fixed by a seed; the engine does not change                                                           | Pass   |
| V. Isolated environments     | Data reaches the real project only through the migration on push to main                                              | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `tsc`, `yarn lint`, `yarn prettier --check .`                                 | Pass   |

Post-design re-check: no new dependency, no schema change. Still passes.

## Project Structure

### Documentation (this feature)

```text
specs/035-season-by-migration/
├── plan.md        # This file
├── research.md    # R1–R6
├── data-model.md  # The season, standings and games the migration writes
├── quickstart.md  # Validation steps
└── tasks.md       # /speckit-tasks
```

### Source Code (repository root)

```text
packages/backend/
├── package.json                                  # + db:current-season, − db:seed (FR-002, FR-004)
└── src/
    ├── db/
    │   ├── currentSeason/
    │   │   ├── buildCurrentSeasonSql.ts          # season, standings, seeded schedule (FR-001, FR-002)
    │   │   ├── buildCurrentSeasonSql.test.ts
    │   │   └── exportCurrentSeason.ts            # writes <timestamp>_current_season.sql (FR-002)
    │   ├── localAccount/
    │   │   ├── createLocalAccount.ts             # the account from the local settings (FR-008)
    │   │   ├── createLocalAccount.test.ts
    │   │   ├── setUpLocalAccount.ts              # db:local-account, run by db:reset (FR-008)
    │   │   └── types.ts
    │   ├── referenceData/
    │   │   ├── insertStatement.ts                # moved out of buildReferenceDataSql.ts (R3)
    │   │   └── buildReferenceDataSql.ts          # imports it
    │   ├── db.ts                                 # − seeds re-export (FR-004)
    │   ├── seed.ts                               # removed (FR-004)
    │   └── seeds/                                # seeder files removed; data/players, stadiums, teams stay
    └── tests/testDatabase.ts                     # no seeder; seed:false deletes the season (FR-005)
supabase/migrations/<timestamp>_current_season.sql # generated (FR-001)
package.json                                      # db:reset = supabase db reset + db:local-account; − db:seed (FR-004, FR-008)
.env.example                                      # LOCAL_ACCOUNT_EMAIL, LOCAL_ACCOUNT_PASSWORD (FR-008)
README.md, CLAUDE.md, docs/DATABASE_MIGRATIONS.md  # no seed step (FR-007)
docs/RUNNING_PROJECT_GUIDELINES.md, docs/OVR_SYSTEM_IMPLEMENTATION.md  # no seed step (FR-007)
```

**Structure Decision**: the builder sits next to the reference data builder it mirrors. The
seeder's data files that the reference data still reads stay where they are; moving them would be
an unrelated refactor.

**Local account (FR-008, added 2026-10-09 at the user's request)**: the reset calls a script that
creates the account through the local Supabase's admin API, with the service role key, behind
`assertLocalServices`, so it cannot reach the real project. A migration or `supabase/seed.sql`
was rejected: a migration would carry the account and its password to the real project, and both
would put the developer's email and password in the repository.

## Complexity Tracking

No violations.
