---
description: 'Task list for RED-46, the game inside the site at /jogar'
---

# Tasks: The Game Inside the Site, at /jogar

**Input**: Design documents from `specs/046-game-on-site-domain/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/routes.md,
contracts/environment.md, quickstart.md

**Tests**:

- Moved tests keep their assertions.
- Rewritten tests keep the outcome they assert, recorded in the parity table (FR-011).
- New logic gets its own tests: the button label, the session read, the `/jogar` entry guards,
  the `returnUrl` rule, sign-out and `emailRedirectTo`.

**Organization**: by user story, following plan.md's deliveries:

- Delivery 1 is Phase 2;
- Delivery 2 is US2;
- Delivery 3 is US1 and US3;
- Delivery 4 is US4;
- Delivery 5 is the last phase.

Every delivery ends green on every gate.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

- [x] T001 Check the worktree:
  - `.env`, `.env.development.local` and `.husky/_` are present;
  - `yarn install --immutable` passes;
  - record the test totals of the current tree as the baseline: frontend, website, shared and
    backend (`yarn test`; known backend flakes per RED-47's research R8).

  Done: env files and `.husky/_` present; `yarn install --immutable` 0. Baseline at `7e972c2`: shared 937, frontend 885, website 7, backend 1,446 passed and 3 skipped with 1 failure, `advanceWeekByNumber` "refuses week 1.5 with 400" (got 404); that file alone passed 3/3, so another load flake on unchanged code.

- [x] T002 References before the change (quickstart step 0). The user's stack runs from `main`, so
      the game is on :5173 and the site on :3000.
  - Run headless `playwright-cli -s=red46` at 1280×1400, signed in with the local account from
    `.env.development.local`.
  - For every screen, keep a screenshot taken after `networkidle` plus 5 s, a dump of every
    element's classes and the page text, in the scratchpad:
    - the Central (`/dashboard`), franchise selection (`/franchise?change=true`), roster, schedule;
    - standings and each of its tabs;
    - the live game with its play-by-play;
    - profile, help, about, sign-in and sign-up;
    - the site's `/` in pt-BR and en-US.
  - Take a second pass and confirm it is pixel-identical.

  Done: the user's stack from `main` (game on :5173). Headless `playwright-cli -s=red46` at 1280×1400, signed in with the local account; screenshot, class dump and text for sign-in and sign-up (signed out), and the Central, the team picker, roster, schedule, the five standings tabs (standings, rankings, players, games, compare), profile, help and about. A second pass of the 12 signed-in screens is pixel-identical. Live game: the week 3 game (GB at CLE) was resumed, which restarts it (R12): the coin toss, the game running and the play-by-play; left paused. Console: 0 errors, 1 warning (`@tanstack/router-devtools` rename). The site was compared with redzoneboss.com in T007.

---

## Phase 2: Foundational (Delivery 1, no visible change)

- [x] T003 `packages/website/tsconfig.json`:
  - extend `../../tsconfig.base.json` and keep the Next settings and `@/*`;
  - fix the 7 errors this raises with type-only changes, in `components/signupForm/postSignup.ts`,
    `components/signupForm/signupForm.tsx`, `components/themeSwitcher/themeSwitcher.tsx`,
    `components/ui/dropdownMenu/dropdownMenu.tsx`, `components/wrapperLink/wrapperLink.tsx` and
    `lib/rateLimit.ts` (research R8).

  Done: `tsconfig.json` extends the base; the 7 errors fixed by types only: `SignupResponse.error` and `SignupFormData.website` accept `undefined`, `rateLimit.ts` defaults the first split item, the radio group and checkbox item pass `value`/`checked` only when defined, and `WrapperLinkProps` extends Next `Link`'s props. `tsc --noEmit` 0.

- [x] T004 [P] `packages/website/next.config.ts`: `transpilePackages: ['@endzone/shared']`.
      `packages/website/package.json`: add `"@endzone/shared": "*"`, then run `yarn install` (R5).

  Done: `transpilePackages: ['@endzone/shared']` and `"@endzone/shared": "*"`; `yarn.lock` +1 line.

- [x] T005 [P] `packages/website/tailwind.config.ts`:
  - add the game's `redzone.*` colors, keyframes and animations from
    `packages/frontend/tailwind.config.ts`;
  - content globs `./game/**/*.{ts,tsx}` and `./app/**/*.{ts,tsx}`;
  - `fontFamily.sans: ['var(--font-sans)', …]` and `fontFamily.display: ['var(--font-display)', …]`.

  `app/layout.tsx` sets `--font-sans` to Geist, so the site keeps its font (R6).

  Done: `redzone.*` colors, the accordion keyframes, `fontFamily.display: var(--font-display)` and the `./game/**` glob. `sans` and `container` stay the site's: the site uses `container` in 6 files with Tailwind's defaults and the game's centred 1400px one would change it, so the game's container and its Barlow `font-sans` go in its scoped stylesheet (T014). The game's `spin` override equals Tailwind's default and is left out.

- [x] T006 Route group (R7):
  - move `app/page.tsx` to `app/(site)/page.tsx`;
  - create `app/(site)/layout.tsx` with the site's metadata, `StructuredData`, the PostHog
    provider, `PostHogPageView` and the GA/GTM scripts;
  - `app/layout.tsx` keeps `<html>`, `<body>`, the next-themes provider and the font variables.

  The site's URL stays `/`.

  Done: `app/page.tsx` → `app/(site)/page.tsx` (rename); `app/(site)/layout.tsx` has the site's metadata, GA/GTM, structured data and PostHog; `app/layout.tsx` keeps `<html>`, `<body>`, next-themes and `metadataBase`.

- [x] T007 Delivery 1 gate:
  - `yarn workspace @endzone/website run typecheck`, `run lint`, `run test` (7) and `run build`;
  - `yarn lint` and `yarn prettier --check .`;
  - the site's `/` in both languages, compared with T002's references: same screenshot, class
    dump and text.

  Commit.

  Done: website `typecheck` 0, `test` 7/7, `build` 0 (same routes, `/` still partially prerendered); `yarn lint` 0; Prettier flags only untracked tool files. The website's own `run lint` fails with `eslint: command not found` (eslint is a root dependency); `yarn lint` covers it. Site check without the user's stack: this worktree's production build on :3100 against redzoneboss.com at 1280×900 in en-US and pt-BR: same page text, same classes on every visible element (only `script`/`noscript` differ: production loads GA/GTM), and the screenshots differ only inside the game-preview image (0.04–0.14% of pixels, the image optimizer's recompression).

---

## Phase 3: User Story 2 - The whole game works under /jogar (Priority: P1) 🎯 MVP

**Goal**: every game screen is a page of the site app under `/jogar`, with the same content,
actions and look. `packages/frontend` is gone (Delivery 2).

**Independent Test**: the game's tests pass with the parity table complete; every screen works at
`/jogar/<screen>`, including on reload.

### Move the code

- [x] T008 [US2] `git mv` from `packages/frontend/src/` to `packages/website/game/`:
  - move `components`, `lib`, `hooks`, `services`, `styles`, `types` and `__tests__`, plus any
    other non-route folder that exists;
  - leave out `routes/`, `main.tsx`, `routeTree.gen.ts` and `viteEnv.d.ts`;
  - in the moved files, rewrite `@/` imports to `@game/`;
  - add `"@game/*": ["./game/*"]` to `packages/website/tsconfig.json`;
  - move `packages/frontend/public/*` to `packages/website/public/`, checking every name against
    the site's own files first; on a clash keep both under different names and point the game at
    its copy.

  Done: 280 files moved as renames (`components`, `hooks`, `lib`, `services`, `styles`, `__tests__`, `vitest.d.ts`); 142 files had `@/` rewritten to `@game/` (295 imports); `@game/*` added. `public/logo.png` is byte-identical to the site's, so the game uses the site's copy.

- [x] T009 [US2] `packages/website/package.json`:
  - dependencies: the game's runtime dependencies the website lacks (Radix checkbox, dialog,
    label, progress, select and tabs, `class-variance-authority` if missing, and `nuqs`);
  - devDependencies: Testing Library, `jsdom`, `msw` and `@vitest/coverage-v8`, at the versions
    the frontend uses;
  - then `yarn install`.

  Done: Radix dialog, progress, select and tabs, and nuqs (dependencies); Testing Library, jsdom, msw and coverage (devDependencies), at the versions the frontend resolved.

### Environment, session and paths

- [x] T010 [US2] Environment (contracts/environment.md):
  - `game/lib/env.ts` reads `process.env.NEXT_PUBLIC_*`, written out literally, and starts nothing
    at import;
  - the six live-game files that repeat `VITE_API_URL || …` read `apiUrl` from it;
  - `game/services/ovrService.ts` reads lazily;
  - `import.meta.env.DEV`/`PROD`/`MODE` become `process.env.NODE_ENV`;
  - `packages/shared/src/constants/app.ts` reads `process.env.NEXT_PUBLIC_API_URL`, drops the
    `import.meta` read and the `node:fs` port-file fallback, and keeps `API_URL` for Node;
  - `.env.example` documents the `NEXT_PUBLIC_*` names and drops the `VITE_*` ones.

  Done: `env.ts` reads the `NEXT_PUBLIC_*` names literally and starts nothing at import; its unused exports went with the import-time port discovery (`envPromise`, the dynamic-URL helpers, `isFeatureEnabled`, `baseUrl`). The six live-game files and `ovrService` read `env.apiUrl`. `shared/constants/app.ts` reads `NEXT_PUBLIC_API_URL` and keeps `API_URL`; its `import.meta` and `node:fs` branches are gone. `.env.example` uses the new names.

- [x] T011 [US2] `game/lib/supabase.ts`:
  - a lazy singleton created with `createBrowserClient` from `@supabase/ssr` (cookies), with
    `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
  - `game/lib/auth.tsx` keeps its API, and its end-to-end bypass reads `NEXT_PUBLIC_E2E_AUTH`
    (R4).

  Done: `createBrowserClient` from `@supabase/ssr` as a lazy singleton; the unused import-time `supabase` export is gone; the end-to-end flag is `NEXT_PUBLIC_E2E_AUTH`.

- [x] T012 [US2] `game/navigation/gamePaths.ts` holds every address in contracts/routes.md. Point
      the path constants at it: `lib/career/careerPaths.ts`, `components/career/careerTabs`,
      `hqLink/types.ts`, `divisionTable`, `rosterPulse`, `teamCalendar`, `noGamesView`,
      `scheduleView` and `protectedRoute`.

  Done: `game/navigation/gamePaths.ts` (`gamePaths`, `loginWithReturnUrl`, `isGameReturnUrl`, which also rejects dot segments and `//`), with 20 tests; every in-app path points at it.

- [x] T013 [US2] Replace TanStack Router APIs outside routes with `next/navigation` and `next/link`
      (R1):
  - `careerTabs`: `data-status` from `usePathname`, so the active style stays;
  - `hqLink`, `careerBar` and `careerProvider` (pathname);
  - `hqPage`, `hqDevTools`, `onboarding/helpMenu` and `hooks/useLiveGameBroadcast`;
  - `protectedRoute`: `router.replace` to sign-in with `returnUrl`;
  - `schedule/scheduleView` (pathname);
  - `standings/playerPerformance`: nuqs with the Next adapter.

  Done: no `@tanstack/react-router` import left; `careerTabs` sets `data-status` and `aria-current` from `usePathname`. `protectedRoute`'s `returnUrl` is now path plus query (TanStack's search object made `/roster[object Object]`).

### Styles, theme and shell

- [x] T014 [US2] `game/styles/globals.css`, scoped under the shell's class `.game-shell` (R6):
  - the light tokens that differ, the base rules and the component classes;
  - the `#root` rule becomes a rule on the shell;
  - nothing targets `:root`, `html` or `body`.

  Done, refined: Tailwind 3 accepts `@layer` only in a file with the `@tailwind` directives, and a separate stylesheet without layers would beat the utilities, so the game's styles live in `app/globals.css`, under `:where(.game-shell)` (same specificity as before) and `:root:not(.dark) .game-shell` for the light tokens; the game's `container`, Barlow on the shell and the old `body`/`#root` rules sit there too. `game/styles/globals.css` is gone; its test became `gameShellStyles.test.ts` (2 cases, seen failing with `overflow-x-hidden` on the shell).

- [x] T015 [US2] Theme:
  - retire `game/components/themeProvider`;
  - `game/components/themeSwitcher` uses `useTheme` from next-themes;
  - the moved theme tests assert the same outcomes (stored choice, class on `<html>`, system
    following the OS) against next-themes.

  Record the mapping in the parity table.

  Done: the switcher uses next-themes; the game's provider is gone; its 7 player-visible cases became `themeSwitcherTheme.test.tsx` against next-themes configured as `app/layout.tsx`; 3 internal cases not ported (parity table).

- [x] T016 [US2] `app/jogar/layout.tsx` (server):
  - metadata with `robots: noindex` (FR-013);
  - Barlow and Oswald through `next/font/google` as `--font-sans` and `--font-display` on the
    shell;
  - imports `game/styles/globals.css`;
  - renders `game/components/gameShell/gameShell.tsx`, a client component that renders its children
    only once mounted (R3), with the providers Auth, Franchise, Onboarding, the nuqs Next adapter
    and Career, the header from `__root.tsx` (logo, link to `/jogar`, theme switcher) and the
    career bar. The TanStack devtools go.

  Done: `app/jogar/layout.tsx` (title and description from the old `index.html`, `robots` noindex/nofollow, Barlow and Oswald through `next/font`) and `gameShell.tsx` (renders once mounted; Auth, Franchise, Onboarding, nuqs, header, Career, career bar). The header became `gameShell/components/gameHeader` with sign-out (T027), and `gameSessionGuard` wraps every screen but the entry, sign-in and sign-up in `ProtectedRoute` (FR-005, 5 tests), which the move had left only on `/jogar`.

- [x] T017 [US2] Screens: move each route component to `game/screens/<name>Screen/<name>Screen.tsx`,
      with its router APIs replaced:
  - `Route.useSearch` → `useSearchParams`;
  - `useParams` → `next/navigation`;
  - `Link`/`useNavigate` → `next/link`/`useRouter`;
  - addresses from `gamePaths`.

  Each `app/jogar/<screen>/page.tsx` renders its screen inside `Suspense`. The screens are login,
  signup, dashboard, franchise, roster, schedule, standings, `game/[gameId]`, profile, help and
  about. The game's home route (`routes/index.tsx`) is not ported (FR-006).

  Done: 11 screens moved as renames to `game/screens/*Screen/`, pages under `app/jogar/`. The "Back to Home" links went to the removed home page: signed-out screens now link to the site's `/`, signed-in ones to `/jogar`. Login and sign-up redirect in an effect (Next warns on `router.push` during render).

- [x] T018 [US2] `app/jogar/page.tsx`, the entry with the Guards of contracts/routes.md: no session
      → sign-in; session without franchise → franchise selection; session with franchise → the
      Central. Login accepts `returnUrl` only for paths under `/jogar`. Tests cover each guard and
      the `returnUrl` rule.

  Done: `entryScreen` implements the Guards, waiting for the franchise context to pick up the user; 7 tests, each seen failing.

### Tests

- [x] T019 [US2] `packages/website/vitest.config.ts`:
  - projects `site` (node, the existing tests) and `game` (jsdom, setup `game/__tests__/setup.tsx`,
    `@game` alias, the frontend's coverage thresholds);
  - `game/__tests__/mocks/nextNavigation.ts`: a shared mock of `useRouter`, `usePathname`,
    `useSearchParams` and `useParams`, and of `next/link` as `<a>`.

  Done: projects `site` (node) and `game` (jsdom, globals, the game's setup); `game/__tests__/mocks/nextNavigation.ts` and `__tests__/utils/siteThemeProvider.tsx`.

- [x] T020 [US2] Rewrite the 23 router-dependent test files (research R9) against that mock:
  - the 11 route tests become screen tests;
  - the hq (×4), liveGameBroadcast, helpMenu, protectedRoute, scheduleView,
    useLiveGameBroadcast (×2), careerProvider and careerBar tests (the last used a real router).

  Fill the parity table below as each file is rewritten: for every old case, the new case and the
  outcome both assert.

  Done: game 916/916 in 93 files: the old 885, minus 5 home-page cases (FR-006) and 3 theme-provider internals, minus the old stylesheet case and plus its 2 new ones, plus 38 new tests (gamePaths, entry, header, guard, sign-up). 87 rows in the parity table. Failure proofs: careerTabs active state, divisionTable link, login `returnUrl`, protectedRoute redirect.

### Remove the old app and wire the repository

- [x] T021 [US2] Remove the rest of `packages/frontend`: `package.json`, `vite.config.ts`,
      `index.html`, `vercel.json`, the tsconfigs, the tailwind and postcss configs,
      `components.json`, `routes/`, `main.tsx`, `routeTree.gen.ts` and `viteEnv.d.ts`. Run
      `yarn install`; the lockfile drops the workspace, Vite and TanStack Router.

  Done: `packages/frontend` removed; the lockfile drops 462 lines (TanStack Router, its plugin and devtools, `@vitejs/plugin-react`). Vite stays: Vitest runs on it.

- [x] T022 [US2] What must change with the package for the commit to be green (R11):
  - **root `package.json`**: `dev` drops FRONTEND; remove `dev:frontend`, `_dev:frontend`,
    `build:frontend`, `preview` and `test:frontend`; `dev:web` uses the website; `lint:arch` lists
    `packages/website/game` and `packages/website/app`; drop the `vite` resolution and keywords;
  - **CI**: `.github/workflows/ci.yml` drops `@endzone/frontend` from the matrix;
  - **TypeScript**: the root `tsconfig.json` references drop the frontend; `tsconfig.eslint.json`
    drops its tailwind config;
  - **ESLint**: `eslint.config.mjs` globs point at the website, and `eslint-legacy-debt.json`
    moves the 73 entries to the files' new paths, one for one;
  - **Architecture**: `.dependency-cruiser.cjs` (`no-backend-to-frontend` → `packages/website`) and
    `.madge.config.js`;
  - **Husky**: `.husky/scripts/run-related-tests.js` maps `packages/website`.

  Done: root scripts (`dev` without FRONTEND, the frontend scripts removed, `lint:arch` on `packages/website/game` and `app`; the `vite` resolution stays for Vitest; root `nuqs` moved to the website), CI matrix, tsconfig references, ESLint globs plus `import/internal-regex: ^@game/`, debt entries 136 → 133 (70 moved one for one; dropped with their files: the removed home page, the retired theme provider and a `saveGameResult.ts` that no longer existed on `main`), dependency-cruiser, madge and the husky mapping.

- [x] T023 [US2] Delivery 2 gate:
  - `yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`,
    `yarn test`, `yarn build` and `yarn lint:arch`;
  - the website's total is 7 plus the game's, with the game's matching T001's frontend count
    except where the parity table maps one case to several;
  - `git diff main -M --stat -- packages/website/game` shows the moves as renames.

  Commit.

  Done: `yarn install --immutable`, `yarn typecheck`, `yarn lint` (after `--fix` of import order in 7 files), `yarn lint:arch`, `yarn build` (every `/jogar` route static, the live game partially prerendered) and Prettier, all 0. Tests: website 930 (site 14, game 916), shared 937, backend 1,447 passed and 3 skipped. The browser check is T034.

**Checkpoint**: the game runs under `/jogar` from the site app. The browser check is T034, after
every story, so the user switches stacks only once.

---

## Phase 4: User Story 1 - From the site into the game (Priority: P1)

**Goal**: the site's header and hero lead to the game, reading the session (Delivery 3).

**Independent Test**: signed out, the button reads "Jogar"/"Play"; signed in, "Continuar"/"Continue";
both lead to `/jogar`.

- [x] T024 [P] [US1] `packages/website/lib/i18n.ts`: `playGame` ("Jogar"/"Play") and
      `continueGame` ("Continuar"/"Continue") in both languages.

  Done: `playGame` and `continueGame` in both languages.

- [x] T025 [P] [US1] `packages/website/lib/readGameSession.ts`: reads the session with the server
      client (`lib/supabase/server.ts`, `getClaims`) and returns whether one is present. A missing
      configuration or any error counts as no session. Tests with the client mocked.

  Done: `lib/readGameSession.ts` reads `getClaims` through the cookie-based server client; no configuration, a client error or failed claims count as no session. 5 tests.

- [x] T026 [US1] `packages/website/components/gameButton/gameButton.tsx`:
  - a server component that links to `/jogar` with the label from the session and the language,
    in the site's button style;
  - used in `components/header/header.tsx` and `components/landingHero/landingHero.tsx`;
  - the label choice is a pure function with its tests.

  Done: `components/gameButton/` (`gameButton.tsx`, `gameButtonLabel.ts` with 2 tests, `types.ts`): a small button in the header's nav before Contact, a large one in the hero between the description and the signup form, both to `/jogar`.

---

## Phase 5: User Story 3 - Account in and out of the game (Priority: P1)

**Goal**: sign-up, sign-in and sign-out under `/jogar`, followed by the site (Delivery 3).

**Independent Test**: sign out from any game screen and land on `/` with "Jogar"; sign up and be
signed in under `/jogar`.

- [x] T027 [US3] Sign-out in the game's header (`gameShell`), shown when signed in:
  - it calls `auth.signOut()` and then does a full navigation to `/`;
  - tests assert the call and the navigation.

  Done with Delivery 2 (the removed home page held the game's only sign-out): `gameHeader` shows "Sign Out" (same look and `data-testid` as the home page's) when signed in, signs out and loads `/`; stays put if signing out fails. 5 tests; the redirect test fails with the target swapped.

- [x] T028 [US3] `game/lib/auth.tsx` `signUp` passes `emailRedirectTo: <origin>/jogar`, asserted by
      a test.

  Done with Delivery 2: `emailRedirectTo: <origin>/jogar`, asserted by `authSignUp.test.tsx`.

- [x] T029 [US3] Delivery 3 gate: the website's typecheck, lint, test and build, plus
      `yarn lint` and `yarn prettier --check .`. Commit.

  Done: T023's gates ran with these files in the tree (typecheck, lint, website tests 930 including site 14, build). Committed as the site button alone; T027 and T028 went with Delivery 2.

---

## Phase 6: User Story 4 - One application to run and publish (Priority: P2)

**Goal**: the repository knows only the one app (Delivery 4).

**Independent Test**: `yarn dev` runs shared, the game's server and the site app; `yarn build`
produces one output with the site and the game; nothing refers to `packages/frontend` or port 5173
outside the historical docs.

- [x] T030 [P] [US4] Remove `start-endzone.mjs`, `start-endzone.sh` and the `launch*` scripts
      (user, 2026-10-09), and every reference to them. Update `scripts/check-deps.sh` and
      `scripts/verify-build.sh` to the website.

  Done with Delivery 2 (the launcher built the removed package): `start-endzone.*` and `launch*` removed; `scripts/check-deps.sh` and `scripts/verify-build.sh` point at the website.

- [x] T031 [P] [US4] End-to-end tests:
  - `playwright.config.ts`: `baseURL` `http://localhost:3000`; the second `webServer` runs
    `yarn dev:website` with `NEXT_PUBLIC_E2E_AUTH=1` and `NEXT_PUBLIC_API_URL`;
  - `tests/*.spec.ts`: paths under `/jogar`; `home.spec.ts` tests the `/jogar` entry;
  - `tests/helpers.ts` comments point at `game/lib/auth.tsx`.

  Done: `baseURL` :3000; the second web server runs `yarn dev:website` with `NEXT_PUBLIC_E2E_AUTH=1` and `NEXT_PUBLIC_API_URL`, waiting on `/jogar/login`. Paths under `/jogar`. The two signed-in auth cases asserted the removed home page; they now assert the entry landing on franchise selection with the header's sign-out, and sign-out landing on `/` with `/jogar` asking for a sign-in again. `home.spec.ts` became `entry.spec.ts` (the site's Play button, its link to sign-in, a game screen asking for a sign-in with `returnUrl`). ESLint and Prettier clean; running them needs ports 3000 and 3001 free (T034/T035).

- [x] T032 [P] [US4] `supabase/config.toml`: `site_url = "http://localhost:3000/jogar"` and
      `additional_redirect_urls` for `http://localhost:3000/jogar/**` and
      `http://127.0.0.1:3000/jogar/**`.

  Done: `site_url` `http://localhost:3000/jogar`; redirects `http://localhost:3000/jogar/**` and `http://127.0.0.1:3000/jogar/**`. Applying it needs the local Supabase restarted (T039).

- [x] T033 [US4] Docs (R11):
  - `README.md` (stack, workspaces, development, deployment, tests), `CLAUDE.md`, `AGENTS.md`,
    `CONTRIBUTING.md` and `.cursorrules`;
  - `docs/STYLE_GUIDE.md` (drop the TanStack route exception), `docs/TESTING.md`,
    `docs/E2E_COVERAGE.md`, `docs/PORT_MANAGEMENT.md` and `docs/RUNNING_PROJECT_GUIDELINES.md`;
  - `packages/shared/README.md`, `.claude/skills/validate.md` and
    `.claude/skills/finish-issue/SKILL.md` (port 5173 → 3000);
  - the constitution's quality gates, through `/speckit-constitution` as a PATCH (the website's
    typecheck covers the game's tests; the UI check is at `localhost:3000/jogar`).

  Historical docs stay as they are. Commit.

  Done: README, CLAUDE.md, AGENTS.md, CONTRIBUTING.md, `.cursorrules`, `docs/STYLE_GUIDE.md`, `docs/TESTING.md`, `docs/E2E_COVERAGE.md`, `docs/PORT_MANAGEMENT.md` (the launcher sections go with it), `docs/RUNNING_PROJECT_GUIDELINES.md`, `packages/shared/README.md` and two `.claude/skills` files; no mention of `packages/frontend`, :5173, `VITE_*`, TanStack or the launcher is left in them. Constitution 1.0.1 → 1.0.2 (PATCH): the index-file exception names Next's App Router files, and the quality gates drop the extra `tsc` in `packages/frontend` and check the UI at `localhost:3000/jogar`. Seen in those docs, older than this issue and left as they are: CONTRIBUTING's `docker compose up -d postgres`, `.cursorrules` prescribing barrels and `index.tsx`, `index.test.tsx` naming in `.claude/skills/validate.md`, and the port-discovery utilities nothing uses.

---

## Phase 6b: User Story 5 - The game stays closed until it is released (Priority: P1)

Added during implementation, at the user's request (spec FR-017, FR-018, research R13).

**Goal**: a `game` feature flag in the database opens or closes every `/jogar` address and the
site's button.

**Independent Test**: with the flag off, every game address answers 404 and the site shows no
button; with it on, the game works.

- [x] T040 [US5] `packages/backend/src/db/schema/featureFlags.ts` (`feature_flags`, RLS, a select
      policy for `anon` and `authenticated`) exported from `schema.ts`; `yarn db:generate` writes
      the migration; a data migration `supabase/migrations/<timestamp>_game_feature_flag.sql`
      inserts `('game', false)`. Apply both to the local database without a reset
      (`supabase migration up --local`) and check the policy with the publishable key.

  Done: `featureFlags.ts` (RLS on, `feature_flags_read` for `anon` and `authenticated`); `yarn db:generate --name feature_flags` wrote `20261010012318_feature_flags.sql` and its snapshot; `20261010012400_game_feature_flag.sql` inserts `('game', false)`. Applied locally with `supabase migration up --local` (no reset), then `NOTIFY pgrst, 'reload schema'`: with the publishable key the row reads `enabled: false`, an update changes no row and an insert is refused by RLS.

- [x] T041 [P] [US5] `packages/website/lib/gameAvailability.ts` with tests: on only when the row
      reads `enabled = true`; off for a missing row, an error or missing configuration; the answer
      is kept for 15 seconds.

  Done: `isGameOpen()` reads the row through `createApiClient`; off for a missing row, an error or no configuration; kept 15 s. 6 tests.

- [x] T042 [US5] `packages/website/proxy.ts` matching `/jogar` and `/jogar/:path*`: with the game
      off, the site's not-found page with status 404; on, the request passes. Tests for both.

  Done: `packages/website/proxy.ts` rewrites every `/jogar` request to `/404` (no route, so Next's not-found page with status 404) while the game is closed. 5 tests (`proxy.test.ts`, with the site project now collecting root tests). Live on the user's stack: with the row off `/jogar`, `/jogar/login` and `/jogar/roster` answer 404 and `/` 200; turned on in the local database, all answer 200 within 15 s, with no restart.

- [x] T043 [US5] `GameButton` renders nothing while the game is off; tests for both states.

  Done: `GameButton` returns nothing while the game is closed; 2 tests. Live: closed, the site has no link to `/jogar`; open, the header's and the hero's.

- [x] T044 [US5] Docs: README and CLAUDE.md say how the game is opened locally and in the real
      project.

  Done: CLAUDE.md (Local Supabase) and README (Website, The game on Vercel) say how the game is opened locally and, when released, in the real project's SQL Editor.

- [x] T045 [US5] Gates (website typecheck, tests, build; `yarn lint`, Prettier; backend tests on
      the new migration; `yarn db:generate` writes nothing more), then commit.

  Done: `yarn typecheck`, `yarn lint`, Prettier, website build 0; `yarn db:generate` writes nothing more and `db:check-migrations main` passes; website tests 943 (site 27, game 916); backend 1,446 passed and 3 skipped with the QB sneak flake, which then passed alone twice. The local `game` row stays on for T034.

---

## Phase 7: Polish & Cross-Cutting Concerns (Delivery 5)

- [x] T034 Quickstart steps 3 to 5, in the browser:
  - the user stops the `main` stack and runs `yarn dev` from this worktree; agents never start it;
  - compare every screen with T002's references, and check reloads and direct addresses;
  - play the live game to "Sim to End", without Continue to Next Week;
  - check the site button in both states, the guards, sign-out, a test sign-up (delete the user
    afterwards) and `noindex`.

  Pass means no console error and no difference other than the address, the removed home page and
  the sign-out control. Then the user moves the stack back to `main`.

  Done, on the user's stack from this worktree with the local `game` flag on, in a headless browser at 1280×1400. Every screen matches its T002 reference except the header's Sign Out, the Next dev badge and live data. Direct addresses (`/jogar/dashboard`, `/jogar/roster`, the live game) load as they are. The live game ran from the coin toss to "Sim to End" and the Game Final card (GB 21, CLE 16); the play-by-play panel matches the reference; no Continue to Next Week. Sign-out lands on `/` with no `sb-` cookie left; the site shows "Jogar" ("Play" for English) in the header and the hero, "Continuar" with a session; `/jogar` → `/jogar/login`, `/jogar/roster` → `/jogar/login?returnUrl=%2Fjogar%2Froster`, and a form sign-in there lands on `/jogar/roster`; every `/jogar` page has `noindex, nofollow`. The test sign-up found a crash: once the sign-up signs the player in, the screen throws "Rendered fewer hooks than expected", because `signupScreen` and `loginScreen` returned `null` for a signed-in user before their `handleSubmit` `useCallback`. The old `signup.tsx` and `login.tsx` on main do the same, hidden by the `react-hooks/rules-of-hooks` entries of `eslint-legacy-debt.json`. Fixed by moving that return below the hooks; one new test per screen (the session arriving while the form is open) fails without the fix with that error, and both files left the debt list. After the fix a sign-up lands on franchise selection with no console error. Both test users were deleted from the local database (`auth.users`, `public.users`, `user_settings`). Console errors over the walkthrough: 0.

- [x] T035 Quickstart step 6:
  - `yarn workspace @endzone/website run build`, then `npx next start -p 3100`;
  - reload every `/jogar` address, then stop the server;
  - `bash scripts/deployWebsite.sh --dry-run`.

  Done: `next build` and `next start -p 3100` from this worktree. Every `/jogar` address, live game included, answers 200 with `robots: noindex, nofollow`; `/` keeps `index, follow`; the old root addresses `/dashboard` and `/login` answer 404. In a headless browser, with the local `NEXT_PUBLIC_SUPABASE_*` exported (a production build reads `.env`, which has only the old `VITE_*` names, so without them the game runs unconfigured and lets everyone in, as before): `/jogar/roster` → `/jogar/login?returnUrl=%2Fjogar%2Froster`, `/jogar` → `/jogar/login`, and the site shows "Jogar" in the header and the hero; no console error. The deploy dry run publishes `origin/main`, so it moves to after the merge (T039).

- [x] T036 `yarn prettier --write` on the changed files, then every gate at the tip through
      `rtk proxy`, judged by exit code (quickstart step 1). Compare the totals with T001; rerun a
      known backend flake alone before reading anything into it.

  Done at `ac9096e`, each through `rtk proxy` and judged by exit code: `yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, Prettier on every file changed against main, `yarn build` and `yarn test`, all 0. Tests: backend 1,447 passed and 3 skipped, shared 937, website 945 (site 27, game 918). Against T001: shared unchanged; backend the same 1,447 cases, with no flake this run; site 7 → 27 (button, its label, session read, availability, proxy); game 885 → 918, which is T020's 916 plus the two hook-order tests of T034.

- [x] T037 Self-review of `git diff main -M`:
  - every hunk maps to an FR in a scope map recorded under this task;
  - the parity table is complete (quickstart step 2);
  - no tool folders are staged.

  Done. The hunks map as follows:
  - FR-001, FR-015 (one app, one address): root `package.json`, `tsconfig.json`, `tsconfig.eslint.json`, `yarn.lock`, `.github/workflows/ci.yml`, `.husky/scripts/run-related-tests.js`, `.dependency-cruiser.cjs`, `.madge.config.js`, `eslint.config.mjs`, `scripts/check-deps.sh`, `scripts/verify-build.sh`, `.env.example`, the website's `package.json`, `next.config.ts`, `tailwind.config.ts`, `vitest.config.ts` and `tsconfig.json` (now on the repository's strict base, which accounts for the one-line type fixes in `signupForm/types.ts`, `themeSwitcher.tsx`, `dropdownMenu.tsx`, `wrapperLink.tsx`, `rateLimit.ts` and `validations.ts`), `packages/shared/src/constants/app.ts`, and the removed launcher.
  - FR-002, FR-009, FR-010 (the screens as pages): `app/jogar/**`, `app/layout.tsx`, `app/(site)/layout.tsx`, the scoped game section of `app/globals.css`, every move into `game/**`, `game/navigation/gamePaths.ts`, `game/lib/env.ts`, `game/lib/supabase.ts`, `careerTabs`, `careerPaths`, `hqLink/types.ts`, and the deletion of `packages/frontend`.
  - FR-003, FR-004: `components/gameButton/**`, `header.tsx`, `landingHero.tsx`, `lib/i18n.ts`, `lib/readGameSession.ts`, `game/screens/entryScreen`.
  - FR-005: `gameSessionGuard`. FR-006: the removed home route and its test. FR-007: `loginScreen`, `signupScreen`, `auth.tsx` (`emailRedirectTo`), `supabase/config.toml`. FR-008: `gameHeader`. FR-013: `app/jogar/layout.tsx`.
  - FR-011: the rewritten and new game tests, `game/__tests__/mocks/nextNavigation.ts`, `siteThemeProvider.tsx`, `playwright.config.ts`, `tests/*.spec.ts`.
  - FR-016: `eslint-legacy-debt.json` only moves entries to the new paths and loses 5 (136 → 131); none is added.
  - FR-017, FR-018: `featureFlags.ts`, `schema.ts`, the two migrations and the snapshot and journal, `lib/gameAvailability.ts`, `proxy.ts`.
  - FR-015 (guides): README, CLAUDE.md, AGENTS.md, CONTRIBUTING.md, `.cursorrules`, `docs/{STYLE_GUIDE,TESTING,E2E_COVERAGE,PORT_MANAGEMENT,RUNNING_PROJECT_GUIDELINES}.md`, `packages/shared/README.md`, `.claude/skills/{finish-issue/SKILL,validate}.md`, the constitution (1.0.2).

  No tool folder is in the diff. The parity table has 87 rows (quickstart step 2). A read-only review of the moved game code found no other defect: every page imports one client screen inside `Suspense`; the shell renders only after mount; every hook comes before the first early return (`liveGameScreen`'s debt entry is the `useMockData` naming false positive); every link goes through `gamePaths`. Seen and left as they are: the old dev port discovery is gone from `game/lib/env.ts`, which changes nothing, since it asked port 3001 itself and so never found a backend that had moved; the historical docs R11 keeps still name `packages/frontend` and 5173; the stray `CoinTossModal/index.test.tsx.backup` moved with its folder unchanged.

- [x] T038 Record the results under each task and push (the pre-push hook must print test totals).
      Open the PR titled `RED-46: Servir o jogo no mesmo domínio do site (redzoneboss.com/jogar)`.

  Done: pushed at `830ad24` after the pre-push hook's full suite passed; PR #17. Playwright E2E was not run locally, because it needs ports 3000 and 3001 free while the user's stack held them.

- [ ] T039 After the merge, the user's steps (quickstart step 7):
  - restart the local Supabase;
  - add `NEXT_PUBLIC_API_URL` to the Vercel project;
  - add `https://redzoneboss.com/jogar/**` to the real Supabase project's redirect URLs;
  - `yarn deploy:website`.

  The game goes live with RED-18 (its server) and RED-53 (token checks).

---

## Test parity table (FR-011)

Filled by T015 and T020. One row per old case that was rewritten.

| Old file › case                                                                                                                                                                       | New file › case                                                                                                                                                         | Outcome asserted by both                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should provide theme context to children                                                                    | not ported: the provider is gone; next-themes' own API                                                                                                                  | –                                                                                                                                                                                             |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should throw error when useTheme is used outside provider                                                   | not ported: the provider is gone; next-themes' own API                                                                                                                  | –                                                                                                                                                                                             |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should apply light theme class to document                                                                  | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › puts the light class on html when Light is chosen                                        | class `light` on `<html>`, not `dark`                                                                                                                                                         |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should apply dark theme class to document                                                                   | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › puts the dark class on html when Dark is chosen                                          | class `dark` on `<html>`, not `light`                                                                                                                                                         |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should save theme to localStorage when changed                                                              | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › saves the choice to localStorage under theme                                             | choosing dark stores `theme` = `dark` in localStorage                                                                                                                                         |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should load theme from localStorage on mount                                                                | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › loads the saved choice on mount                                                          | a saved `dark` is the theme after mount (the switcher shows Dark)                                                                                                                             |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should resolve system theme to light when prefers light                                                     | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › follows a light system preference                                                        | `system` with a light OS: resolved theme `light`, class `light` on `<html>`                                                                                                                   |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should resolve system theme to dark when prefers dark                                                       | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › follows a dark system preference                                                         | `system` with a dark OS: resolved theme `dark`, class `dark` on `<html>`                                                                                                                      |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should provide defaultTheme as system                                                                       | `packages/website/game/components/themeSwitcher/themeSwitcherTheme.test.tsx` › starts on System when nothing is saved                                                   | with nothing saved the theme is `system`                                                                                                                                                      |
| `packages/frontend/src/components/themeProvider/themeProvider.test.tsx` › should accept custom defaultTheme                                                                           | not ported: the provider is gone; next-themes' own API; the default is fixed to `system` by `app/layout.tsx`                                                            | –                                                                                                                                                                                             |
| `packages/frontend/src/components/themeSwitcher/themeSwitcher.test.tsx` › all 9 cases                                                                                                 | `packages/website/game/components/themeSwitcher/themeSwitcher.test.tsx` › the same 9 cases                                                                              | same assertions; the game ThemeProvider with `defaultTheme="light"` → next-themes configured as in `app/layout.tsx`, with `light` saved                                                       |
| `packages/frontend/src/routes/index.test.tsx` › season auto-redirect › redirects to the dashboard when an active season exists                                                        | removed with the home page (FR-006)                                                                                                                                     | –                                                                                                                                                                                             |
| `packages/frontend/src/routes/index.test.tsx` › season auto-redirect › stays put when the season is still upcoming                                                                    | removed with the home page (FR-006)                                                                                                                                     | –                                                                                                                                                                                             |
| `packages/frontend/src/routes/index.test.tsx` › season auto-redirect › never checks the season without a selected franchise                                                           | removed with the home page (FR-006)                                                                                                                                     | –                                                                                                                                                                                             |
| `packages/frontend/src/routes/index.test.tsx` › season auto-redirect › does not redirect when the season lookup fails                                                                 | removed with the home page (FR-006)                                                                                                                                     | –                                                                                                                                                                                             |
| `packages/frontend/src/routes/index.test.tsx` › sign out › calls signOut when the button is clicked                                                                                   | → T027 (sign-out in the game header)                                                                                                                                    | –                                                                                                                                                                                             |
| `packages/frontend/src/components/career/careerBar/careerBar.test.tsx` › has exactly the HQ, Roster, Schedule and Standings tabs                                                      | `packages/website/game/components/career/careerBar/careerBar.test.tsx` › same case                                                                                      | tabs HQ, Roster, Schedule, Standings with hrefs `/jogar/dashboard`, `/jogar/roster`, `/jogar/schedule`, `/jogar/standings` (were `/dashboard`…); rendered at `/jogar/schedule`                |
| `packages/frontend/src/components/career/careerBar/careerBar.test.tsx` › marks the tab of %s as the current page (×4)                                                                 | `packages/website/game/components/career/careerBar/careerBar.test.tsx` › same case (×4)                                                                                 | at `/jogar/dashboard`, `/jogar/roster`, `/jogar/schedule`, `/jogar/standings` (were `/dashboard`…) that tab has `aria-current="page"` and no other does                                       |
| `packages/frontend/src/components/career/careerBar/careerBar.test.tsx` › renders nothing on %s (×8)                                                                                   | `packages/website/game/components/career/careerBar/careerBar.test.tsx` › same case (×8)                                                                                 | no career bar on `/jogar/game/abc`, `/jogar/login`, `/jogar/signup`, `/jogar/franchise`, `/jogar/profile`, `/jogar/help`, `/jogar/about` and `/jogar` (was `/`, the game root, now the entry) |
| `packages/frontend/src/components/career/careerBar/careerBar.test.tsx` › the other 7 cases (11 runs)                                                                                  | `packages/website/game/components/career/careerBar/careerBar.test.tsx` › the same 7 cases                                                                               | same assertions; rendered at `/jogar/dashboard` or `/jogar/roster` (were `/dashboard`, `/roster`); a real TanStack router in memory → the mocked `usePathname`                                |
| `packages/frontend/src/components/hq/divisionTable/divisionTable.test.tsx` › links to the standings                                                                                   | `packages/website/game/components/hq/divisionTable/divisionTable.test.tsx` › same case                                                                                  | the link has href `/jogar/standings` (was `/standings`)                                                                                                                                       |
| `packages/frontend/src/components/hq/divisionTable/divisionTable.test.tsx` › the other 4 cases                                                                                        | `packages/website/game/components/hq/divisionTable/divisionTable.test.tsx` › the same 4 cases                                                                           | same assertions; the TanStack `Link` mock dropped, `next/link` renders the `<a href>`                                                                                                         |
| `packages/frontend/src/components/hq/rosterPulse/rosterPulse.test.tsx` › links to the roster                                                                                          | `packages/website/game/components/hq/rosterPulse/rosterPulse.test.tsx` › same case                                                                                      | the link has href `/jogar/roster` (was `/roster`)                                                                                                                                             |
| `packages/frontend/src/components/hq/rosterPulse/rosterPulse.test.tsx` › the other 4 cases                                                                                            | `packages/website/game/components/hq/rosterPulse/rosterPulse.test.tsx` › the same 4 cases                                                                               | same assertions; the TanStack `Link` mock dropped, `next/link` renders the `<a href>`                                                                                                         |
| `packages/frontend/src/components/hq/teamCalendar/teamCalendar.test.tsx` › links to the schedule                                                                                      | `packages/website/game/components/hq/teamCalendar/teamCalendar.test.tsx` › same case                                                                                    | the link has href `/jogar/schedule` (was `/schedule`)                                                                                                                                         |
| `packages/frontend/src/components/hq/teamCalendar/teamCalendar.test.tsx` › the other 4 cases                                                                                          | `packages/website/game/components/hq/teamCalendar/teamCalendar.test.tsx` › the same 4 cases                                                                             | same assertions; the TanStack `Link` mock dropped, `next/link` renders the `<a href>`                                                                                                         |
| `packages/frontend/src/components/hq/weekGameCard/weekGameCard.test.tsx` › no games › says the regular season is complete, with the final record, position and a link to the schedule | `packages/website/game/components/hq/weekGameCard/weekGameCard.test.tsx` › same case                                                                                    | the link has href `/jogar/schedule` (was `/schedule`)                                                                                                                                         |
| `packages/frontend/src/components/hq/weekGameCard/weekGameCard.test.tsx` › the other 14 cases                                                                                         | `packages/website/game/components/hq/weekGameCard/weekGameCard.test.tsx` › the same 14 cases                                                                            | same assertions; the TanStack `Link` mock dropped, `next/link` renders the `<a href>`                                                                                                         |
| `packages/frontend/src/components/protectedRoute.test.tsx` › when not authenticated › should redirect to login page                                                                   | `packages/website/game/components/protectedRoute.test.tsx` › same case                                                                                                  | one redirect, replacing history, to `/jogar/login` (was `<Navigate to="/login">`)                                                                                                             |
| `packages/frontend/src/components/protectedRoute.test.tsx` › when not authenticated › should redirect to custom URL when redirectTo is specified                                      | `packages/website/game/components/protectedRoute.test.tsx` › same case                                                                                                  | the redirect goes to the `redirectTo` path `/custom-login`                                                                                                                                    |
| `packages/frontend/src/components/protectedRoute.test.tsx` › when not authenticated › should include returnUrl in redirect search params                                              | `packages/website/game/components/protectedRoute.test.tsx` › same case                                                                                                  | `returnUrl` = the path and query the visitor opened: `/jogar/protected?test=1` (was `/protected?test=1`)                                                                                      |
| `packages/frontend/src/components/protectedRoute.test.tsx` › the other 9 cases                                                                                                        | `packages/website/game/components/protectedRoute.test.tsx` › the same 9 cases                                                                                           | same assertions; `useLocation` mock → `usePathname`/`useSearchParams`                                                                                                                         |
| `packages/frontend/src/components/onboarding/helpMenu.test.tsx` › Quick Start Guide › navigates to /help and closes the menu                                                          | `packages/website/game/components/onboarding/helpMenu.test.tsx` › Quick Start Guide › navigates to /jogar/help and closes the menu                                      | goes to `/jogar/help` (was `/help`) and the menu closes                                                                                                                                       |
| `packages/frontend/src/components/onboarding/helpMenu.test.tsx` › Replay Tutorial › resets the tutorial then navigates to the dashboard                                               | `packages/website/game/components/onboarding/helpMenu.test.tsx` › same case                                                                                             | tutorial reset once, then goes to `/jogar/dashboard` (was `/dashboard`)                                                                                                                       |
| `packages/frontend/src/components/onboarding/helpMenu.test.tsx` › Replay Tutorial › starts the franchise-selection tutorial after the navigation delay                                | `packages/website/game/components/onboarding/helpMenu.test.tsx` › same case                                                                                             | goes to `/jogar/dashboard`; `franchise-selection` starts only after 500 ms                                                                                                                    |
| `packages/frontend/src/components/onboarding/helpMenu.test.tsx` › Replay Tutorial › does not navigate when resetting the tutorial fails                                               | `packages/website/game/components/onboarding/helpMenu.test.tsx` › same case                                                                                             | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called; the button is back to Replay Tutorial                                                               |
| `packages/frontend/src/components/onboarding/helpMenu.test.tsx` › menu toggle › the 2 cases                                                                                           | `packages/website/game/components/onboarding/helpMenu.test.tsx` › the same 2 cases                                                                                      | same assertions; router mock → `next/navigation`                                                                                                                                              |
| `packages/frontend/src/components/liveGameUi/liveGameBroadcast.test.tsx` › all 7 cases                                                                                                | `packages/website/game/components/liveGameUi/liveGameBroadcast.test.tsx` › the same 7 cases                                                                             | same assertions; router mock → `next/navigation`                                                                                                                                              |
| `packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › goToDashboard › navigates to /dashboard                                                             | `packages/website/game/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › goToDashboard › navigates to /jogar/dashboard                                         | goes to `/jogar/dashboard` (was `/dashboard`)                                                                                                                                                 |
| `packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › goToDashboard › is the same callback handed to usePostGameAdvance                                   | `packages/website/game/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › same case                                                                             | the post-game callback goes to `/jogar/dashboard` and is the same function as `goToDashboard`                                                                                                 |
| `packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › the other 7 cases                                                                                   | `packages/website/game/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` › the same 7 cases                                                                      | same assertions; router mock → `next/navigation`                                                                                                                                              |
| `packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcastLifecycle.test.ts` › initializes the game once, not again on every re-render                                    | `packages/website/game/hooks/useLiveGameBroadcast/useLiveGameBroadcastLifecycle.test.ts` › same case                                                                    | same assertion; router mock → `next/navigation`                                                                                                                                               |
| `packages/frontend/src/lib/career/careerProvider.test.tsx` › all 6 cases                                                                                                              | `packages/website/game/lib/career/careerProvider.test.tsx` › the same 6 cases                                                                                           | same assertions; the paths gain `/jogar` (`/jogar/dashboard`, `/jogar/roster`, `/jogar/game/abc`, `/jogar/standings`, `/jogar/franchise`); `useRouterState` mock → `usePathname`              |
| `packages/frontend/src/components/schedule/scheduleView.test.tsx` › all 5 cases                                                                                                       | `packages/website/game/components/schedule/scheduleView.test.tsx` › the same 5 cases                                                                                    | same assertions; `useLocation` at `/schedule` → `usePathname` at `/jogar/schedule`                                                                                                            |
| `packages/frontend/src/routes/dashboard.test.tsx` › franchise guard › redirects to franchise selection when none is selected                                                          | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › same case                                                                                    | goes to `/jogar/franchise` (was `/franchise` with empty search)                                                                                                                               |
| `packages/frontend/src/routes/dashboard.test.tsx` › franchise guard › does not redirect while the franchise is still loading                                                          | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › same case                                                                                    | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/dashboard.test.tsx` › the week's game › shows the matchup and opens the game on Play                                                                    | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › same case                                                                                    | the card shows Saints; Play goes to `/jogar/game/<week 7 game id>` (was `/game/$gameId` with that id)                                                                                         |
| `packages/frontend/src/routes/dashboard.test.tsx` › the week's game › reopens the game in progress on Resume                                                                          | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › same case                                                                                    | Resume goes to `/jogar/game/<week 7 game id>`                                                                                                                                                 |
| `packages/frontend/src/routes/dashboard.test.tsx` › the week's game › links the blocks to their screens                                                                               | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › same case                                                                                    | Roster, Full schedule and Standings link to `/jogar/roster`, `/jogar/schedule`, `/jogar/standings` (were without `/jogar`)                                                                    |
| `packages/frontend/src/routes/dashboard.test.tsx` › the other 4 cases                                                                                                                 | `packages/website/game/screens/dashboardScreen/dashboardScreen.test.tsx` › the same 4 cases                                                                             | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`; the career provider at `/jogar/dashboard`                                                 |
| `packages/frontend/src/routes/dashboardStates.test.tsx` › HQ page states › says no games are left, with the final record and a link to the schedule                                   | `packages/website/game/screens/dashboardScreen/dashboardScreenStates.test.tsx` › same case                                                                              | Regular season complete, the final record, and View schedule links to `/jogar/schedule` (was `/schedule`)                                                                                     |
| `packages/frontend/src/routes/dashboardStates.test.tsx` › development tools › clears the team and opens the franchise selection on Change Team                                        | `packages/website/game/screens/dashboardScreen/dashboardScreenStates.test.tsx` › same case                                                                              | the team is cleared once, then goes to `/jogar/franchise?change=true` (was `/franchise` with `change: true`)                                                                                  |
| `packages/frontend/src/routes/dashboardStates.test.tsx` › the other 5 cases (8 runs)                                                                                                  | `packages/website/game/screens/dashboardScreen/dashboardScreenStates.test.tsx` › the same 5 cases                                                                       | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`; the career provider at `/jogar/dashboard`                                                 |
| `packages/frontend/src/routes/franchise.test.tsx` › already-selected guard › redirects to the dashboard when a franchise is already selected                                          | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | goes to `/jogar/dashboard` (was `/dashboard`)                                                                                                                                                 |
| `packages/frontend/src/routes/franchise.test.tsx` › already-selected guard › stays on the page when arriving with change: true                                                        | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | with `?change=true` the page shows and no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                               |
| `packages/frontend/src/routes/franchise.test.tsx` › already-selected guard › does not redirect while the franchise is still loading                                                   | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/franchise.test.tsx` › already-selected guard › does not redirect an unauthenticated user                                                                | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | the page shows and no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                   |
| `packages/frontend/src/routes/franchise.test.tsx` › selecting a franchise › persists the franchise and navigates to the dashboard on confirm                                          | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | the Packers are saved, then goes to `/jogar/dashboard`                                                                                                                                        |
| `packages/frontend/src/routes/franchise.test.tsx` › selecting a franchise › does not navigate when selectFranchise rejects                                                            | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › same case                                                                                    | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/franchise.test.tsx` › the other 3 cases                                                                                                                 | `packages/website/game/screens/franchiseScreen/franchiseScreen.test.tsx` › the same 3 cases                                                                             | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/game.$gameId.test.tsx` › error state › navigates back to the schedule from the error state                                                              | `packages/website/game/screens/liveGameScreen/liveGameScreen.test.tsx` › same case                                                                                      | Back to Schedule goes to `/jogar/schedule` (was `/schedule`)                                                                                                                                  |
| `packages/frontend/src/routes/game.$gameId.test.tsx` › the other 4 cases                                                                                                              | `packages/website/game/screens/liveGameScreen/liveGameScreen.test.tsx` › the same 4 cases                                                                               | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`; `gameId` from `useParams`                                                                 |
| `packages/frontend/src/routes/login.test.tsx` › redirect when already authenticated › goes to the root route by default                                                               | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › redirect when already authenticated › goes to the game entry by default                              | with no `returnUrl` goes to the game root: `/jogar` (was `/`)                                                                                                                                 |
| `packages/frontend/src/routes/login.test.tsx` › redirect when already authenticated › honors an internal returnUrl                                                                    | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › same case                                                                                            | goes to the given internal `returnUrl`: `/jogar/roster` (was `/roster`)                                                                                                                       |
| `packages/frontend/src/routes/login.test.tsx` › redirect when already authenticated › refuses an external returnUrl and falls back to the root                                        | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › redirect when already authenticated › refuses an external returnUrl and falls back to the game entry | `https://evil.example.com` is refused; goes to `/jogar` (was `/`)                                                                                                                             |
| `packages/frontend/src/routes/login.test.tsx` › successful sign-in › redirects to the resolved url after signIn succeeds                                                              | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › same case                                                                                            | signIn gets the email and password, then goes to `returnUrl` `/jogar/standings` (was `/standings`)                                                                                            |
| `packages/frontend/src/routes/login.test.tsx` › successful sign-in › does not redirect when signIn returns an error                                                                   | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › same case                                                                                            | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/login.test.tsx` › redirect when already authenticated › renders nothing while redirecting                                                               | `packages/website/game/screens/loginScreen/loginScreen.test.tsx` › same case                                                                                            | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/profile.test.tsx` › replay tutorial › resets the tutorial, goes to the dashboard, then restarts it                                                      | `packages/website/game/screens/profileScreen/profileScreen.test.tsx` › same case                                                                                        | tutorial reset, goes to `/jogar/dashboard` (was `/dashboard`), then `franchise-selection` restarts                                                                                            |
| `packages/frontend/src/routes/profile.test.tsx` › replay tutorial › does not navigate when resetTutorial rejects                                                                      | `packages/website/game/screens/profileScreen/profileScreen.test.tsx` › same case                                                                                        | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called; the tutorial does not restart                                                                       |
| `packages/frontend/src/routes/profile.test.tsx` › the other 5 cases                                                                                                                   | `packages/website/game/screens/profileScreen/profileScreen.test.tsx` › the same 5 cases                                                                                 | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/roster.test.tsx` › franchise guard › redirects to franchise selection when none is selected                                                             | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › same case                                                                                          | goes to `/jogar/franchise` (was `/franchise` with empty search)                                                                                                                               |
| `packages/frontend/src/routes/roster.test.tsx` › franchise guard › does not redirect while the franchise is still loading                                                             | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › same case                                                                                          | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/roster.test.tsx` › roster loading › fetches and renders the roster for the selected franchise                                                           | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › same case                                                                                          | the page shows, one roster request, and no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                              |
| `packages/frontend/src/routes/roster.test.tsx` › change franchise › clears the franchise and navigates with change: true                                                              | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › same case                                                                                          | the team is cleared once, then goes to `/jogar/franchise?change=true`                                                                                                                         |
| `packages/frontend/src/routes/roster.test.tsx` › change franchise › navigates only after clearFranchise resolves                                                                      | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › same case                                                                                          | no navigation until the clear resolves, then `/jogar/franchise?change=true`                                                                                                                   |
| `packages/frontend/src/routes/roster.test.tsx` › the other 2 cases                                                                                                                    | `packages/website/game/screens/rosterScreen/rosterScreen.test.tsx` › the same 2 cases                                                                                   | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/schedule.test.tsx` › franchise guard › redirects to franchise selection when none is selected                                                           | `packages/website/game/screens/scheduleScreen/scheduleScreen.test.tsx` › same case                                                                                      | goes to `/jogar/franchise` (was `/franchise` with empty search)                                                                                                                               |
| `packages/frontend/src/routes/schedule.test.tsx` › franchise guard › does not redirect while the franchise is still loading                                                           | `packages/website/game/screens/scheduleScreen/scheduleScreen.test.tsx` › same case                                                                                      | no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                                      |
| `packages/frontend/src/routes/schedule.test.tsx` › franchise guard › renders the page and does not redirect once a franchise is selected                                              | `packages/website/game/screens/scheduleScreen/scheduleScreen.test.tsx` › same case                                                                                      | the page shows and no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                   |
| `packages/frontend/src/routes/schedule.test.tsx` › header › navigates to the dashboard when the Dashboard button is clicked                                                           | `packages/website/game/screens/scheduleScreen/scheduleScreen.test.tsx` › same case                                                                                      | goes to `/jogar/dashboard` (was `/dashboard`)                                                                                                                                                 |
| `packages/frontend/src/routes/schedule.test.tsx` › the other 3 cases                                                                                                                  | `packages/website/game/screens/scheduleScreen/scheduleScreen.test.tsx` › the same 3 cases                                                                               | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/signup.test.tsx` › already authenticated › redirects to the root route                                                                                  | `packages/website/game/screens/signupScreen/signupScreen.test.tsx` › already authenticated › redirects to the game entry                                                | goes to the game root: `/jogar` (was `/`)                                                                                                                                                     |
| `packages/frontend/src/routes/signup.test.tsx` › anonymous visitor › shows the signup form without redirecting                                                                        | `packages/website/game/screens/signupScreen/signupScreen.test.tsx` › same case                                                                                          | the form shows and no navigation: `navigate` not called → neither `router.push` nor `router.replace` called                                                                                   |
| `packages/frontend/src/routes/signup.test.tsx` › the other 2 cases                                                                                                                    | `packages/website/game/screens/signupScreen/signupScreen.test.tsx` › the same 2 cases                                                                                   | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`                                                                                            |
| `packages/frontend/src/routes/standings.test.tsx` › header › navigates to the dashboard                                                                                               | `packages/website/game/screens/standingsScreen/standingsScreen.test.tsx` › same case                                                                                    | goes to `/jogar/dashboard` (was `/dashboard`)                                                                                                                                                 |
| `packages/frontend/src/routes/standings.test.tsx` › the other 10 cases                                                                                                                | `packages/website/game/screens/standingsScreen/standingsScreen.test.tsx` › the same 10 cases                                                                            | same assertions; `Route.options.component` → the screen component, router mock → `next/navigation`; nuqs through the same testing adapter                                                     |

---

## Dependencies & Execution Order

- **Setup**: T001, then T002. T002 needs the user's `main` stack and must happen before T034.
- **Delivery 1 (T003–T007)**: T003 first. T004, T005 and T006 in any order; T005 and T006 both
  touch `app/layout.tsx`, so run them one after the other. T007 last.
- **US2 (T008–T023)**:
  - T008 → T009 → T010, T011, T012;
  - then T013 (needs T012);
  - T014, T015 and T016 (T016 needs T014);
  - T017 (needs T012, T013, T016), then T018;
  - T019 → T020;
  - T021 → T022 → T023.
- **US1 (T024–T026)** and **US3 (T027–T028)**: after US2. T024 and T025 in parallel; T026 after
  both. T029 closes Delivery 3.
- **US4 (T030–T033)**: after Delivery 3.
- **US5 (T040–T045)**: after US4; T034 runs with the flag on in the local database. T030, T031 and T032 in parallel; T033 last.
- **Polish**: T034 → T035 → T036 → T037 → T038. T039 comes after the merge.

## Parallel Example

```bash
# Delivery 1, after T003:
Task: "next.config.ts transpilePackages and the shared dependency (T004)"
Task: "tailwind.config.ts with the game's theme and globs (T005)"

# US1:
Task: "i18n labels (T024)"
Task: "readGameSession with tests (T025)"

# US4:
Task: "remove the launcher (T030)"
Task: "Playwright on :3000/jogar (T031)"
Task: "supabase/config.toml redirects (T032)"
```

## Implementation Strategy

- **One PR** for the issue, with a commit at each delivery: Delivery 1, US2, then US1 and US3
  together, US4, and the recorded results.
- **MVP**: Delivery 2 (US2). The game playable under `/jogar` from the site app is the core of the
  issue. US1 and US3 make it reachable from the site, and US4 cleans up around it.
- **Stop and ask** when:
  - a screen differs from its reference in anything other than the accepted differences;
  - a test cannot keep its outcome under the new router;
  - a gate fails for a reason research.md does not explain.

  Never loosen a test or add a lint exemption (FR-016).
