---
description: 'Task list for RED-34, removing the desktop app'
---

# Tasks: Remove the Desktop App

**Input**: Design documents from `specs/034-remove-desktop-app/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: no game rule changes, so no new tests. The proof is the full suite, the type check and
the lint passing without the desktop code (SC-003), the issue's search finding nothing (SC-001)
and the browser check (SC-004). The desktop shell's own test goes with it.

**Organization**: tasks are grouped by user story. Edits to the same file stay in one task.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

**Purpose**: a baseline to compare against.

- [x] T001 Record the baseline in `.worktrees/red-34`: the issue's search
      `git grep -n -i -l electron -- . ':!docs/archive' ':!specs' ':!yarn.lock' | wc -l` (25),
      `du -sh node_modules` (844M), and `yarn test` per-workspace counts.

  Done: 25 files match the search; `node_modules` is 844M; `yarn test` on `d01fafa` (the pre-push of the RED-35 record): backend 1,438 and 3 skipped, frontend 892, shared 39.

No foundational phase: the stories touch different files and none blocks another, except that
US1's install (T007) must come after US4's settings change if both are done in one install.

---

## Phase 2: User Story 1 - The project carries no desktop app (Priority: P1) 🎯 MVP

**Goal**: no desktop shell, command, packaging, dependency or config is left.

**Independent Test**: install, build, test, type-check and lint pass; the search finds no desktop
code (docs and notes are US3).

- [x] T002 [US1] Delete `packages/frontend/electron/` (`main.ts`, `preload.ts`, `main.test.ts`)
      and `packages/frontend/tsconfig.electron.json` (FR-001).
- [x] T003 [US1] In `packages/frontend/package.json` (FR-002, FR-003): remove the `main` field,
      the `electron:*` scripts, `electron/dist` from the `clean` script, the whole `build`
      (electron-builder) block, and the devDependencies `electron`, `electron-builder` and
      `cross-env` (only the `electron:*` scripts use `cross-env`, research R2).
- [x] T004 [US1] In the root `package.json` (FR-002): remove `dev:desktop`, `launch:electron`
      and every `electron:*` script.
- [x] T005 [P] [US1] Delete `packages/frontend/src/hooks/useElectron.ts`; nothing imports it
      (research R1).
- [x] T006 [P] [US1] Tool config (FR-003):
  - `packages/frontend/vitest.config.ts`: drop the two `electron/**` include globs, `electron/dist`
    from `exclude`, and the comment about excluding `electron`;
  - `packages/frontend/tsconfig.json`: drop `"electron"` from `exclude`;
  - `tsconfig.eslint.json`: drop `packages/frontend/electron/**/*.ts` from `include` and "the
    Electron shell" from its comment;
  - `eslint-legacy-debt.json`: drop the entries for `packages/frontend/electron/main.ts`,
    `packages/frontend/src/hooks/useElectron.ts` (both places) and the long-gone
    `packages/backend/src/db/electron-db-init.ts`;
  - `.gitignore`: drop the `# Electron` section (`release/`, `*.dmg`, `*.exe`, `*.AppImage`) and
    the empty `# Electron user data` comment.

  Done: `eslint-legacy-debt.json` still parses; the `react-hooks/set-state-in-effect` list lost `useElectron.ts` too.

- [x] T007 [US1] Run `yarn install` (after T017 if US4 is done in the same pass) so `yarn.lock`
      loses the desktop packages; check `node_modules/electron` is gone and record `du -sh
node_modules` (SC-002).

  Done: `node_modules` went from 844M to 456M; `node_modules/electron` is gone; `yarn.lock` lost 1,378 lines (140 packages). The install prints the same peer-dependency warnings as before.

- [x] T008 [US1] Run `yarn build`, `yarn test`, `yarn typecheck`, `npx tsc --noEmit -p .` in
      `packages/frontend` and `yarn lint`; all pass (SC-003). The frontend's test count drops by
      the tests that were in `electron/main.test.ts`.

  Done: `yarn build`, `yarn typecheck`, frontend `tsc`, `yarn lint` and `yarn lint:arch` (1,011 modules) pass. `yarn test`: backend 1,438 and 3 skipped, frontend 885, shared 39. The frontend lost exactly the 7 tests of `electron/main.test.ts` (external links and help menu).

**Checkpoint**: the repository builds and tests without the desktop app.

---

## Phase 3: User Story 2 - The game still opens in the browser (Priority: P1)

**Goal**: the browser game is unchanged, and About no longer lists a desktop technology.

**Independent Test**: the user starts `yarn dev` from the worktree; sign in, open HQ and About.

- [x] T009 [US2] Remove `'Electron'` from the "Built with" list in
      `packages/frontend/src/routes/about.tsx` (FR-006).

  Done: prettier folds the shorter list onto one line.

- [x] T010 [US2] Browser check (SC-004), once the user has started `yarn dev` from
      `.worktrees/red-34` (agents never start it): sign in with the local account, HQ loads, About
      lists React, Vite, TanStack Router, Tailwind CSS and Shadcn/UI only. Screenshot in the
      scratchpad.

  Done: on 2026-10-09 the user started `yarn dev` from the worktree (backend and frontend processes run from `.worktrees/red-34`). Signed in as the local account in a headless browser at 1440 px: HQ shows Week 1 · 2026 Regular Season; About lists React, Vite, TanStack Router, Tailwind CSS and Shadcn/UI, with no "electron" or "desktop" anywhere on the page; the console holds no error. Screenshots: `red34-hq.png`, `red34-about.png` in the scratchpad.

---

## Phase 4: User Story 3 - Docs and launchers describe the browser game only (Priority: P2)

**Goal**: no doc, note or launcher mentions a desktop app.

**Independent Test**: the issue's search finds nothing (SC-001); `./start-endzone.sh --help`
lists no desktop mode.

- [x] T011 [US3] `start-endzone.sh` (FR-004, research R4): drop "Desktop (Electron)" from the
      header, the `electron` mode from the help, `parse_args` and the mode validation message,
      the `check_running_electron` function and its call, the menu's "Desktop App" option
      (renumber the remaining options and their key handling so they stay consecutive), and the
      `electron)` launch branch. Then `./start-endzone.sh --help` lists browser and build modes
      only, and `./start-endzone.sh electron` is rejected as an unknown mode.

  Done: `bash -n` passes. `--help` lists the `web` mode only (`build` was never a command-line mode, only menu option 3, now 2), and `./start-endzone.sh electron` exits 1 with "Unknown option: electron". The build mode's closing hint now points to `./start-endzone.sh --production web` instead of the desktop start. Seen, not changed: `yarn launch:build` passes `build`, which the argument parser has always rejected.

- [x] T012 [P] [US3] `start-endzone.mjs`: drop the help line naming `yarn dev:electron`.
- [x] T013 [P] [US3] `README.md`, `CLAUDE.md`, `AGENTS.md` (FR-008): the game is a browser game;
      no Electron in the overview or the tech stack, no `yarn dev:desktop` command, no "Desktop:
      retired" note, and the frontend workspace is "React UI" without "and Electron shell".
- [x] T014 [P] [US3] `docs/PORT_MANAGEMENT.md` (the desktop launch mode section and its
      `yarn dev:desktop`) and `docs/FILE_STRUCTURE.md` (the `useElectronAPI` import example and
      "with Electron support") (FR-008).
- [x] T015 [P] [US3] Notes (FR-008, research R5): `.cursorrules` (the stack line and the "Electron
      Support" section), `DESIGN_BRIEF.md` (the platform line says browser), `.ai/todo.md` (the
      finished item reads "configs, tests/").
- [x] T016 [P] [US3] `packages/backend/src/db/schema/gameSettings.ts`: the comment describes the
      settings without the desktop app; `yarn db:generate` prints `No schema changes`
      (data-model.md).

  Done: `yarn db:generate` prints `No schema changes`.

---

## Phase 5: User Story 4 - Package manager settings stand on their own reasons (Priority: P3)

**Goal**: no package manager setting cites the desktop app.

**Independent Test**: read `.yarnrc.yml`; install, build and tests pass.

- [x] T017 [US4] `.yarnrc.yml` (FR-007, research R3): keep `nodeLinker: node-modules` with its
      new reason (the tooling reads a real `node_modules`; Plug'n'Play would be its own change);
      keep `enableScripts: true` with its new reason (Yarn 4 runs no dependency install script
      by default, and esbuild's checks its binary); remove `httpTimeout`, `httpRetry` and their
      comment. Check the values in a folder outside the repository, since Yarn inside the worktree
      also reads the main checkout's `.yarnrc.yml`; then `yarn install` succeeds.

  Done: the task first said to drop `enableScripts` as Yarn's default. Yarn 4.17.1's bundle says
  the default is false, so dropping it would have stopped every install script; the line stays
  with a new comment. Outside the repository the file gives `nodeLinker` node-modules,
  `enableScripts` true, `httpTimeout` 60000 and `httpRetry` 3.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T018 Run quickstart step 1: the issue's search finds nothing (SC-001).

  Done: 0 matches. The last one was the `electron` keyword in the root `package.json`, which the plan had missed.

- [x] T019 Quality gates on the final tree: `yarn test`, `yarn typecheck`,
      `npx tsc --noEmit -p .` in `packages/frontend`, `yarn lint`, `yarn lint:arch`,
      `yarn build`, prettier on every changed file.

  Done: same as T008, plus prettier on every changed file.

- [x] T020 Self-review the diff (every hunk maps to an FR; no unrelated launcher or doc rewrite),
      record the quickstart steps here, and open the PR titled
      `RED-34: Remover o app desktop (Electron)`.

  Done: quickstart steps 1 (T018), 2 (T007), 3 (T008, T016, T017), 4 (T010) and 5 (T011) ran, each recorded under its task. Every hunk maps to an FR. PR opened as `RED-34: Remover o app desktop (Electron)`.

---

## Dependencies & Execution Order

- **Setup (T001)** first.
- **US1 (T002–T008)**: T002–T006 in any order; T007 after them (and after T017, to install once);
  T008 last.
- **US2 (T009–T010)**: T009 any time; T010 needs the user to start `yarn dev` in the worktree.
- **US3 (T011–T016)**: independent files, any order.
- **US4 (T017)**: before T007, so one install covers both.
- **Polish (T018–T020)** last.

### Parallel Opportunities

- T005, T006 with T002–T004 (different files).
- T012–T016 together.

## Parallel Example: User Story 3

```bash
Task: "T012 start-endzone.mjs help line"
Task: "T013 README.md, CLAUDE.md, AGENTS.md"
Task: "T014 docs/PORT_MANAGEMENT.md, docs/FILE_STRUCTURE.md"
Task: "T015 .cursorrules, DESIGN_BRIEF.md, .ai/todo.md"
Task: "T016 gameSettings.ts comment"
```

## Implementation Strategy

### MVP First

1. T001.
2. US1 (T002–T006), US4 (T017), then T007 and T008: the desktop app is gone and the gates pass.
3. **Stop and validate**: quickstart steps 2 and 3.

### Incremental Delivery

1. US2: About, then the browser check.
2. US3: launcher and docs, then the search (quickstart step 1).
3. Polish and the PR.
