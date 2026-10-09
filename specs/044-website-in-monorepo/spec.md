# Feature Specification: The Website in This Repository

**Linear**: RED-44 (https://linear.app/redzonegame/issue/RED-44/trazer-o-website-para-este-repo-e-ficar-com-um-repo-so)

**Feature Branch**: `lpansarini/red-44-trazer-o-website-para-este-repo-e-ficar-com-um-repo-so`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Linear RED-44, Trazer o website para este repo e ficar com um repo
só, started with /start-issue. The Vercel project that serves redzoneboss.com is in another Vercel
account and is connected to endzone-manager/website; it must be switched to this repository. The
game will later share the domain (RED-46)."

## Original Issue

**Title**: Trazer o website para este repo e ficar com um repo só

**Project**: Fundação técnica · **Milestone**: none · **Labels**: none · **Related**: blocked by
RED-34 (merged); RED-45, RED-46 · **Comments**: none

**Description** (verbatim, in Portuguese, as amended on 2026-10-09 with the domain and the user's
Vercel steps):

> ## Contexto
>
> O site (redzoneboss.com, landing page em Next.js com o cadastro da newsletter) vive em
> `endzone-manager/website`, separado do jogo. Os dois já dividem o Supabase: o formulário grava em
> `newsletter_signups`, que está nas migrations deste repo. Decidido em 2026-10-09: um repo só.
>
> ## Escopo
>
> - O código do site entra em `packages/website` como workspace do Yarn, num commit só. O histórico
>   do git fica no repo antigo.
> - Sai o `yarn.lock` próprio do site; as dependências passam pelo lock da raiz. As versões `latest`
>   (`next`, `@supabase/ssr`, `@supabase/supabase-js`) viram versões fixas.
> - Lint e formatação: o site passa a usar o ESLint e o Prettier do repo, e sai o Biome.
> - O `docs/STYLE_GUIDE.md` vale para o site, com as exceções que o App Router do Next exige
>   (`page.tsx`, `layout.tsx`, `route.ts`), como já existe para as rotas do TanStack.
> - Os scripts da raiz (`yarn dev`, `build`, `test`, `typecheck`, `lint`) passam a incluir o site,
>   e o CI também.
> - O projeto da Vercel do site (na conta onde o domínio redzoneboss.com está configurado) passa a
>   apontar para este repo, com root em `packages/website`, e o repo `endzone-manager/website` é
>   arquivado. Passos do usuário depois do merge: incluir `endzone-simulator` no GitHub App da
>   Vercel no org `endzone-manager`; em Settings → Git do projeto, trocar o repo; Root Directory
>   `packages/website`; `ENABLE_EXPERIMENTAL_COREPACK=1`; redeploy da main, com Instant Rollback se
>   falhar. O domínio continua no projeto, sem mudar DNS.
> - README e CLAUDE.md descrevem o site no monorepo.
>
> ## Pronto quando
>
> - `yarn install`, `yarn build`, `yarn test`, `yarn typecheck`, `yarn lint` e
>   `yarn prettier --check .` passam com o site.
> - O cadastro da newsletter funciona contra o Supabase local.
> - A Vercel publica redzoneboss.com a partir deste repo, e `endzone-manager/website` está
>   arquivado.
>
> ## Atenção
>
> - O site usa React 19 e o jogo usa React 18: duas versões no mesmo monorepo.
> - Vem depois da RED-34, que remove o Electron e revê o `nodeLinker` do `.yarnrc.yml`.

## Clarifications

### Session 2026-10-09 (after the merge of #14)

- Q: The repository is private and belongs to the `endzone-manager` organization, and Vercel's
  Hobby plan cannot deploy such a repository through Git (the old `website` repository is public,
  which is why it worked). Connect it, make it public, or deploy another way? → A: The user keeps
  the repository private and the Vercel project unconnected; the site is published by hand with
  the Vercel CLI, from a clean copy of `origin/main`.

## User Scenarios & Testing _(mandatory)_

The people involved are the visitor of redzoneboss.com, who reads the landing page and signs up for
the newsletter, and the developer, who changes the site in this repository and publishes it.

### User Story 1 - The site keeps working, now from this repository (Priority: P1)

A visitor sees the same landing page as today, in Portuguese or English, and can sign up for the
newsletter. The developer changes it here and runs it with this repository's commands.

**Why this priority**: moving the code must not change what visitors get.

**Independent Test**: run the site from this repository and compare it with the published site:
same sections, same copy in both languages, same theme switch, and a signup that is accepted.

**Acceptance Scenarios**:

1. **Given** the site started from this repository, **When** a visitor opens the home page,
   **Then** it shows the same content and language detection as the published site.
2. **Given** the signup form, **When** a visitor submits a valid name and email, **Then** the
   signup is stored and the visitor sees the same confirmation as today; an invalid or repeated
   signup gets the same answers as today.

---

### User Story 2 - Development never touches the real database (Priority: P1)

A developer runs the site on their machine; signups go to the local Supabase, never to the real
project.

**Why this priority**: the shared settings file of this repository points to the real project,
and the project's rules forbid reaching it from a developer machine.

**Independent Test**: start the site in development with local settings and sign up: the row
appears in the local database. Start it with settings pointing to the real project: it refuses to
start.

**Acceptance Scenarios**:

1. **Given** local settings, **When** the developer signs up in the local site, **Then** the row is
   in the local `newsletter_signups`.
2. **Given** settings that point anywhere but this machine, **When** the site starts in
   development, **Then** it refuses and says which setting is wrong.

---

### User Story 3 - redzoneboss.com is published from this repository (Priority: P1)

After the merge, the developer publishes the site from this repository by hand, into the existing
Vercel project, which stays unconnected to Git; redzoneboss.com keeps serving the site, now built
from here, and the old repository is archived.

**Why this priority**: it is the goal of the issue: one repository.

**Independent Test**: the user's Vercel steps, a manual deploy of main, then a visit to
redzoneboss.com and a signup.

**Acceptance Scenarios**:

1. **Given** the Vercel project set to the site's folder as its root and disconnected from the old
   repository, **When** the developer deploys main by hand, **Then** redzoneboss.com serves the
   same site and the signup works.
2. **Given** CI on main not green, **When** the developer starts a deploy, **Then** it refuses.
3. **Given** a failed deploy, **When** the user rolls back, **Then** the previous site is back.

---

### User Story 4 - One set of rules for the whole repository (Priority: P2)

The site follows the same lint, formatting and file naming rules as the rest of the repository,
its dependencies are pinned in the one lockfile, and CI checks it.

**Why this priority**: two rule sets in one repository drift apart.

**Independent Test**: run the repository's lint, format check, type check, build and tests; read
the site's file names.

**Acceptance Scenarios**:

1. **Given** the repository, **When** CI runs, **Then** it lints, formats, type-checks, tests and
   builds the site along with the rest.
2. **Given** the site's files, **When** someone reads them, **Then** they follow the style guide,
   except the names the framework itself requires, which the guide lists.

---

### User Story 5 - The docs describe the site (Priority: P3)

README and CLAUDE.md say the site lives in this repository, how to run it and how it is published.

**Independent Test**: follow the README to run the site.

**Acceptance Scenarios**:

1. **Given** the README, **When** a developer follows it, **Then** they run the site locally and
   know how it is published.

---

### Edge Cases

- **Two React versions**: the site keeps React 19 and the game React 18; each workspace must get
  its own.
- **Local settings without the site's keys**: the site refuses to start in development instead of
  falling back to the real project's values.
- **The site's own lint configuration and its unused ESLint file**: they go; one configuration
  covers the repository.
- **Files the framework names** (`page.tsx`, `layout.tsx`, `route.ts`, `globals.css`,
  `favicon.ico`) and **route folders** that are URL segments (`api/rate-limit/clear`): they keep
  their names, as the TanStack routes do.
- **The site's docs** (`docs/ABOUT.md` and others): they move with it.
- **The old repository**: archived only after redzoneboss.com serves the site from here.

## Requirements _(mandatory)_

### Functional Requirements

**The site moves**

- **FR-001**: The site's code MUST live in this repository as its own workspace, imported in one
  commit, with the same pages, components, API routes, copy and behavior as the source repository
  at `2ffe2a3`.
- **FR-002**: The site's dependencies MUST be installed from this repository's single lockfile,
  with the versions the old lockfile resolved, including the ones it requested as `latest`.

**Development**

- **FR-003**: In development the site MUST read this repository's settings files, and MUST refuse
  to start when its Supabase settings point anywhere but this machine.
- **FR-004**: The repository's commands MUST include the site: starting everything in development,
  starting only the site, building, type-checking, testing and linting.

**Rules**

- **FR-005**: The site MUST follow the repository's lint and formatting rules, with no exemption
  added for its files, and its own formatter and lint configuration MUST be removed.
- **FR-006**: The site's files MUST follow the style guide; the guide MUST list the names the
  framework requires as exceptions.
- **FR-007**: CI MUST lint, format-check, test and build the site.

**Publishing and docs**

- **FR-008**: The repository MUST carry the site's Vercel configuration and one command that
  publishes a clean copy of `origin/main` to the site's Vercel project, refusing when CI on that
  commit is not green; the docs MUST list the user's one-time steps.
- **FR-009**: README and CLAUDE.md MUST describe the site in this repository.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: The site run from this repository shows the same home page, in both languages, as the
  published site.
- **SC-002**: A valid signup in local development lands in the local database; development with
  non-local Supabase settings refuses to start.
- **SC-003**: The repository's install, lint, format check, type check, tests and build pass with
  the site, with no lint exemption added.
- **SC-004**: After the user's Vercel steps and a manual deploy, redzoneboss.com serves the site
  built from this repository, and a signup there succeeds (the user's step).

## Assumptions

- The source is `endzone-manager/website` at `2ffe2a3` (its `main`); nothing else is in flight
  there.
- The website's production variables stay in its Vercel project and do not change.
- The root `yarn dev` starts the site too, on Next's default port 3000.
- The game moving under the same domain is RED-46; this issue only moves the site.
