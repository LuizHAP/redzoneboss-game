# Feature Specification: Lint debt, delivery 1: React hooks and accessibility rules

**Linear**: RED-25 (https://linear.app/redzonegame/issue/RED-25/divida-de-lint-hooks-do-react-acessibilidade-e-strict-boolean)

**Feature Branch**: `lpansarini/red-25-divida-de-lint-hooks-do-react-acessibilidade-e-strict`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "RED-25: Dívida de lint. First delivery: the React hooks and accessibility rules."

## Original Issue

**RED-25: Dívida de lint: hooks do React, acessibilidade e strict-boolean-expressions**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · no priority ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Regras de lint que hoje ficam registradas como dívida em `eslint-legacy-debt.json` (o antigo
> `.ai/todo.md` saiu do repositório na PR #20; este issue é o plano):
>
> - `react-hooks/rules-of-hooks`: 3 arquivos, 4 ocorrências (hooks chamados fora da ordem
>   garantida).
> - `react-hooks/set-state-in-effect`: 6 arquivos, 8 ocorrências (renders em cascata).
> - `react-hooks/refs`: 1 arquivo.
> - `react-hooks/static-components`: 2 arquivos, 7 ocorrências.
> - `react-hooks/exhaustive-deps`: 6 arquivos, 8 ocorrências.
> - `jsx-a11y/click-events-have-key-events` (4), `no-static-element-interactions` (4) e
>   `heading-has-content` (2).
> - `@typescript-eslint/strict-boolean-expressions`: 117 arquivos, 823 ocorrências. Uns 217 vinham
>   de respostas de `fetch`/`.json()` sem tipo: tipar as respostas da API resolve esse bloco.
>
> ## Escopo
>
> - Corrigir regra por regra, começando pelas de hooks (risco real de bug) e de acessibilidade.
> - Tirar cada regra corrigida do arquivo de dívida, para que volte a valer em todo o código.
> - `strict-boolean-expressions` pode ser feita por pasta, em várias entregas.
>
> ## Pronto quando
>
> O `eslint-legacy-debt.json` não tem mais nenhuma dessas regras e `yarn lint` passa.

## Decisions

- **Deliveries**: the issue allows several. This is delivery 1: every rule except
  `strict-boolean-expressions`. The `strict-boolean-expressions` list (106 files today) is delivery
  2 onward, by folder, so the issue stays open after this one is merged.
- **Delivery 2** (`packages/shared`, `packages/engine`, 9 files, 28 violations): the string,
  number and boolean checks became explicit comparisons that keep the old truthiness (an empty
  string or a zero still counts as absent where it did); player-id fallbacks use `??`, since an id
  is never an empty string. The `packages/backend` Express code (controllers, routes, middleware,
  server, seeds) is left for last: RED-32 removes the Express server, so fixing it is wasted work
  unless that issue slips.
- **Delivery 3** (`packages/league`, 20 files, 191 violations): team abbreviations, names, ids and
  rating fallbacks use `??` or `!= null`, since none of them is ever an empty string or a zero. The
  `if (!db)` guards on a non-nullable `Database` were dead code and left. `starterIds` keeps its
  "empty list means no change" meaning with an explicit length check.
- **Delivery 4** (`packages/website/game`, 77 violations in 18 files; the other 25 listed files had
  already been fixed): numeric stat fallbacks use `??`; ids, names, colours and messages use
  `!= null`, and a nullable boolean uses `=== true`. The profile's display name keeps its
  empty-string fallback to "Not set" with an explicit check.
- **Delivery 5** (`playwright.config.ts`, `tests/helpers.ts`, 4 violations): `CI` is read once as
  set and non-empty, and the week-1 game id is checked against null and the empty string.
- **Real count**: the debt file listed 18 violating files for these rules; most had been fixed or
  moved since. With the rules switched on everywhere, 10 violations in 7 files remained.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The hooks and accessibility rules hold everywhere (Priority: P1)

A developer adds code that breaks a React hooks or accessibility rule and `yarn lint` fails, because
no file is exempt from these rules any more.

**Why this priority**: the hooks rules guard against real bugs; an exemption list lets new code
join it unnoticed.

**Independent Test**: `yarn lint` passes with `eslint-legacy-debt.json` holding only
`strict-boolean-expressions`.

**Acceptance Scenarios**:

1. **Given** the debt file, **When** it is read, **Then** it lists no hooks or accessibility rule.
2. **Given** the whole repository, **When** `yarn lint` runs, **Then** it passes.

---

### User Story 2 - Nothing changes for the player (Priority: P1)

The seven files change how they are written, not what the player sees or does.

**Why this priority**: these are refactors of the live game's screens, the sign-in provider and the
pause modal.

**Independent Test**: the suites of the touched components pass, and the score animation, which had
no test, has one that passes on the old and the new code.

**Acceptance Scenarios**:

1. **Given** a score that changes on the week scoreboard, **When** the row renders, **Then** that
   score is enlarged for one second and then settles, as before.
2. **Given** the pause modal, **When** the backdrop is clicked, **Then** the game resumes; a click
   inside it does not.
3. **Given** E2E test-auth mode or an unconfigured Supabase, **When** the provider mounts, **Then**
   it starts in the same state it reached after its first effect before.

### Edge Cases

- Two scores change in the same render: both animate and both settle one second after the last
  change.
- Headings built from `CardTitle` and `AlertTitle` keep their children and every prop.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: `eslint-legacy-debt.json` MUST NOT list `react-hooks/*` or `jsx-a11y/*` rules.
- **FR-002**: `yarn lint` and `yarn typecheck` MUST pass.
- **FR-003**: No user-visible behavior changes; the touched components' tests pass.
- **FR-004**: The week scoreboard's score animation MUST be covered by a test.

### Key Entities _(include if feature involves data)_

None.

## Measurement _(mandatory)_

None. A lint and refactor delivery with no new behavior.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: The debt file shrinks from 9 rules to 1, with 0 hooks or accessibility exemptions.
- **SC-002**: 0 lint errors in the repository.
- **SC-003**: 0 failing tests in the touched components.

## Assumptions

- The backdrop of the pause modal keeps closing on click and on Escape; it is marked
  `role="presentation"` because the keyboard path (Escape) already exists.
- Refactors keep the component APIs; the only behavior nuance is that both scores settle one
  second after the last change instead of each one second after its own.
