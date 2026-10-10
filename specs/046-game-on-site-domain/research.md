# Research: The Game Inside the Site, at /jogar

Checked on 2026-10-09 at `7ffedcc` (RED-47 merged). Four read-only inventories ran over the
worktree, of the game (`packages/frontend`), the site (`packages/website`), authentication, and
everything outside the game that refers to it. Probes ran on copies or temporary files that were
removed.

## R1. What ties the game to its router and build tool

- **Findings**: 209 source files (124 `.tsx`, 85 `.ts`, about 24k lines) and 89 test files (about
  846 cases).
  - **Routes**: 13 route files. None uses `beforeLoad` or `loader`; every guard is a client effect
    that navigates.
  - **Router APIs outside routes**:
    - `Link`: 36 uses in 11 files;
    - `useNavigate`: 14 files;
    - `useRouterState`, `useLocation` (pathname): 4 files;
    - `Navigate`: 1;
    - `Route.useSearch`: franchise and login; `useParams`: the live game.
  - **Search params through nuqs**: standings (5 keys) and player performance (1 key).
  - **Absolute paths**: written inline or in constants:
    - `careerTabs.tsx` and `lib/career/careerPaths.ts`;
    - `hqLink/types.ts`, `divisionTable.tsx`, `rosterPulse.tsx`, `teamCalendar.tsx`,
      `noGamesView.tsx`;
    - `scheduleView.tsx`, `protectedRoute.tsx`.
  - **Vite-only reads**: `import.meta.env` in `lib/env.ts`, `__root.tsx`, `services/ovrService.ts`,
    six live-game files that repeat `VITE_API_URL || 'http://localhost:3001/api'`, and
    `packages/shared/src/constants/app.ts`.
  - **Code that runs at import**: `lib/env.ts` starts a fetch, `lib/supabase.ts` creates the client,
    `services/ovrService.ts` reads the environment, and shared's `API_BASE_URL` can
    `require('node:fs')`.
  - **Styling**: Tailwind 3.4 with shadcn HSL tokens, `redzone.*` colors, Oswald (`font-display`)
    and Barlow (`font-sans`) from a Google Fonts link in `index.html`, and a 399-line
    `globals.css` with `:root`, `.dark`, component classes and a `#root` rule.
  - **Tests**: 23 files (about 166 cases) mock or render TanStack Router; 66 files (about 680 cases)
    do not touch it. The setup uses jsdom, jest-dom and msw (`onUnhandledRequest: 'error'`).
  - **Not rendered by the app**: `protectedRoute`, `HelpMenu`, `TutorialOverlay` and
    `TutorialTooltip`. The tutorial is disabled (`isFirstTimeUser` is always false).
- **Decision**: the router-independent code moves as it is. Every router API is replaced by Next's
  equivalent:
  - `Link` → `next/link`;
  - `useNavigate` → `useRouter().push/replace`;
  - pathname reads → `usePathname`;
  - `Route.useSearch` → `useSearchParams`;
  - `useParams` → `useParams` from `next/navigation`;
  - the nuqs adapter → `nuqs/adapters/next/app`.

  `careerTabs`' active style read the `data-status` attribute TanStack's `Link` adds; it becomes an
  explicit `data-status` derived from `usePathname`, so the look stays.

- **Alternatives rejected**: mounting the current single-page app inside a Next page. It was the
  smaller change, but the user chose the rebuild (spec Clarifications).

## R2. Where the game lives in the site

- **Decision**:
  - **Pages**: in `packages/website/app/jogar/` (`page.tsx`, `layout.tsx`, one folder per screen).
  - **Game code**: everything that is not a page (components, lib, hooks, services, styles, tests)
    moves to `packages/website/game/` with the alias `@game/*`. It keeps the camelCase names, the
    style guide and the `@/` imports, rewritten to `@game/` by a mechanical replace.
  - **Site code**: keeps `@/` for its own `components/` and `lib/`.
  - **Two UI kits**: the game keeps its own `components/ui`; it has variants the site's kit lacks,
    such as `gradient` on Button.
- **Rationale**: a separate folder keeps the two UI kits and the two `lib/` folders from mixing.
  Pages stay thin, and the move shows in git as renames.
- **Alternatives rejected**: merging both apps' `components/` and `lib/` now. It means more
  conflicts and decisions with no gain for the player.

## R3. Rendering the game in Next

- **Findings**: the site sets `cacheComponents: true`. It renders on the server and wraps dynamic
  parts in `Suspense`. The game is client-only: its session is read in the browser, it calls its
  server from the browser, and it uses localStorage and the fullscreen API.
- **Decision**:
  - Every game page is a Client Component.
  - The `/jogar` layout wraps them in a game shell. The shell holds the game's providers (auth,
    franchise, onboarding, career, nuqs), its header and the career bar, and renders the pages
    only once mounted in the browser. On the server the game area renders the shell's empty frame.
  - Code that runs at import becomes lazy: the environment read, the auth client and the OVR
    service.
- **Rationale**: the game has nothing to render on the server, since every screen needs the player's
  session and data from the game's server. Rendering only in the browser keeps the game's behavior
  exactly as today.

## R4. Session shared by the site and the game

- **Findings**: the game's client uses `@supabase/supabase-js` with the session in localStorage
  (`sb-<ref>-auth-token`), PKCE and `detectSessionInUrl`. The site already has `@supabase/ssr`
  browser and server clients that keep the session in cookies; both are unused. Nothing sets
  `emailRedirectTo`. Local email confirmations are off, so signing up signs the player in.
- **Decision**:
  - **Game client**: moves to `createBrowserClient` from `@supabase/ssr`, so the session lives in
    cookies on the whole domain.
  - **Site button**: the header and hero are already async and behind `Suspense`. They read the
    session with the server client (`getClaims`) and render "Jogar" or "Continuar".
  - **No proxy**: no middleware refreshes cookies. The game's client refreshes them while it is
    open. A stale session shows "Continuar", and `/jogar` then asks the player to sign in (spec
    edge case).
  - **Sign-up**: passes `emailRedirectTo` to `/jogar`.
  - **Sign-out**: clears the cookies and does a full navigation to `/`, so the site's header
    renders again without the session.
- **Consequence**: a session stored in localStorage today is not migrated; a developer signs in once
  after the change. The game was never public, so no player is affected.
- **Alternatives rejected**:
  - a client-side button that reads localStorage: the label would flash and change after load;
  - a proxy refreshing cookies on every request: more moving parts than the label needs.

## R5. Environment variables

- **Decision**:

  | Before                              | After                                                             |
  | ----------------------------------- | ----------------------------------------------------------------- |
  | `VITE_API_URL`                      | `NEXT_PUBLIC_API_URL`                                             |
  | `VITE_SUPABASE_URL`                 | `NEXT_PUBLIC_SUPABASE_URL` (the site's existing name)             |
  | `VITE_SUPABASE_ANON_KEY`            | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the site's existing name) |
  | `VITE_E2E_AUTH`                     | `NEXT_PUBLIC_E2E_AUTH`                                            |
  | `import.meta.env.DEV`/`PROD`/`MODE` | `process.env.NODE_ENV`                                            |
  - The six live-game files that repeat the API default read one `apiUrl` from the game's `env`
    module.
  - `packages/shared/src/constants/app.ts` reads `process.env.NEXT_PUBLIC_API_URL`, written out
    literally so Next inlines it. Its `node:fs` port-file fallback goes away: it served the old
    launcher only and cannot enter a browser bundle. Only the game imports `API_BASE_URL` today.
  - The site's `next.config.ts` adds `transpilePackages: ['@endzone/shared']`, because shared
    publishes TypeScript.

## R6. Styles, fonts and theme

- **Findings**:
  - **Tokens**: both apps use Tailwind 3.4.19 and the same token names. The dark values are
    identical. Thirteen light values differ slightly:
    - the game has `--foreground: 0 0% 9%`, the site `0 0% 3.9%`;
    - the game has its own chart colors;
    - border, input, muted and secondary also differ.
  - **Theme**: both store it under the localStorage key `theme` and put a `light`/`dark` class on
    `<html>`. The site uses next-themes; the game uses its own provider.
  - **Fonts**: the site uses Geist; the game uses Barlow and Oswald.
- **Decision**:
  - **One Tailwind config**: the site's, extended with the game's colors, keyframes and font
    families, and with content globs covering `game/**` and `app/jogar/**`.
  - **Fonts**: families come from CSS variables. The site sets them to Geist and the game shell to
    Barlow and Oswald, both through `next/font`.
  - **Scoping**: the game's stylesheet is scoped under the game shell's class. Its light tokens,
    base rules and component classes never target `:root`, `html` or `body`, so nothing leaks into
    the site after a visit to `/jogar`. The `#root` rule becomes a rule on the shell.
  - **Theme**: one preference for the whole domain, through the site's next-themes provider. The
    game's switcher calls `setTheme`, and the game's own provider is retired. Both already shared
    the key, so the stored choice carries over (spec assumption amended).
- **Rationale**: scoping keeps both looks exactly as they are, which FR-009 and FR-012 require, with
  one build pipeline.

## R7. Layouts, analytics and indexing

- **Findings**:
  - **Root layout**: holds `<html lang="pt-BR">`, Geist, next-themes, PostHog with a manual
    pageview, the GA/GTM scripts and structured data.
  - **Metadata**: `metadataBase` falls back to `https://redzonebossgame.com`, which is not the real
    domain.
- **Decision**:
  - The root `app/layout.tsx` keeps only what both areas share: `<html>`, `<body>`, next-themes and
    the font variables.
  - The site's page and providers (PostHog, GA/GTM, structured data, site metadata) move into a
    route group, `app/(site)/`. Its URL stays `/`.
  - `app/jogar/layout.tsx` sets `robots: noindex` for the game (FR-013).
  - The API routes stay at `app/api/`.
- **Rationale**: the site's analytics keeps covering the site only (spec assumption), and nothing
  from the site runs inside the game.
- **Not fixed**: the wrong `metadataBase` fallback and the fixed `lang="pt-BR"`. Both predate this
  issue and do not change with it.

## R8. TypeScript strictness

- **Findings**: the game builds under `tsconfig.base.json`, which sets `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noUnusedLocals` and `noImplicitReturns`. The site's
  `tsconfig.json` stands alone and has none of them. With them turned on, the site has 7 type
  errors in 6 files: `postSignup.ts`, `signupForm.tsx`, `themeSwitcher.tsx`, `dropdownMenu.tsx`,
  `wrapperLink.tsx` and `rateLimit.ts`.
- **Decision**: the site's `tsconfig.json` extends the base, so the game keeps its strictness. The 7
  errors are fixed with type-only changes, with no change to behavior.
- **Alternatives rejected**: loosening the game's code to the site's settings, which would lose
  checks the game relies on.

## R9. Tests

- **Decision**:
  - The site's Vitest gets two projects: `site` (node, today's 7 tests) and `game` (jsdom). The
    game project reuses the game's setup: jest-dom, msw with errors on unhandled requests, and the
    matchMedia, ResizeObserver and IntersectionObserver mocks.
  - The 66 router-independent test files move with their code. Only their imports change
    (`@/` → `@game/`).
  - The 23 router-dependent files are rewritten:
    - against a shared mock of `next/navigation` (`useRouter`, `usePathname`, `useSearchParams`,
      `useParams`) and `next/link`;
    - route tests render the page component itself.
  - Each rewritten case keeps the outcome it asserted, and a parity table records the old name
    against the new one (FR-011).
  - The 11 route test files that sat in `src/routes/` cause the router plugin's "no route piece"
    warnings (RED-48). They no longer exist as route files, so those warnings go away.
- **Baseline before the move**: game 885 tests, site 7.

## R10. Development, build and publishing

- **Decision**:
  - **Development**: `yarn dev` runs shared, the game's server and the site, and the game is at
    `http://localhost:3000/jogar`. Port 5173 goes away.
  - **Supabase**: `supabase/config.toml` sets `site_url = "http://localhost:3000/jogar"` and
    allows `http://localhost:3000/jogar/**` and `http://127.0.0.1:3000/jogar/**`. Applying it needs
    a restart of the local Supabase, which is the user's step.
  - **Build**: `yarn build` builds the site, which now holds the game. The Vercel project of
    redzoneboss.com publishes both with `yarn deploy:website`, unchanged. The game's variables
    (`NEXT_PUBLIC_API_URL` and the Supabase pair, which already exists) go into that project. That
    is the user's step, before going live with RED-18.
  - **Backend**: the backend's `CORS_ORIGIN` for production becomes `https://redzoneboss.com`, a
    host setting under RED-18. In development any localhost origin already passes.
  - **Removed**: `packages/frontend` and its `vercel.json`, `vite.config.ts` and `index.html`.
- **Rationale**: one project and one publish step (FR-001, SC-005).

## R11. What else refers to the game package

These follow the package (FR-015, FR-016):

- **Root scripts**:
  - `dev` drops FRONTEND;
  - `dev:frontend`, `_dev:frontend`, `build:frontend`, `preview` and `test:frontend` are removed;
  - `dev:web` points at the website;
  - `lint:arch` paths change.
- **CI**: the test matrix drops `@endzone/frontend`.
- **Husky**: `run-related-tests.js` maps `packages/website` (today it never runs website tests).
- **Lint configs**:
  - `eslint.config.mjs` globs;
  - `eslint-legacy-debt.json`: 73 entries for 54 frontend files move to the files' new paths, one
    for one, and the count does not grow;
  - `.dependency-cruiser.cjs` (`no-backend-to-frontend` points at the website), `.madge.config.js`,
    `tsconfig.eslint.json`, the root `tsconfig.json` references, `scripts/check-deps.sh` and
    `scripts/verify-build.sh`.
- **End-to-end tests**: `playwright.config.ts` uses port 3000, the website's dev server and
  `NEXT_PUBLIC_E2E_AUTH`. `tests/*.spec.ts` paths gain `/jogar`, and the game's home-page test
  becomes the `/jogar` entry test.
- **Docs that describe running, building or testing**: `README.md`, `CLAUDE.md`, `AGENTS.md`,
  `CONTRIBUTING.md`, `.cursorrules`, `docs/STYLE_GUIDE.md` (the TanStack route exception goes),
  `docs/TESTING.md`, `docs/E2E_COVERAGE.md`, `docs/PORT_MANAGEMENT.md`,
  `docs/RUNNING_PROJECT_GUIDELINES.md`, `packages/shared/README.md`, and the `.claude/skills` that
  check port 5173.
- **Constitution**: the quality gates name `packages/frontend` and `localhost:5173`, so they get a
  PATCH amendment through `/speckit-constitution`.
- **Historical docs**: `docs/FILE_STRUCTURE.md`, `REFACTORING_PROGRESS.md`, `BACKLOG.md` and the
  other plan records stay as they are.
- **Removed** (user, 2026-10-09): `start-endzone.mjs`/`start-endzone.sh` and the `launch*` scripts,
  which built and previewed the removed package; `yarn dev` replaces them.

## R12. Seen, not changed

- **The game's server checks no token**: routes trust the `userId` in the URL (`/users/:userId/team`,
  `/users/sync`), and there is no auth middleware. This predates this issue and does not change
  here, but it matters before going live (RED-18). Tracked as RED-53.
- **The sign-up message is misleading**: it says "check your email", while local sign-up signs the
  player in at once. The behavior stays as today (FR-007).

## R13. The release flag (FR-017, FR-018)

Added during implementation, at the user's request: the game is not released yet.

- **Storage**: a `feature_flags` table (`key` text primary key, `enabled` boolean, default false,
  `updated_at`) in `packages/backend/src/db/schema/featureFlags.ts`, with RLS enabled like the
  other tables. Flags are not secret, so a select policy lets `anon` and `authenticated` read
  them; nothing but the database owner writes. A data migration inserts the `game` row, off.
- **Reading**: `packages/website/lib/gameAvailability.ts` reads the row through the site's API
  client (`lib/supabase/api.ts`). A missing row, a read error or missing configuration counts as
  off. The answer is kept for 15 seconds, so moving between screens does not query the database
  each time.
- **Routes**: `packages/website/proxy.ts` (Next 16's request proxy) matches `/jogar` and
  `/jogar/:path*`. With the game off it answers with the site's not-found page and status 404.
  This sits before any page renders, so the pages need no change.
- **Button**: `GameButton` renders nothing while the game is off.
- **Local development**: `yarn db:reset` leaves the game off, as in the real project; the game is
  opened locally with
  `update feature_flags set enabled = true where key = 'game'` (Supabase Studio or `psql`).
- **Alternatives rejected**:
  - `notFound()` in the `/jogar` layout: with `cacheComponents` the check sits behind `Suspense`,
    so the page would already stream with status 200;
  - an environment variable: opening the game would take a deploy, and the user asked for the
    database.
