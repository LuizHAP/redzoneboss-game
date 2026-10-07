# Implementation Plan: Game Data on Supabase Postgres

**Branch**: `lpansarini/red-5-trocar-o-sqlite-pelo-postgres-do-supabase-local` | **Date**: 2026-10-06 |
**Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-supabase-postgres/spec.md`

## Summary

The game moves its data from a local SQLite file to the Supabase Postgres database, and keeps the
current Express server. Developers run a local Supabase on their own ports, reset it from versioned
migrations and play exactly as today. A dev guard keeps them away from the real project.

The migrations carry:

- the schema;
- the reference data, a fixed-seed export of today's teams, stadiums and 1,792 players;
- the league rules, which the roster, cap and playoff services now read from the database.

Tests run on PGlite built from the same migrations, so `yarn test` needs no Docker.

Because every database call now takes real time, the plan adds:

- a per-game lock;
- an idempotent finalization;
- transactions around the multi-write operations.

Game tables get RLS with no policies, so the public data API exposes nothing.

The NestJS API, per-user policies, CI migrations and token auth are separate issues: RED-27, RED-7,
RED-28 to RED-32, and RED-6.

## Technical Context

**Language/Version**: TypeScript 5.x on Node ≥ 24.18 (Yarn 4 workspaces)

**Primary Dependencies**:

- Express 4;
- `drizzle-orm` 0.36.4 (`pg-core`, `postgres-js`, `pglite`) and `drizzle-kit` 0.28.1;
- `postgres` (new), and `@electric-sql/pglite` (new, dev only);
- Supabase CLI 2.117 (developer tool).
- Removed: `better-sqlite3`.

**Storage**: Supabase Postgres 17. Local: `supabase start` (ports 544xx). Tests: PGlite in memory.

**Testing**: Vitest in every workspace. Backend db tests use PGlite plus the local fixtures seeder.
The pre-push hook runs `yarn test`.

**Target Platform**: local development (macOS); the browser at `localhost:5173`; Electron in
development only.

**Project Type**: web application (Yarn monorepo: `packages/frontend`, `packages/backend`,
`packages/shared`).

**Performance Goals**: a local reset under 2 minutes, and fresh clone to playing under 15 minutes
(SC-001, SC-002). Gameplay timing stays as today.

**Constraints**:

- Behavior parity on every screen and route.
- Deterministic simulation.
- No access to the real project from a developer machine.
- Applied migrations are never edited.

**Scale/Scope**:

- About 18 files with SQLite-specific code, 10 schema files and 41 test files touched.
- About 20 docs and configs updated.
- 1,792 players in reference data.

## Constitution Check

_GATE: checked before Phase 0 and again after Phase 1._

| Principle                                | How the plan complies                                                                                                                                                                                                                                                                  | Status |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-driven from Linear               | Spec `specs/005-supabase-postgres` records RED-5 verbatim. Scope additions (league rules, RLS, concurrency) were made by the user during planning and amended into the spec before planning (FR-021 to FR-024). Every task maps to an FR.                                              | Pass   |
| II. Tested rules                         | Each changed rule gets a test that fails first: the concurrency guards (R9), the league rules read from the DB (R16), the NULL ordering (R10), the play order (R8) and the RLS check (R15). Statistical tests keep their NFL bands. The full suite runs per workspace; no hook bypass. | Pass   |
| III. Code organization                   | New files in `packages/backend` follow the STYLE_GUIDE (camelCase, no index, size limits). The kebab-case convention decided for the NestJS package does not apply here.                                                                                                               | Pass   |
| IV. Server-authoritative, deterministic  | The simulation is untouched. The per-game lock and the idempotent finalization strengthen "the client never invents plays". The reference data uses a fixed seed.                                                                                                                      | Pass   |
| V. Isolated environments, versioned data | Local Supabase only, plus the dev guard. Migrations live in `supabase/migrations` and are never edited. Reaching the real project is RED-6. The constitution's "Transition" note is removed when this lands (PATCH amendment).                                                         | Pass   |
| Quality gates                            | `yarn test`, `yarn typecheck`, `npx tsc --noEmit -p .` in frontend, `yarn lint` and the prettier check, plus quickstart steps 1 to 10 recorded in the PR.                                                                                                                              | Pass   |

Post-design re-check: the Phase 1 artifacts introduce no violation. No Complexity Tracking entries.

## Project Structure

### Documentation (this feature)

```text
specs/005-supabase-postgres/
├── spec.md
├── plan.md                         # this file
├── research.md                     # R1–R16 decisions
├── data-model.md                   # type changes + league_rules
├── quickstart.md                   # validation steps 1–10
├── contracts/
│   └── developer-environment.md    # commands, settings, dev guard, data API exposure
├── checklists/requirements.md
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
supabase/                                   # new
├── config.toml                             # ports 544xx, site_url localhost:5173, seed off
└── migrations/
    ├── <ts>_initial_schema.sql             # drizzle-kit generate
    ├── <ts>_reference_data.sql             # exportReferenceData (fixed seed)
    └── <ts>_league_rules.sql

packages/backend/
├── drizzle.config.ts                       # postgresql, out ../../supabase/migrations, prefix supabase
├── package.json                            # postgres, @electric-sql/pglite; scripts per contract
└── src/
    ├── server.ts                           # loadEnvironment first; assertLocalServices before initDatabase
    ├── config/                             # new
    │   ├── loadEnvironment.ts
    │   └── assertLocalServices.ts
    ├── db/
    │   ├── connection.ts                   # postgres-js / injected PGlite; async closeDatabase
    │   ├── schema/*.ts                     # pg-core, enableRLS, CHECKs, plays.sequence, uniques
    │   ├── schema/leagueRules.ts           # new
    │   ├── referenceData/exportReferenceData.ts   # new
    │   ├── seeds/seeder.ts                 # becomes seedLocalFixtures (seasons, stats, schedule)
    │   ├── seeds/run-seed.ts               # CLI for db:seed
    │   ├── migrations/                     # removed (migrate.ts, schema-check.ts, *.sql, meta)
    │   └── electron-db-init.ts             # removed
    ├── repositories/*                      # PgDatabase type; awaited queries; NULLS LAST; count mapping; tx support
    ├── repositories/leagueRules/           # new
    ├── services/roster/*                   # rules from league_rules
    ├── services/season/playoffHelper.ts    # wild cards from league_rules
    ├── domains/standings/*                 # wild cards from league_rules
    ├── services/backgroundGameSimulation/* # per-game lock, await in-flight ticks on stop
    ├── services/gameFinalization/*         # transaction + idempotent status guard
    ├── domains/season/recordGameResult/*   # transaction
    ├── controllers/*                       # rowid → sequence; bigint mapping
    ├── routes/database.ts                  # removed
    └── tests/testDatabase.ts               # PGlite + migrations + fixtures

packages/frontend/
├── electron/main.ts                        # packaged branch: no DB init, unsupported message
└── vitest.config.ts                        # drop electron-db-init alias

docs + config                               # CLAUDE.md, AGENTS.md, README, .cursorrules, .yarnrc.yml,
                                            # RUNNING_PROJECT_GUIDELINES; SQLite-only docs moved to docs/archive
```

**Structure Decision**: Keep the existing monorepo and the Express package. Add a root `supabase/`
folder as the single home of migrations, shared later by the NestJS API (RED-27). No new package.

## Implementation order (for /speckit-tasks)

1. **Environment**: `supabase init`/config, `loadEnvironment`, `assertLocalServices`, the scripts.
2. **Schema and migrations**: `pg-core` schema, `league_rules`, generate the initial migration; export
   the reference data migration; the league rules migration.
3. **Connection and tests**: `connection.ts`, then `testDatabase.ts` on PGlite, so the test harness
   works before the code moves.
4. **Data access**: repositories and services (awaits, NULLS LAST, counts, the qualified upsert,
   `rowid` → `sequence`).
5. **Concurrency** (FR-023): the lock, the idempotent finalize, transactions, await on stop, each
   with a failing-first test.
6. **League rules** (FR-021): services read the rules, with tests.
7. **Removal and desktop**: SQLite infrastructure, the database routes, the electron packaged
   branch, the dependencies.
8. **Docs** (FR-018), then quickstart 1 to 10, then the full gates.

## Complexity Tracking

None.
