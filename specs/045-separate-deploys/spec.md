# Feature Specification: Separate Frontend and Backend Deploys

**Linear**: RED-45 (https://linear.app/redzonegame/issue/RED-45/rodar-e-publicar-o-frontend-e-o-backend-separados)

**Feature Branch**: `lpansarini/red-45-rodar-e-publicar-o-frontend-e-o-backend-separados`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Linear RED-45, Rodar e publicar o frontend e o backend separados,
started with /start-issue. The frontend will be published on Vercel and the backend on another
host, so each side must build, start and be configured on its own."

## Original Issue

**Title**: Rodar e publicar o frontend e o backend separados

**Project**: Fundação técnica · **Milestone**: none · **Labels**: none · **Related**: RED-18 (where
the backend runs), RED-34, RED-44 · **Comments**: none

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> O frontend vai para a Vercel e o backend para outro host (a RED-18 decide qual). Checado em
> 2026-10-09 na branch da RED-34:
>
> - **Frontend**: `VITE_API_URL=<url> yarn build:frontend` gera um build que aponta todas as
>   chamadas para a API configurada, sem sobrar `localhost:3001`. Falta a config da Vercel: o
>   comando de build do monorepo e o rewrite das rotas do app para o `index.html`.
> - **Backend**: `yarn build:backend` seguido de `yarn start:backend` não sobe. O `tsc` gera imports
>   ESM sem extensão (`ERR_MODULE_NOT_FOUND` em `dist/config/loadEnvironmentOnImport`), e o
>   `@endzone/shared` exporta o `.ts`. Rodando do código com `tsx` e `NODE_ENV=production`, ele sobe
>   e o CORS libera a origem de `CORS_ORIGIN`.
> - **CORS**: com `CORS_ORIGIN` definido, uma requisição sem header `Origin` (o `/api/health` de um
>   health check, um `curl`) recebe 500.
>
> ## Escopo
>
> - Backend: o build gera um `dist/server.js` único, com o `@endzone/shared` embutido, e
>   `yarn start:backend` sobe com `node dist/server.js` em qualquer host Node, configurado só por
>   variáveis (`PORT`, `CORS_ORIGIN`, `DATABASE_URL`, `SUPABASE_*`).
> - Backend: uma requisição sem `Origin` não é barrada pelo CORS, então o health check responde 200.
> - Frontend: `vercel.json` com o comando de build do monorepo, a pasta de saída e o rewrite das
>   rotas para o `index.html`.
> - README: como rodar só o frontend e só o backend, no dev e em produção, e as variáveis de cada
>   um.
>
> ## Pronto quando
>
> - `yarn build:backend` e `yarn start:backend` sobem o backend sozinho contra o Supabase local, com
>   o `/api/health` em 200.
> - `VITE_API_URL=<url> yarn build:frontend` gera um build sem `localhost`.
> - `yarn dev:frontend` roda sozinho contra um backend em outra URL, e `yarn dev:backend` roda
>   sozinho.
> - Testes, typecheck e lint passam. O `vercel.json` é confirmado no primeiro deploy de preview na
>   Vercel.
>
> ## Fora do escopo
>
> - Escolher o host do backend (RED-18) e fazer o deploy.
> - A migração para NestJS (RED-27 a RED-32).

## User Scenarios & Testing _(mandatory)_

The people involved are the developer who publishes the game, the hosts that run each side (Vercel
for the frontend, a Node host for the backend), and the player.

### User Story 1 - The backend runs alone on any Node host (Priority: P1)

The developer builds the backend once and starts the result with plain Node, configured only by
environment variables. A host's health check sees it as healthy.

**Why this priority**: today the built backend does not start at all, so it cannot be hosted.

**Independent Test**: build the backend, start the result with production settings that point to
the local Supabase, and call the health endpoint without a browser origin.

**Acceptance Scenarios**:

1. **Given** a fresh build, **When** the developer starts it with production settings, **Then** it
   serves the API on the configured port without a TypeScript runner.
2. **Given** the running backend, **When** a health check calls it without an `Origin` header,
   **Then** it answers 200.
3. **Given** allowed origins configured, **When** a browser calls from an allowed origin, **Then**
   the request succeeds; **When** it calls from another origin, **Then** it is refused.

---

### User Story 2 - The frontend publishes alone on Vercel (Priority: P1)

The developer connects the repository to Vercel with the frontend as the project, sets the API and
auth variables, and the game loads and talks to the configured backend; reloading any screen works.

**Why this priority**: it is the user's next step, publishing the game on Vercel.

**Independent Test**: build the frontend with a remote API address and check it calls only that
address; serve the build and reload a deep link; then the first Vercel preview deploy.

**Acceptance Scenarios**:

1. **Given** the API address and the auth variables set, **When** the frontend is built, **Then**
   every API call goes to that address and none to a local one.
2. **Given** the published frontend, **When** the player reloads a screen other than the home
   page, **Then** that screen loads instead of a not-found page.

---

### User Story 3 - Each side runs alone in development (Priority: P2)

A developer runs only the frontend against a backend somewhere else, or only the backend.

**Why this priority**: it lets one side be worked on, or tested against a published other side,
without running both.

**Independent Test**: start only the frontend with the API address of another backend; start only
the backend and call it.

**Acceptance Scenarios**:

1. **Given** a backend at another address, **When** the developer starts only the frontend with
   that address, **Then** the game uses it.
2. **Given** only the backend started, **When** a client calls its API, **Then** it answers.

---

### User Story 4 - The docs say how to run and publish each side (Priority: P3)

The README explains how to run and publish the frontend alone and the backend alone, and lists the
variables each one needs.

**Why this priority**: the host setup is done once, by hand, from these instructions.

**Independent Test**: follow the README to build and start each side.

**Acceptance Scenarios**:

1. **Given** the README, **When** a developer follows the backend section, **Then** they know the
   build and start commands and every variable the backend reads.
2. **Given** the README, **When** a developer follows the frontend section, **Then** they know the
   Vercel settings and every variable the frontend reads at build time.

---

### Edge Cases

- **No allowed origins configured in production**: the backend keeps its current behavior.
- **A browser origin outside the allowed list**: still refused; only requests with no `Origin` at
  all (health checks, server-to-server calls, command-line tools) pass.
- **Development without allowed origins**: requests with no `Origin` pass too, so a command-line
  call to the local backend works.
- **The frontend built without an API address**: it falls back to the local backend, as today; the
  docs say the address is required for a published build.
- **The backend's port file**: the backend still writes it; on a host it is harmless.
- **The website (RED-44)** will be a second Vercel project from the same repository; this issue
  only configures the game's frontend.

## Requirements _(mandatory)_

### Functional Requirements

**Backend**

- **FR-001**: The backend build MUST produce a single server file that includes the shared code,
  and the start command MUST run it with plain Node.
- **FR-002**: The started backend MUST be configured only by environment variables: port, allowed
  origins, database address and auth service settings.
- **FR-003**: A request without an `Origin` header MUST NOT be refused by the cross-origin check,
  in production and in development. Browser requests from origins outside the allowed list MUST
  still be refused.

**Frontend**

- **FR-004**: The repository MUST carry the Vercel configuration for the frontend: how to install
  and build it inside the monorepo, the output folder, and a rewrite that serves the app for every
  route.
- **FR-005**: A frontend built with the API address set MUST send every API call to that address.

**Development and docs**

- **FR-006**: The frontend MUST run alone in development against a backend at another address, and
  the backend MUST run alone.
- **FR-007**: The README MUST describe running and publishing each side alone and list the
  variables each one reads.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: The built backend starts with plain Node and its health endpoint answers 200 to a
  request without an `Origin` header.
- **SC-002**: A frontend build made with a remote API address contains no local API address.
- **SC-003**: A deep link on the served frontend build loads the app (no not-found page).
- **SC-004**: The test suite, the type check and the lint pass.
- **SC-005**: The first Vercel preview deploy of the frontend builds and serves the game (the
  user's step).

## Assumptions

- The backend host runs Node 24 and installs the repository's dependencies; only the shared
  workspace code is bundled into the server file, third-party packages stay installed.
- Vercel builds the frontend from the repository with its project root at the frontend workspace,
  using the repository's Yarn version.
- The backend host, its domain and the deploy itself are RED-18; the migration to NestJS (RED-27 to
  RED-32) may replace the Express build later.
