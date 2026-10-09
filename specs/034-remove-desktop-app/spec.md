# Feature Specification: Remove the Desktop App

**Linear**: RED-34 (https://linear.app/redzonegame/issue/RED-34/remover-o-app-desktop-electron)

**Feature Branch**: `lpansarini/red-34-remover-o-app-desktop-electron`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Linear RED-34, Remover o app desktop (Electron), started with
/start-issue. The desktop app was retired on 2026-10-07 and no longer opens; remove it and
everything only it uses, so the game is a browser game in code and docs. RED-44 (the website
joining this repository) comes right after and is blocked by this issue, so the review of the
package manager settings matters for it; the website itself is out of scope here."

## Original Issue

**Title**: Remover o app desktop (Electron)

**Project**: Modo Carreira · **Milestone**: Fase 0 · Supabase e migrations · **Labels**: none ·
**Related**: RED-8 (the decision), RED-5; blocks RED-44 · **Comments**: none

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> O app desktop foi aposentado em 2026-10-07 (decisão no RED-8): o jogo fica só no navegador.
> Desde o RED-5 o desktop não tem mais banco local, e o `yarn dev:desktop` já não abre.
>
> ## Escopo
>
> - Sai `packages/frontend/electron/` (`main.ts`, `preload.ts`, `main.test.ts`) e o
>   `tsconfig.electron.json`.
> - Saem os scripts `dev:desktop`, `launch:electron` e `electron:*` do `package.json` da raiz e do
>   frontend, o modo `electron` do `start-endzone.mjs`, o campo `main` e a config do
>   electron-builder no `package.json` do frontend.
> - Saem as dependências `electron` e `electron-builder`, e o que mais só o Electron usa.
> - O `.yarnrc.yml` justifica `nodeLinker: node-modules` e `enableScripts: true` pelo Electron.
>   Rever se ainda são necessários sem ele.
> - README, CLAUDE.md e `docs/` (por exemplo `docs/PORT_MANAGEMENT.md`) deixam de falar em
>   desktop.
>
> ## Pronto quando
>
> - `git grep -n -i electron -- . ':!docs/archive' ':!specs' ':!yarn.lock'` não acha nada.
> - `yarn install`, `yarn build`, `yarn test`, `yarn typecheck` e `yarn lint` passam.
> - O jogo continua abrindo no navegador com `yarn dev`.

## User Scenarios & Testing _(mandatory)_

The people involved are the developer, who installs, builds, tests and launches the project, and
the player, who plays the game in a browser.

### User Story 1 - The project carries no desktop app (Priority: P1)

A developer installs, builds, tests and lints the project, and nothing in it belongs to a desktop
app that no longer opens: no desktop shell, no desktop commands, no desktop packaging, and no
dependency that only the desktop app needed.

**Why this priority**: it is the core of the issue; dead desktop code costs install time and
misleads anyone reading the project.

**Independent Test**: install from scratch, run the build, the tests, the type check and the lint,
and search the repository for the desktop framework's name outside the archives and specs.

**Acceptance Scenarios**:

1. **Given** a fresh clone, **When** the developer installs the dependencies, **Then** no desktop
   runtime is downloaded and the install succeeds.
2. **Given** the installed project, **When** the developer runs the build, the tests, the type
   check and the lint, **Then** they all pass.
3. **Given** the repository, **When** someone searches for the desktop framework's name outside
   the archives, the specs and the lockfile, **Then** nothing is found.

---

### User Story 2 - The game still opens in the browser (Priority: P1)

The player opens the game in the browser and plays as before; nothing they see mentions a desktop
app.

**Why this priority**: removing the desktop app must not break the only way left to play.

**Independent Test**: start the development stack and open the game in the browser: sign in, see
the HQ and open the About screen.

**Acceptance Scenarios**:

1. **Given** the development stack started with the usual command, **When** the player opens the
   game in the browser, **Then** it loads and plays as before.
2. **Given** the About screen, **When** the player reads what the game is built with, **Then** no
   desktop technology is listed.

---

### User Story 3 - Docs and launchers describe the browser game only (Priority: P2)

A developer following the README, the agent guides, the docs or the launcher finds only the
browser game: no desktop setup, no desktop launch mode, no desktop platform claim.

**Why this priority**: stale instructions send developers to commands that no longer exist.

**Independent Test**: read the README, CLAUDE.md, AGENTS.md and `docs/` outside the archive, and
run the launcher: no desktop option or instruction appears.

**Acceptance Scenarios**:

1. **Given** the docs, **When** a developer follows the local setup, **Then** it is the browser
   game only.
2. **Given** the launcher, **When** a developer starts it, **Then** it offers browser modes only.

---

### User Story 4 - Package manager settings stand on their own reasons (Priority: P3)

Every package manager setting that was justified by the desktop app is either removed or kept with
a reason that still holds, so RED-44 adds the website on settings that are understood.

**Why this priority**: it unblocks RED-44 without guessing which settings are still needed.

**Independent Test**: read the package manager settings file: no setting cites the desktop app,
and each kept setting says why it is still needed; the install, the build and the tests pass with
them.

**Acceptance Scenarios**:

1. **Given** the package manager settings, **When** someone reads them, **Then** none cites the
   desktop app, and each one kept states a reason that holds without it.

---

### Edge Cases

- **Code that only the desktop app used** but that lives outside the desktop folder (for example
  a desktop-detection hook nothing calls, or type-check and lint entries for the desktop files): it
  goes too.
- **Code shared by the browser and the desktop app**: it stays, with any desktop-only branch
  removed.
- **Ignore rules for desktop build output**: they go once nothing produces that output.
- **Historical notes outside `docs/archive`** that name the desktop framework (a completed to-do
  item, a design brief, editor rules): they are reworded to describe the browser game, not deleted.
- **A comment in the database schema** that mentions the desktop app: the comment changes; no
  migration follows, since the schema itself does not change.
- **The lockfile**: it shrinks with the removed dependencies and is excluded from the search.

## Requirements _(mandatory)_

### Functional Requirements

**The desktop app goes**

- **FR-001**: The desktop shell (its main process, its preload bridge, its test and its type-check
  configuration) MUST be removed.
- **FR-002**: Every desktop command (development, launch, build, packaging) MUST be removed from
  the root and the frontend manifests, together with the frontend's desktop entry point and
  packaging configuration.
- **FR-003**: The desktop dependencies, and every other dependency, script, setting, ignore rule or
  piece of code that only the desktop app used, MUST be removed.
- **FR-004**: The launchers MUST offer browser modes only.

**What stays**

- **FR-005**: The game MUST keep opening and playing in the browser with the usual development
  command, and every other workspace command MUST keep working.
- **FR-006**: The About screen MUST stop listing a desktop technology.

**Settings and docs**

- **FR-007**: Each package manager setting justified by the desktop app MUST be removed, or kept
  with a reason that holds without it; the install, the build and the tests MUST pass with the
  result.
- **FR-008**: README, CLAUDE.md, AGENTS.md, `docs/` outside the archive and the other project notes
  MUST describe the game as browser-only, with no desktop setup, command or platform.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A search for the desktop framework's name across the repository, excluding
  `docs/archive`, `specs` and the lockfile, finds 0 matches (25 files match today).
- **SC-002**: A fresh install downloads no desktop runtime, and the installed dependencies take
  less disk space than before (measured before and after).
- **SC-003**: The install, the build, the tests, the type check and the lint all pass.
- **SC-004**: The game opens in the browser with the usual development command and shows the HQ
  after sign-in.

## Assumptions

- The desktop app has no users to migrate: it was retired on 2026-10-07 (RED-8) and has not opened
  since RED-5.
- No released desktop build needs to stay downloadable; nothing in this repository publishes one.
- The website (RED-44) is out of scope; this issue only leaves the package manager settings
  justified for whatever comes next.
- Files under `docs/archive` and `specs` keep their history as it is, as the issue's search
  excludes them.
