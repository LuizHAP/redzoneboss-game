# Implementation Plan: Real 2026 Rosters with Names, Teams and OVR

**Branch**: `lpansarini/red-60-elencos-reais-da-temporada-2026-jogadores-com-nomes-times-e` |
**Date**: 2026-10-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/060-real-rosters/spec.md`

## Summary

A backend command, `yarn db:real-rosters <folder>`, reads the owner-approved nflverse files from a
local folder and writes a new migration with the 32 real 2026 rosters. The migration removes the
generated players and their stats, upserts the real ones by their public id, and turns players who
left every roster into free agents.

The command does the following:

- **Who is on the team**: each team's latest week, with statuses (D1).
- **Positions**: real positions map onto the game's 4-3 positions with the depth chart and each
  team's base defense, and every starting slot is filled (D2).
- **OVR**: a score from public signals orders the players (depth role, snaps, contract, production,
  draft; D3). The ratings themselves are the game's own generated multiset per position, so the
  simulation keeps its balance, and the depth-chart starters start (D4).
- **Contracts**: real cap numbers and years (D5).

Around it:

- the reference-data export stops writing players (D7);
- two status-blind roster reads start using active players only (D8);
- the demo league also checks its names against the real players now in the database (D10).

Research: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 on Node 24 (backend scripts run with `tsx`).

**Primary Dependencies**: Drizzle (schema, SQL helpers), `node:zlib` and a small CSV reader for the
`.csv.gz` files, and `hyparquet@1.31.2` (new backend devDependency, MIT, no dependencies, approved
2026-10-12) for the contracts parquet.

**Storage**: Supabase Postgres. No schema change: one data migration on `players` and
`player_stats`.

**Testing**: Vitest on PGlite built from the migrations (backend). Unit tests use small fixtures
for each rule (status, position mapping, slot filling, signals, rating assignment, contracts, SQL).
Integration tests apply all migrations and check slots, stars and ratings. The existing realism
tests then run on the real rosters.

**Target Platform**: local databases through `yarn db:reset` and `supabase migration up`; the real
project through Supabase's GitHub integration on merge.

**Project Type**: monorepo web application. This change lives in `packages/backend`
(`src/db/realRosters/`, two services, the reference-data export, the demo league) and
`supabase/migrations`.

**Performance Goals**: the command finishes in under a minute on the 25 MB of input. The
migration adds roughly 2,500 rows.

**Constraints**:

- no network inside the command, and no download without the owner's ok (FR-014);
- no applied migration edited;
- the real project is never reached from this machine;
- the simulation engine's rules do not change;
- no proprietary rating used.

**Scale/Scope**: 2,533 players on 32 teams, about 12 new source files with tests, 3 touched files
(two services and the reference-data export), the demo league's name check, one migration.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                           | How this plan complies                                                                                                                                                                                                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-Driven from Linear          | Started with `/start-issue RED-60`; the issue is copied verbatim and the owner's answers are recorded. Every file maps to an FR (Project Structure).                                                                                                                                     |
| II. Tested Rules                    | Each import rule has unit tests on fixtures. Integration tests on the migrated database check every slot and the star list. The realism tests (NFL bands over large samples) run on the real rosters unchanged. The two roster-read fixes each ship with a test that fails without them. |
| III. Code Organization              | One folder, `src/db/realRosters/`, with one camelCase file per rule. Types live in `types.ts`, services stay under 150 lines, and nothing re-exports another file.                                                                                                                       |
| IV. Server-Authoritative Simulation | The engine is untouched; only the players it reads change, and starters are still chosen by the engine.                                                                                                                                                                                  |
| V. Isolated Environments and Data   | The data arrives as a new migration; generated players are removed by that migration, not by editing the old one. Local checks use the local Supabase only, with the owner's ok. Nothing reaches the real project except the merge.                                                      |
| Quality Gates                       | Full suites, typecheck, lint, `lint:arch`, Prettier, build; the roster checked on the owner's stack.                                                                                                                                                                                     |

Result: PASS.

Post-design re-check: PASS. There is no schema change and one new dev dependency, approved by the
owner. The two service edits are needed by FR-003, since IR and practice squad players must never
start.

## Project Structure

### Documentation (this feature)

```text
specs/060-real-rosters/
├── spec.md
├── plan.md                      # this file
├── research.md                  # D1–D10 and the data checked
├── data-model.md
├── quickstart.md
├── contracts/realRostersCommand.md
├── checklists/requirements.md
└── tasks.md                     # Phase 2
```

### Source Code (repository root)

```text
packages/backend/src/db/realRosters/                     (each with a test)
  types.ts, sourceFiles.ts, readCsvGz.ts, readContracts.ts   FR-001, FR-009, FR-014 (reading)
  currentRoster.ts, teamIds.ts                           FR-001, FR-003 (D1)
  positionMapping.ts, fillStartingSlots.ts              FR-002 (D2)
  seasonAverages.ts, playerSignals.ts                    FR-004, FR-005, FR-007 (D3)
  generatedRatings.ts, assignRatings.ts                  FR-004–FR-008 (D4)
  contractTerms.ts                                       FR-009 (D5)
  buildPlayerRow.ts, buildRealRosters.ts                 FR-001 (data-model), the pipeline
  buildRealRostersSql.ts                                 FR-010–FR-012 (D6)
  importReport.ts, exportRealRosters.ts                  FR-013 (the command, the report)
packages/backend/src/db/realRostersMigration.test.ts     FR-001, FR-002, FR-005, FR-006, FR-015, FR-016, SC-004, SC-006
packages/backend/package.json, package.json              FR-013 (db:real-rosters script), hyparquet
supabase/migrations/20261012221505_real_rosters.sql      FR-001–FR-012
supabase/migrations/20261012221242_league_rules_2026.sql (+ meta/)   FR-016 (D11)
packages/backend/src/repositories/leagueRules/leagueRules.test.ts    FR-016
packages/backend/src/db/referenceData/*                  D7 (stop exporting players) + tests
packages/backend/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts   FR-003 (D8) + workerActivePlayers test
packages/backend/src/db/demoLeague/applyDemoLeague.test.ts, db/referenceData/referenceDataMigration.test.ts   the real roster counts
CLAUDE.md, AGENTS.md, README.md, docs/DATABASE_MIGRATIONS.md   FR-013 (commands)
specs/056-launch-marketing/tasks.md                      RED-56's publish record
```

**Structure Decision**: the import is a reference-data tool, so it lives next to `referenceData/`
and `demoLeague/` under `src/db/`, runs with `tsx` like them, and writes a migration the same way.

## Complexity Tracking

| Violation                       | Why Needed                              | Simpler Alternative Rejected Because          |
| ------------------------------- | --------------------------------------- | --------------------------------------------- |
| New devDependency (`hyparquet`) | Current contracts exist only in parquet | No CSV of current contracts; R formats need R |
