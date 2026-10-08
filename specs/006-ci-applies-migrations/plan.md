# Implementation Plan: Migrations Applied by CI on Main

**Branch**: `lpansarini/red-6-aplicar-as-migrations-no-supabase-real-pelo-ci-da-main` | **Date**:
2026-10-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-ci-applies-migrations/spec.md`

## Summary

Migrations reach the real Supabase project only on a push to main, through Supabase's GitHub
integration with "Deploy to production" on (research R10). This repository's "CI Pipeline" gains
one job that guards pull requests:

- **`migrations`**, on every pull request and push:
  - the schema check: `drizzle-kit generate` must write nothing;
  - the order and edit checks, pull requests only, as a tested TypeScript command;
  - the from-zero check: an empty Supabase database receives the whole chain through
    `supabase db push`, one transaction per file, as on a Supabase project.

A new `docs/DATABASE_MIGRATIONS.md` documents the rules, the integration and the recovery steps.

## Technical Context

**Language/Version**: GitHub Actions YAML and Bash; TypeScript 5 on Node 24.18 (`.nvmrc`) for the
order and edit checks

**Primary Dependencies**:

- `actions/checkout@v4`, `actions/setup-node@v4`;
- `supabase/setup-cli@v3`, pinned to CLI 2.117.0, for the from-zero check;
- Supabase's GitHub integration, set up in the Supabase dashboard, for the deployments;
- drizzle-kit 0.28.1;
- tsx, already used by the backend's database scripts.

**Storage**: the real project's Supabase Postgres (17, confirmed in quickstart step 1) and its
`supabase_migrations.schema_migrations` history; a throwaway local Supabase database in CI

**Testing**:

- Vitest (backend workspace) for the order, edit and atomicity rules and for the git reader;
- `actionlint` for the workflow;
- quickstart scenarios on real pull requests for the CI behavior.

**Target Platform**: GitHub-hosted `ubuntu-latest` runners, which have Docker and IPv4 only

**Project Type**: CI configuration plus one small command in the backend workspace

**Performance Goals**: the new checks add at most 5 minutes to a pull request's wait (SC-007). The
estimate is about 4 minutes in parallel with 7.5 minutes of tests, so no added wall time (R8).

**Constraints**:

- GitHub Free private repository: no branch protection, so a red pull request can still be merged,
  and the integration does not wait for CI (R1, R10);
- GitHub holds no credential for the real project (R10);
- no statement that breaks per-file atomicity (R2).

**Scale/Scope**: 3 migrations today, one of them 196 KB of reference data; one workflow file, one
command, one doc

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                                                                            | Result |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear   | Spec from RED-6 with the issue verbatim; Linear's branch name; every planned file maps to an FR (Project Structure)                                              | Pass   |
| II. Tested Rules             | The order, edit and atomicity rules ship with unit tests written first; the CI behavior is proven by quickstart step 5, one failing case per check               | Pass\* |
| III. Code Organization       | `migrationChanges/` in camelCase, one responsibility per file, types in `types.ts`, files under 150 lines, no index or barrel                                    | Pass   |
| IV. Deterministic simulation | Not touched                                                                                                                                                      | N/A    |
| V. Isolated environments     | The real project is reached only by Supabase's deployment on push to main; never-edit and two-step removal are documented, and the edit check enforces the first | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `tsc`, `yarn lint` and `yarn prettier --check .`, plus `actionlint`                                                      | Pass   |

\* A workflow file has no unit test. Its behavior is proven the only way it can be, on real pull
requests, with one deliberate failure per check (quickstart step 5), each recorded with its run
link.

Post-design re-check: the design adds one pinned action (Supabase CLI) and no table. Still passes.
After the switch to Supabase's GitHub integration (R10) it still passes: the real project is reached
only on a push to main, never from a developer machine, and now not from this repository's CI
either.

## Project Structure

### Documentation (this feature)

```text
specs/006-ci-applies-migrations/
├── plan.md              # This file
├── research.md          # R1–R9
├── data-model.md        # Migration file, history, the checks' input and output
├── quickstart.md        # Validation steps 1–8
├── contracts/
│   └── ci-checks.md     # Jobs, steps, command, messages
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
.github/workflows/ci.yml                  # + job `migrations` (FR-004, FR-006 to FR-009)
packages/backend/
├── package.json                          # + script db:check-migrations (FR-008, FR-009)
└── src/db/migrationChanges/
    ├── types.ts                          # MigrationChange, MigrationProblem
    ├── findMigrationProblems.ts          # pure rules: changed on main, out of order, not transactional
    ├── findMigrationProblems.test.ts
    ├── readMigrationChanges.ts           # git diff and ls-tree between baseRef and HEAD
    ├── readMigrationChanges.test.ts      # against a throwaway git repository
    └── checkMigrationChanges.ts          # command: read, find, print, exit code
docs/DATABASE_MIGRATIONS.md               # FR-010 (new)
README.md, CLAUDE.md                      # one pointer each to the new doc (FR-010)
```

**Structure Decision**: the rules live in the backend workspace, next to `migrationFiles.test.ts`,
which already checks the migrations folder, so `yarn test` runs their tests. CI-only glue (the
schema check and the from-zero commands) stays as short steps in `ci.yml`.

## Complexity Tracking

No violations.
