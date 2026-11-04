# Feature Specification: Remove the Express server

**Linear**: RED-32 (https://linear.app/redzonegame/issue/RED-32/remover-o-servidor-express)

**Feature Branch**: `lpansarini/red-32-remover-o-servidor-express`

**Created**: 2026-11-04

**Status**: Draft

**Input**: User description: "RED-32: Remover o servidor Express"

## Original Issue

**RED-32: Remover o servidor Express**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · no comments · related
to RED-17.

> ## Contexto
>
> A RED-18 (`specs/018-backend-in-production`) decidiu em 16/10/2026 que o servidor do jogo roda
> dentro do app Next na Vercel, como Server Components e Server Actions, no lugar da API NestJS
> planejada antes. Depois da RED-82, nenhuma tela chama mais o Express, e ele só roda na máquina de
> quem desenvolve. Esta issue tira o Express.
>
> Ela não segura o beta: depende só da RED-82 e pode correr ao lado da RED-11 e da entrega do
> convite.
>
> ## Escopo
>
> - Remover `packages/backend`: servidor, rotas e controllers, e também as rotas que nenhuma tela
>   chamava (lista "Left behind" do `contracts/functionMap.md` da spec 018). O motor já está em
>   `packages/engine` desde a RED-82.
> - Tirar `NEXT_PUBLIC_API_URL`, o `yarn dev:backend` e a porta 3001 de scripts, `.env.example`, CI,
>   README e CLAUDE.md, e deixar `yarn dev` com o shared e o site.
> - As rotas de mercado (`/rosters/:teamId/transactions/*`, salary cap, free agents) não têm tela;
>   elas voltam quando a RED-17 construir as telas.
>
> ## Pronto quando
>
> - O jogo inteiro roda com `yarn dev` sem o pacote antigo, e o `yarn test`, o lint e o build
>   passam.
> - Nada no repositório aponta para `localhost:3001` ou para `NEXT_PUBLIC_API_URL`.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game runs without the old server (Priority: P1)

A developer starts `yarn dev` and plays the whole game on the site: sign in, pick a team, play a
week, read standings and roster. Nothing listens on port 3001 and nothing in the site calls it.

**Why this priority**: it is the point of the issue; the Express only costs a process, a port and
a package nobody calls.

**Independent Test**: run the full suite, lint, typecheck and build with `packages/backend`
deleted, then play a week on the site.

**Acceptance Scenarios**:

1. **Given** the repository without `packages/backend`, **When** `yarn test`, `yarn lint`,
   `yarn typecheck` and `yarn build` run, **Then** all pass.
2. **Given** `yarn dev`, **When** it starts, **Then** it runs the shared watcher and the site only.
3. **Given** a search of the repository (history, archived docs and the specs excluded), **When**
   it looks for `localhost:3001`, `NEXT_PUBLIC_API_URL`, `dev:backend` or `@endzone/backend`,
   **Then** it finds nothing.

---

### User Story 2 - Database tooling keeps working (Priority: P1)

The commands that set up and check the database (`yarn db:reset`, `db:generate`,
`db:reference-data`, `db:real-rosters`, `db:demo-league`, `db:current-season`, the migration
checks in CI and the pre-commit hook) work as before, from their new home.

**Why this priority**: the Express package also held these tools; deleting it must not take the
database workflow and the migration rules with it.

**Independent Test**: run `yarn db:reset`, `yarn db:demo-league` and CI's migration rules step.

**Acceptance Scenarios**:

1. **Given** a local Supabase, **When** `yarn db:reset` runs, **Then** the schema, reference data
   and the local account are created as today.
2. **Given** a branch with a new migration, **When** `yarn ci:local` runs, **Then** the migration
   rules step still checks it.

---

### User Story 3 - The simulation keeps its tests (Priority: P1)

The tests that run whole weeks and live games against an in-memory Postgres still run, next to the
league code they exercise. The simulation loses no coverage for deleting the server.

**Why this priority**: those suites guard the rules in `specs` and the memory notes; most of them
never touched Express.

**Independent Test**: the league workspace's test run includes the live game, week, overtime,
timeouts, stats and finalization suites.

**Acceptance Scenarios**:

1. **Given** the moved suites, **When** `yarn test` runs, **Then** each passes and each still fails
   when the rule it guards is reverted.

---

### Edge Cases

- A test that only exercises an Express controller or middleware is deleted with it; one that
  exercises league behavior through a controller is rewritten against the league function.
- The market routes (transactions, salary cap, free agents) leave without a replacement; RED-17
  brings them back with screens.
- Old docs that describe the Express API are removed or marked as history, not left describing a
  server that no longer exists.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: `packages/backend` MUST be removed, including the server, routes, controllers,
  middleware, the server bundle and the routes no screen called.
- **FR-002**: `yarn dev` MUST start the shared watcher and the site only; `dev:backend`,
  `start:backend`, `build:backend`, `test:backend` and port 3001 MUST disappear from scripts, the
  dev launcher, CI, `.env.example`, README, CLAUDE.md and the docs that describe how to run the
  project.
- **FR-003**: `NEXT_PUBLIC_API_URL` and `localhost:3001` MUST NOT appear anywhere outside history
  (git, `docs/archive`, `specs`).
- **FR-004**: The database tooling (the `db:*` scripts, the migration rules check, the migration
  tests, the local account, the real-rosters, demo-league, reference-data and current-season
  exports, the live game timing script) MUST keep working from a new home.
- **FR-005**: The suites that exercise league code (live game, week, scoring, stats, finalization,
  development, season integrity) MUST move to the workspace that owns the code and keep passing.
- **FR-006**: Code and tests that only served the removed routes (roster transactions, trade
  validation, user sync, the instant-simulation wrapper, the OVR modifiers and depth-chart
  wrappers nobody imports) MUST be removed with them.
- **FR-007**: The dependency rules (`lint:arch`), the pre-commit hook, `ci:local` and
  `scripts/verify-build.sh` MUST pass without referring to the old package.

### Key Entities _(include if feature involves data)_

None; no data changes. The database schema and migrations are untouched.

## Measurement _(mandatory)_

None. A removal of an unused server that adds no behavior to count.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: `yarn test`, `yarn lint`, `yarn typecheck`, `yarn build` and `yarn ci:local` pass on
  the final commit.
- **SC-002**: A search for `@endzone/backend`, `dev:backend`, `3001` and `NEXT_PUBLIC_API_URL` finds
  no match outside `specs`, `docs/archive`, the applied migrations in `supabase/migrations`, git
  history and `noExpressAddress.test.ts`, the guard that names them to keep them out of the site.
- **SC-003**: The number of simulation suites that ran before (backend's integration tests) equals
  the number that run after, wherever they now live, minus only the ones that tested a controller.
- **SC-004**: `yarn db:reset` and `yarn db:demo-league` finish on a local Supabase.

## Assumptions

- `packages/backend` has no importer outside itself (checked: no workspace depends on it), so the
  removal cannot break the site's runtime.
- The database tooling and the simulation tests move rather than die; where they land is a
  planning decision (plan.md).
- The old API contracts live on in `specs/018-backend-in-production/contracts/functionMap.md`; no
  new contract document is needed.
