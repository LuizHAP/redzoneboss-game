# Implementation Plan: Game Reads That Never Answer Behind the Supabase Pooler

**Branch**: `lpansarini/red-84-jogo-em-producao-trava-nas-consultas-ao-banco-pelo-pooler-do` |
**Date**: 2026-10-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/084-pooler-query-hang/spec.md`

## Summary

The game's connection (`packages/website/game/server/db/database.ts`) sends a parameterless query
and the next one on the same connection without waiting, and Supavisor's transaction mode never
answers that pipeline. Add `max_pipeline: 0` to the connection's options so a query goes out only
after the previous one answered (research D1, D2). Prove it with a test that runs the game's real
connection against a Postgres stand-in that stops answering, as the pooler does, and counts the
queries in flight (D3); then repeat the experiment once on a local Supabase with the pooler on
(D4).

## Technical Context

**Language/Version**: TypeScript 5, Node 24 on Vercel (22 locally)

**Primary Dependencies**: postgres.js 3.4.9 through Drizzle (`@endzone/database/createDatabase`)

**Storage**: Supabase Postgres in us-east-2 through the transaction pooler (port 6543)

**Testing**: Vitest, project `server` of `packages/website` (node environment)

**Target Platform**: Vercel Functions (Fluid compute) in cle1

**Project Type**: web application (Next.js App Router, Server Components and Server Actions)

**Performance Goals**: each franchise-screen round under 1 s behind the pooler (SC-001)

**Constraints**: `yarn test` without Docker or network; no change to direct connections (FR-003)

**Scale/Scope**: one option in the game's connection (and its type in `@endzone/database`), one
test helper, two tests

## Constitution Check

- **I. Spec-Driven from Linear**: RED-84, spec with the issue verbatim. Every hunk maps to
  FR-001 (the option) or FR-004 (the test and its helper). Pass.
- **II. Tested Rules**: the bug fix ships with a test that reproduces the failure condition and is
  shown to fail with the fix reverted (T004). The full website suite runs before the commit. Pass.
- **III. Code Organization**: the stand-in server is a helper in `game/server/testing/`, next to
  the other test helpers, in its own camelCase file under 150 lines; the test stays in
  `database.test.ts`, named after the file under test. Pass.
- **IV. Server-Authoritative Simulation**: untouched. Pass.
- **V. Isolated Environments**: the pooler check runs on a spare local Supabase (584xx), never the
  owner's 544xx stack or the real project. Pass.

## Project Structure

### Documentation (this feature)

```text
specs/084-pooler-query-hang/
├── plan.md
├── research.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

No data model or contracts: nothing stored or exposed changes.

### Source Code (repository root)

```text
packages/database/src/
└── types.ts                  # DatabaseOptions accepts max_pipeline (FR-001)

packages/website/game/server/
├── db/
│   ├── database.ts           # max_pipeline: 0 in POOLER_OPTIONS (FR-001, FR-002)
│   └── database.test.ts      # options test updated; new test: one query in flight (FR-004)
└── testing/
    └── silentPostgres.ts     # Postgres stand-in that answers, then goes silent (FR-004)
```

## Complexity Tracking

None.
