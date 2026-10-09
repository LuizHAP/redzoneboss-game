---
description: 'Task list for RED-45, separate frontend and backend deploys'
---

# Tasks: Separate Frontend and Backend Deploys

**Input**: Design documents from `specs/045-separate-deploys/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the two bugs get tests written first and seen failing (constitution II): the bundle must
leave no import plain Node cannot load (FR-001), and a request without `Origin` must pass (FR-003).
The real start is quickstart step 2.

**Organization**: tasks are grouped by user story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

- [x] T001 Baseline in `.worktrees/red-45`: `yarn test` counts per workspace, and the failure of
      the current `yarn build:backend` + `node dist/server.js` (research R1).

  Done: `main` at `fe1384b`: backend 1,438 and 3 skipped, frontend 885, shared 39 (RED-34's pre-push on the same tree). `node dist/server.js` after the old build fails with `ERR_MODULE_NOT_FOUND` for `dist/config/loadEnvironmentOnImport`.

- [x] T002 Add `esbuild` `0.27.7` as a devDependency of `@endzone/backend`
      (`yarn workspace @endzone/backend add -D esbuild@0.27.7`); `yarn.lock` gains no new version.

  Done: `yarn.lock` regroups the existing `esbuild@npm:0.27.7` entry under the new descriptor; no new version is downloaded. The hoisted `esbuild` becomes 0.27.7, and `yarn db:generate` (drizzle-kit, which wants 0.19) still prints `No schema changes`.

---

## Phase 2: User Story 1 - The backend runs alone on any Node host (Priority: P1) 🎯 MVP

**Goal**: one bundled server file that plain Node starts, healthy for a host's health check.

**Independent Test**: quickstart steps 1 and 2.

### Tests for User Story 1

- [x] T003 [P] [US1] Write `packages/backend/src/bundle/bundleServer.test.ts`: bundling to a temp
      file leaves only `node:` built-ins and packages listed in the backend's `dependencies` as
      imports (no relative import, no `@endzone/shared`). See it fail before T005 (no module), and
      after T005 with `@endzone/shared` marked external.

  Done: fails first on the missing module. With `@endzone/shared` marked external, it fails listing 34 `@endzone/shared/...` imports.

- [x] T004 [P] [US1] Write `packages/backend/src/config/corsOrigin.test.ts` for `corsOrigin`: no
      `Origin` passes with `CORS_ORIGIN` set and in development; an allowed origin passes; another
      origin is refused with `CORS_ORIGIN` set; in development a localhost origin passes and an
      outside one is refused. See the two no-`Origin` cases fail against the moved, unchanged
      function.

  Done: against the moved, unchanged function exactly the two no-`Origin` cases fail.

- [x] T005 [P] [US1] Add to `packages/backend/src/config/loadEnvironment.test.ts`: the repository
      root is found from `packages/backend/src/config` and from `packages/backend/dist`. See the
      `dist` case fail with the fixed depth.

  Done: fails first on the missing export; a fixed-depth `findRepositoryRoot` fails only the bundled-server case.

### Implementation for User Story 1

- [x] T006 [US1] `packages/backend/src/bundle/bundleServer.ts` (research R1): `bundleServer(outfile)`
      runs esbuild on `src/server.ts` (bundle, Node platform, ESM, `node24`, source map), with every
      `dependencies` entry except `@endzone/shared` external (`name` and `name/*`); one _why_
      comment on that rule. `packages/backend/src/bundle/writeServerBundle.ts` empties `dist` and
      writes `dist/server.js`. T003 passes.

  Done: T003 passes. The folder was first `src/build/`, which the root `.gitignore` (`build/`)
  hides from git; the files were missing from the first commit and moved to `src/bundle/`.

- [x] T007 [US1] `packages/backend/package.json`: `build` becomes
      `tsc --noEmit -p tsconfig.build.json && tsx src/bundle/writeServerBundle.ts`; remove
      `postbuild`; delete `packages/backend/scripts/copy-dist.js`.

  Done: `yarn build:backend` writes `dist/server.js` (612 KB) and its source map only; `packages/backend/scripts/` is empty and gone.

- [x] T008 [US1] Move `isLocalhostOrigin` and `getCorsOrigin` from `packages/backend/src/server.ts`
      to `packages/backend/src/config/corsOrigin.ts` as `corsOrigin`, unchanged; then let a missing
      `Origin` pass first (research R3). `server.ts` imports it. T004 passes.

  Done: T004 passes (6). `server.ts` loses 45 lines.

- [x] T009 [US1] `packages/backend/src/config/loadEnvironment.ts` (research R2): export
      `findRepositoryRoot(fromDir)`, which walks up to the nearest `package.json` and returns two
      levels above it; `REPOSITORY_ROOT` uses it; the comment about the fixed depth goes. T005
      passes.

  Done: T005 passes (8 in the file).

- [x] T010 [US1] Quickstart steps 1 and 2: the bundle starts with plain Node, `/api/health` answers
      200 without `Origin`, the allowed origin gets 200 and another origin is refused. Local values
      set in the shell; port 3011; the process stopped afterwards, and no `.endzone-port` left
      behind.

  Done: with Node 24.18 and local values in the shell: the log shows `Connected to 127.0.0.1:54422` and `Environment: production`; `/api/health` without `Origin` 200; `Origin: https://app.example.test` 200 with `access-control-allow-origin` set; another origin refused (still a 500 through the error handler, as before); a `curl` to `/api/standings/seasons` returns `season-2026`. Process stopped; no `.endzone-port` left.

**Checkpoint**: the backend can be hosted.

---

## Phase 3: User Story 2 - The frontend publishes alone on Vercel (Priority: P1)

**Goal**: the frontend's Vercel configuration in the repository.

**Independent Test**: quickstart step 3 here; step 5 on Vercel (user).

- [x] T011 [P] [US2] `packages/frontend/vercel.json` (research R4): `$schema`, `framework: vite`,
      `installCommand: yarn install --immutable`, `buildCommand: yarn build`,
      `outputDirectory: dist`, rewrite `/(.*)` → `/index.html`.

  Done: prettier passes on it.

- [x] T012 [US2] Quickstart step 3: a build with `VITE_API_URL` set has no `localhost:3001` and
      calls the given address; delete the build afterwards.

  Done: 0 `localhost:3001` and 10 `api.example.test` in the built JavaScript; the build was deleted.

---

## Phase 4: User Story 3 - Each side runs alone in development (Priority: P2)

**Goal**: confirm both sides already run alone and say how.

- [x] T013 [US3] Confirm from the code that `yarn dev:frontend` uses `VITE_API_URL` when set
      (`lib/env.ts`, `@endzone/shared/constants/app`) and that `yarn dev:backend` needs nothing
      else; record it here. Agents never start the dev servers.

  Done: `lib/env.ts` and `@endzone/shared/constants/app` take `VITE_API_URL` first; `yarn dev:backend` is `tsx watch src/server.ts`. A remote backend must list `http://localhost:5173` in `CORS_ORIGIN` for a local frontend, which the README says.

---

## Phase 5: User Story 4 - The docs say how to run and publish each side (Priority: P3)

- [x] T014 [US4] `README.md` (FR-007, research R4 and R5): a section on running each side alone
      in development, and one on publishing: the frontend on Vercel (Root Directory, Corepack
      variable, the three `VITE_*` variables, Node 24) and the backend on a Node host (install,
      build, start, health endpoint, its variables, and that the production mode reads `.env`, so
      a local run sets local values in the shell).

  Done: a run-alone paragraph under Development and a Deployment section (Vercel settings and variables; backend commands, variables table, health endpoint, the `.env` caveat).

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T015 Quality gates (quickstart step 4), each judged by its exit code through `rtk proxy`.

  Done: typecheck, frontend `tsc`, lint, `lint:arch`, `yarn build` and `yarn test` exit 0: backend 1,447 and 3 skipped (9 new), frontend 885, shared 39. `prettier --check .` exits 1 only on the untracked tool folders.

- [x] T016 Self-review the diff (every hunk maps to an FR), record the quickstart steps here, push
      (the pre-push hook must print the test totals) and open the PR titled
      `RED-45: Rodar e publicar o frontend e o backend separados`. Step 5 (Vercel preview) is the
      user's.

  Done: quickstart steps 1 and 2 (T010), 3 (T012) and 4 (T015) ran, each recorded under its task;
  step 5 is the user's. Every hunk maps to an FR. PR opened as
  `RED-45: Rodar e publicar o frontend e o backend separados`.

---

## Dependencies & Execution Order

- **Setup (T001–T002)** first.
- **US1**: tests T003–T005 first; T006 → T007; T008 and T009 independent; T010 last.
- **US2 (T011–T012)**, **US3 (T013)** and **US4 (T014)** are independent of US1.
- **Polish (T015–T016)** last.

### Parallel Opportunities

- T003, T004, T005 (different test files); T011 and T014 alongside US1.

## Parallel Example: User Story 1 tests

```bash
Task: "T003 bundleServer.test.ts"
Task: "T004 corsOrigin.test.ts"
Task: "T005 loadEnvironment.test.ts"
```

## Implementation Strategy

### MVP First

1. T001–T002, then US1 (T003–T010): the backend can be hosted.
2. **Stop and validate**: quickstart steps 1 and 2.

### Incremental Delivery

1. US2: the Vercel file and the build check.
2. US3 and US4: confirmation and README.
3. Polish and the PR; the Vercel preview is the user's step.
