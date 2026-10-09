# Feature Specification: One Version of Each Library

**Linear**: RED-47 (https://linear.app/redzonegame/issue/RED-47/uma-versao-de-cada-biblioteca-no-monorepo-jogo-para-react-19-e-zod-4)

**Feature Branch**: `lpansarini/red-47-uma-versao-de-cada-biblioteca-no-monorepo-jogo-para-react-19`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Linear RED-47, Uma versão de cada biblioteca no monorepo (jogo para
React 19 e zod 4), started with /start-issue after RED-44 brought the website into the repository."

## Original Issue

**Title**: Uma versão de cada biblioteca no monorepo (jogo para React 19 e zod 4)

**Project**: Fundação técnica · **Milestone**: none · **Labels**: none · **Related**: blocked by
RED-44 (merged); RED-46 · **Comments**: none

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> Com o site no monorepo (RED-44), duas apps usam versões diferentes das mesmas bibliotecas.
> Levantado em 2026-10-09 na branch da RED-44:
>
> | Biblioteca                   | Site    | Jogo, backend e shared |
> | ---------------------------- | ------- | ---------------------- |
> | `react`, `react-dom` e tipos | 19.2.3  | 18.3.1                 |
> | `zod`                        | 4.3.5   | 3.25.76 (shared)       |
> | `tailwind-merge`             | 3.4.0   | 2.6.0                  |
> | `lucide-react`               | 0.511.0 | 0.468.0                |
> | `@supabase/supabase-js`      | 2.90.1  | 2.89.0                 |
> | `@radix-ui/react-slot`       | 1.2.4   | 1.2.3                  |
>
> O resto (TypeScript, Tailwind, Vitest, PostCSS, clsx, Radix) já está igual. O Next 16 do site
> exige React 19, então a unificação sobe o jogo, não desce o site. Por causa das duas versões de
> React, o site hoje guarda as dependências na própria pasta
> (`installConfig.hoistingLimits: workspaces`).
>
> Decidido em 2026-10-09: uma versão de cada biblioteca para tudo, a mais nova.
>
> ## Escopo
>
> - Jogo (`packages/frontend`) para React 19 e `react-dom` 19, com os tipos `@types/react` e
>   `@types/react-dom` 19, corrigindo o que o upgrade quebrar.
> - `packages/shared` para zod 4, com os schemas e quem os usa no backend e no frontend.
> - `tailwind-merge`, `lucide-react`, `@supabase/supabase-js` e `@radix-ui/react-slot` nas versões
>   do site em todos os workspaces.
> - Sai o `hoistingLimits` do site: uma árvore de dependências só.
>
> ## Pronto quando
>
> - Cada biblioteca aparece numa versão só em todos os `package.json`.
> - `yarn install`, `yarn build`, `yarn test`, `yarn typecheck`, `yarn lint` e
>   `yarn prettier --check .` passam.
> - O jogo funciona no navegador: login, HQ, jogo ao vivo, roster, schedule e standings.
> - O site continua igual e o cadastro da newsletter funciona contra o Supabase local.

## Clarifications

### Session 2026-10-09

Decided by the user during `/speckit-plan`, after a probe of the upgrade (see `research.md`):

- Q: lucide-react 0.511 redraws the Filter icon (now an alias of Funnel, rounded corners) in the
  live game's play-by-play filter, the roster filter and the records screen. Keep the old drawing
  or take the new one? → A: take the new one; it is the only visible change accepted (Edge Cases).
- Q: zod 4 differs from zod 3 where no caller reaches today: its own default message texts and
  issue codes, `.int()` rejecting integers above 2^53 and reporting only the integer error for an
  out-of-range float, and `.url()` trimming its input. Port zod 3 exactly or keep zod 4 there? →
  A: keep zod 4 in those cases; custom messages, the accept/reject of ordinary inputs and the
  returned data stay as on zod 3 (FR-004).
- Q: the installed tree keeps third-party copies (zod 3.25.76 inside TanStack Router's plugin and
  `eslint-plugin-react-hooks`, `@radix-ui/react-slot` 1.2.3 inside Radix primitives). Do they
  count? → A: no; one version means the workspaces' manifests (FR-001, SC-001).

## User Scenarios & Testing _(mandatory)_

The people involved are the player of the game, the visitor of the website, and the developer, who
maintains one dependency tree for the whole repository.

### User Story 1 - The game keeps working on the newer libraries (Priority: P1)

A player signs in and uses the game exactly as before: HQ, a live game, roster, schedule and
standings behave and look the same after the game moves to the newer UI libraries.

**Why this priority**: the upgrade only pays off if nothing the player sees breaks.

**Independent Test**: sign in to the running game and go through HQ, a live game, roster, schedule
and standings, comparing with the game before the upgrade.

**Acceptance Scenarios**:

1. **Given** the upgraded game, **When** the player signs in and opens HQ, roster, schedule and
   standings, **Then** each screen loads and looks as before.
2. **Given** the upgraded game, **When** the player starts and plays a live game, **Then** plays,
   the scoreboard and the field behave as before.

---

### User Story 2 - Shared validation keeps accepting and rejecting the same data (Priority: P1)

Requests and forms validated by the shared schemas accept and reject exactly what they did before,
with the same messages where a person or a client reads them.

**Why this priority**: the validation rules sit between the game, the API and the database; a
silent change there corrupts data or blocks players.

**Independent Test**: the existing validation tests, plus the API and screens that use the shared
schemas, pass unchanged in what they assert.

**Acceptance Scenarios**:

1. **Given** valid and invalid inputs, **When** the shared schemas check them, **Then** they pass
   and fail as before, and error messages the user or a client reads stay the same.

---

### User Story 3 - One dependency tree (Priority: P2)

Every library used by more than one workspace appears in one version only, and the website no
longer needs its own isolated dependency folder.

**Why this priority**: two versions of the same library drift, double the install, and break
types across workspaces.

**Independent Test**: read every workspace manifest and the installed tree: each shared library has
one version; the website installs with the rest.

**Acceptance Scenarios**:

1. **Given** the manifests, **When** someone compares a library across workspaces, **Then** it has
   one version.
2. **Given** a fresh install, **When** it finishes, **Then** there is one dependency tree and the
   website builds and runs from it.

---

### User Story 4 - The website stays the same (Priority: P2)

The website looks and behaves as before, and the newsletter signup works against the local
database.

**Independent Test**: run the website locally, compare with the published site, and sign up.

**Acceptance Scenarios**:

1. **Given** the website on the shared tree, **When** a visitor opens it and signs up, **Then** it
   matches the published site and the signup lands in the local database.

---

### Edge Cases

- **Libraries that only support React 18**: any dependency of the game that does not support React
  19 is upgraded to a version that does, or the gap is reported before changing behavior.
- **Validation messages**: zod 4 changes how messages and error shapes are built; every message a
  person or an API client reads stays the same text.
- **Type-only breaks**: React 19's types change (`ReactNode`, `useRef`, the global `JSX`); fixing
  them must not change behavior.
- **Tests that mock React or rely on React 18 timing**: they keep their assertions.
- **The website's own pinned versions**: they are already the newest of the pairs, so it changes
  only by losing its isolated folder.
- **Libraries used by one workspace only**: out of scope; they keep their versions.
- **The Filter icon**: lucide-react 0.511 draws it with rounded corners; the game takes the new
  drawing, the one visible change accepted.
- **Third-party copies**: a package that pins its own copy of a listed library (zod 3 inside
  TanStack Router's plugin, the Radix slot 1.2.3 inside Radix primitives) keeps it.

## Requirements _(mandatory)_

### Functional Requirements

**One version**

- **FR-001**: Every library listed in the issue MUST have one version across all workspaces, the
  newer one: React and React DOM 19.2.3 with their types, zod 4.3.5, tailwind-merge 3.4.0,
  lucide-react 0.511.0, supabase-js 2.90.1 and the Radix slot 1.2.4.
- **FR-002**: The website MUST install from the shared dependency tree, without its own isolated
  folder.

**Nothing changes for players and visitors**

- **FR-003**: The game MUST behave and look as before on React 19: sign-in, HQ, live game, roster,
  schedule and standings.
- **FR-004**: The shared schemas MUST accept and reject the same inputs as before, return the same
  data, and keep the text of every message written in the schemas. Accepted exceptions, none of
  them reachable by a caller today: zod's own default message texts and issue codes; integers
  above 2^53 rejected; an out-of-range float reporting only the integer error; URLs trimmed.
- **FR-005**: The website MUST look and behave as before, with the newsletter signup working
  against the local database.

**Quality**

- **FR-006**: Install, build, tests, type check, lint and format check MUST pass, with no test
  assertion loosened and no lint exemption added.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For each library in the issue's table, every manifest that lists it names the same
  version.
- **SC-002**: A fresh install produces one dependency tree, and the website no longer has its own
  isolated dependency folder.
- **SC-003**: The test suites of every workspace pass with the same assertions as before the
  upgrade.
- **SC-004**: A signed-in player completes the walkthrough (HQ, a live game, roster, schedule,
  standings) with no error and no visible change other than the redrawn Filter icon.
- **SC-005**: The website matches the published site and a local signup lands in the database.

## Assumptions

- The versions in the issue's table are the target; newer releases than those are out of scope.
- Libraries the game uses alone may need a newer version to support React 19; that counts as part
  of this issue only when React 19 requires it.
- The game's look comes from Tailwind and Radix, which do not change version, so a visual change
  would point to a React 19 behavior change to fix; the one exception is the redrawn Filter icon.
