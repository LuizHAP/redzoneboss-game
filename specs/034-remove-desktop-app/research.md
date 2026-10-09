# Research: Remove the Desktop App

Checked on 2026-10-09 against `main` at `d01fafa`.

## R1. Where the desktop app lives

- **Decision**: remove every file and line below; nothing in the browser game depends on them.
- **Findings**: `git grep -i electron` outside `docs/archive`, `specs` and `yarn.lock` matches 25
  files:
  - **Desktop shell**: `packages/frontend/electron/` (`main.ts`, `preload.ts`, `main.test.ts`) and
    `packages/frontend/tsconfig.electron.json`.
  - **Manifests**: the frontend's `main` field, its `electron:*` scripts and its `build`
    (electron-builder) block; the root's `dev:desktop`, `launch:electron` and `electron:*`
    scripts.
  - **Code only the desktop used**: `packages/frontend/src/hooks/useElectron.ts`. Nothing imports
    it; only the preload bridge set `isElectron`.
  - **Tool config**: `packages/frontend/vitest.config.ts` (includes `electron/**/*.test.ts`,
    excludes `electron/dist`), `packages/frontend/tsconfig.json` (excludes `electron`),
    `tsconfig.eslint.json` (lints `packages/frontend/electron/**/*.ts`),
    `eslint-legacy-debt.json` (entries for `electron/main.ts`, `useElectron.ts` and a long-gone
    `packages/backend/src/db/electron-db-init.ts`), `.gitignore` (the Electron output and user
    data sections).
  - **Launchers**: `start-endzone.mjs` only wraps `start-endzone.sh`; its desktop trace is a help
    line naming `yarn dev:electron`, a script that does not exist. `start-endzone.sh` holds the
    desktop mode: the `electron` argument, the menu's option 2 "Desktop App", a check that offers
    to kill running Electron processes, and the `electron)` launch branch.
  - **Product and docs**: the About screen lists "Electron" among the technologies
    (`routes/about.tsx`); README, CLAUDE.md, AGENTS.md, `.cursorrules`, `DESIGN_BRIEF.md`,
    `docs/PORT_MANAGEMENT.md`, `docs/FILE_STRUCTURE.md`, `.ai/todo.md` and a comment in
    `packages/backend/src/db/schema/gameSettings.ts`.
- **Also found**: "desktop" without the framework's name in README ("The desktop app is retired…
  RED-34 removes it"), `docs/PORT_MANAGEMENT.md` (`yarn dev:desktop`, "native desktop
  application") and `start-endzone.sh` ("Launching Desktop Application"). They go with the rest
  (FR-008). Unrelated uses stay: Playwright's `Desktop Chrome` device, "desktop-first" layout
  notes, desktop widths in `docs/E2E_COVERAGE.md`, and Spec Kit's own templates.

## R2. Dependencies only the desktop used

- **Decision**: remove `electron`, `electron-builder` and `cross-env` from the frontend's
  devDependencies.
- **Findings**: `cross-env` appears only in `electron:dev` and `electron:start`. No other
  dependency is desktop-only. The frontend's `build/` resources (icons, entitlements) and
  `release/` output are not in git.
- **Measure for SC-002**: `node_modules` is 844 MB at the root (plus 6.0 MB backend and 5.5 MB
  frontend) with Electron installed; `node_modules/electron/dist` holds the full `Electron.app`.

## R3. The package manager settings (`.yarnrc.yml`)

- **Decision**:
  - `nodeLinker: node-modules` stays, with a reason that holds without the desktop app;
  - `enableScripts: true` stays, re-justified by esbuild's install script;
  - `httpTimeout` and `httpRetry` go, because their only reason was the heavy Electron download;
  - `defaultSemverRangePrefix` and `enableGlobalCache` stay unchanged.
- **Findings**:
  - Yarn 4 defaults to Plug'n'Play. The repository's tooling reads a real `node_modules`:
    dependency-cruiser (`doNotFollow: 'node_modules'`), the Husky scripts, the ESLint ignores,
    `tsx` scripts, Vitest and the editor's TypeScript. Moving to Plug'n'Play would be its own
    change, and RED-44's Next.js site would join under it.
  - Yarn 4.17.1 defaults `enableScripts` to false (read from its bundle:
    `enableScripts:{…default:!1}`), and `httpTimeout` to 1 minute and `httpRetry` to 3. So
    dropping `enableScripts: true` would stop every dependency's install script, not keep them.
  - Packages with install scripts today: `electron` (goes), `esbuild` in four versions
    (0.18.20, 0.19.12, 0.25.12, 0.27.7) and `msw` (its script only copies a worker when the app
    sets `msw.workerDirectory`, which the frontend does not). esbuild's script checks its
    platform binary.
  - **Trap**: a worktree lives inside the main checkout, and Yarn also reads the `.yarnrc.yml` of
    every parent folder. Inside `.worktrees/red-34`, `yarn config get` keeps showing the main
    checkout's values (`httpTimeout` 300000). The new file was checked in a folder outside the
    repository: `nodeLinker` node-modules, `enableScripts` true, `httpTimeout` 60000,
    `httpRetry` 3.
- **Alternatives considered**: turning install scripts off, rejected because it changes how every
  dependency installs, which is beyond removing the desktop app; switching to Plug'n'Play, rejected
  for the reasons above.

## R4. The launcher

- **Decision**: `start-endzone.sh` keeps its browser and build modes and loses the desktop mode:
  the `electron` argument, the menu option, the running-Electron check and the launch branch. The
  menu renumbers so its options stay consecutive. `start-endzone.mjs` drops the help line naming
  the desktop mode.
- **Not changed**: the launcher still calls `npm run` in places although the repository uses Yarn.
  That predates this issue and is not desktop-specific.

## R5. Historical notes outside `docs/archive`

- **Decision**: reword, don't delete (spec Edge Cases):
  - `.ai/todo.md` is the finished plan of an earlier lint cleanup; its item "configs, electron,
    tests/" becomes "configs, tests/", which keeps what the finished item covered today;
  - `DESIGN_BRIEF.md` stops claiming a desktop platform;
  - `.cursorrules` loses its "Electron Support" section, and its stack line names the browser
    stack only.
