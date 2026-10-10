# Implementation Plan: The Game Inside the Site, at /jogar

**Branch**: `lpansarini/red-46-servir-o-jogo-no-mesmo-dominio-do-site-redzonebosscomjogar` |
**Date**: 2026-10-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/046-game-on-site-domain/spec.md`

## Summary

The game leaves its own Vite app and becomes pages of the site's Next app, under `/jogar`. Site and
game ship as one application and one Vercel project ([research.md](research.md)).

- **What moves unchanged**: the router-independent code, which is most of it: 66 of 89 test files,
  the components, contexts and the live game. It moves to `packages/website/game/`.
- **What is rewritten**: the 13 route files become Next pages under `app/jogar/`. About 25 files
  that use TanStack Router APIs switch to `next/navigation`, and 23 test files are rewritten against
  a `next/navigation` mock, with the same outcomes asserted.
- **Session**: lives in cookies through `@supabase/ssr`. The site's header and hero read it to show
  "Jogar" or "Continuar". `/jogar` sends the player to sign-in, franchise selection or the Central.
  The game's home page goes away, and sign-out moves into the game's header.
- **Looks**: the game's styles are scoped under its shell, so site and game each keep their look.
  The theme preference is one for the domain, as both already stored it under the same key.
- **The rest of the repository** follows: CI, hooks, lint and architecture configs, end-to-end
  tests, the local Supabase redirects and the docs. The constitution gets a PATCH amendment.
- **Removed**: `packages/frontend`.

## Technical Context

**Language/Version**: TypeScript 5.9 on Node 24, Yarn 4.17.1 (`nodeLinker: node-modules`)

**Primary Dependencies**:

- Next.js 16.1.1 (App Router, `cacheComponents`), React 19.2.3, `@supabase/ssr` 0.8.0,
  `@supabase/supabase-js` 2.90.1, next-themes 0.4.6, nuqs 2.8.6, Tailwind 3.4.19, Radix,
  lucide-react 0.511.0.
- Moving into the website: `msw`, Testing Library and `jsdom` (dev), `class-variance-authority`
  and the game's Radix packages.
- Leaving the repository: Vite, `@vitejs/plugin-react`, `@tanstack/react-router`, its devtools and
  plugin.

**Storage**: none touched. The session moves from localStorage to cookies (R4).

**Testing**:

- Vitest with two projects in the website: `site` (node) and `game` (jsdom, msw).
- Playwright end-to-end tests against `http://localhost:3000/jogar`.
- A browser comparison of every game screen against references from `main`, using the RED-47
  method.

**Target Platform**: browser (site and game), Vercel (one project), Node (the Express server,
unchanged)

**Project Type**: restructure of a Yarn workspaces monorepo: two front-end apps become one

**Performance Goals**: no regression a player notices. Screens load and update as on the Vite build.

**Constraints**:

- every game screen keeps content, actions and look (FR-009), and the site does too (FR-012);
- every outcome a game test asserts today stays asserted (FR-011);
- no lint exemption added (FR-016): the 73 legacy-debt entries move with their files, one for one;
- the Express server and the database do not change;
- the dev servers are the user's, and agents never start them.

**Scale/Scope**:

- 209 game source files (about 24k lines) and 89 test files move;
- about 25 source files and 23 test files are rewritten for the new router;
- 13 routes become 12 pages plus the `/jogar` entry;
- about 20 config, CI and doc files follow.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                                                                                                                                          | Result |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| I. Spec-Driven from Linear   | The spec holds the issue verbatim, plus the comment that changed its scope; Linear's branch name; every hunk maps to FR-001…FR-016                                                                                             | Pass   |
| II. Tested Rules             | No game rule changes. Moved tests keep their assertions, and rewritten ones keep the outcome they assert, recorded in a parity table (FR-011). The full suite of every touched workspace runs before each commit               | Pass   |
| III. Code Organization       | The game lives in camelCase folders under `packages/website/game/`. Pages use Next's `page.tsx`/`layout.tsx`, already a style guide exception. No index or barrel files. Moved files keep their sizes, and new pages stay thin | Pass   |
| IV. Deterministic simulation | Untouched: the server still decides every play                                                                                                                                                                                 | Pass   |
| V. Isolated environments     | Local Supabase only. `config.toml` changes are local. The real project's redirect URLs are the user's step                                                                                                                     | Pass   |
| Quality gates                | The gates name `packages/frontend` and `localhost:5173`. They change with the package through a PATCH amendment (`/speckit-constitution`), recorded under Complexity Tracking                                                  | Pass   |

Re-checked after Phase 1: the design adds no service and no component over the size limits. The
constitution amendment is the one governance change, and it changes no rule. Still Pass.

## Project Structure

### Documentation (this feature)

```text
specs/046-game-on-site-domain/
├── spec.md
├── plan.md               # This file
├── research.md           # R1–R12
├── data-model.md         # The session and the game's addresses
├── quickstart.md         # Validation steps
├── contracts/
│   ├── routes.md         # Game addresses, guards and redirects, before and after
│   └── environment.md    # Environment variables, before and after
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
packages/website/
├── app/
│   ├── layout.tsx                # html/body, next-themes, font variables (shared by site and game)
│   ├── (site)/                   # the site, URL unchanged
│   │   ├── layout.tsx            # PostHog, GA/GTM, structured data, site metadata
│   │   └── page.tsx              # landing (moved from app/page.tsx)
│   ├── api/                      # signup, rate-limit (unchanged)
│   └── jogar/
│       ├── layout.tsx            # game shell (client): providers, header, career bar; noindex
│       ├── page.tsx              # entry: sign-in, franchise selection or the Central
│       ├── login/page.tsx
│       ├── signup/page.tsx
│       ├── dashboard/page.tsx    # the Central (HQ)
│       ├── franchise/page.tsx
│       ├── roster/page.tsx
│       ├── schedule/page.tsx
│       ├── standings/page.tsx
│       ├── game/[gameId]/page.tsx
│       ├── profile/page.tsx
│       ├── help/page.tsx
│       └── about/page.tsx
├── game/                         # the game's code, moved from packages/frontend/src (@game/*)
│   ├── components/  lib/  hooks/  services/  styles/  types/
│   ├── navigation/               # gamePaths and the next/navigation helpers
│   └── __tests__/                # setup, msw server, next/navigation mock
├── components/header/            # + the game button (FR-003)
├── components/landingHero/       # + the game button
├── lib/supabase/                 # server client reads the session for the button
├── lib/i18n.ts                   # "Jogar"/"Continuar" and "Play"/"Continue"
├── next.config.ts                # + transpilePackages: ['@endzone/shared']
├── tailwind.config.ts            # + the game's colors, fonts, keyframes; game globs
├── tsconfig.json                 # extends ../../tsconfig.base.json; @game/* path
└── vitest.config.ts              # projects: site (node), game (jsdom)
packages/shared/src/constants/app.ts   # NEXT_PUBLIC_API_URL; no node:fs fallback
packages/frontend/                     # removed
supabase/config.toml                   # site_url and redirects on :3000/jogar
playwright.config.ts, tests/*.spec.ts  # :3000, /jogar paths, NEXT_PUBLIC_E2E_AUTH
.github/workflows/ci.yml, .husky/scripts/run-related-tests.js, eslint.config.mjs,
eslint-legacy-debt.json, .dependency-cruiser.cjs, .madge.config.js, tsconfig*.json,
package.json (scripts), scripts/check-deps.sh, scripts/verify-build.sh
README.md, CLAUDE.md, AGENTS.md, CONTRIBUTING.md, .cursorrules, docs/*.md (R11),
.specify/memory/constitution.md (PATCH)
```

**Structure Decision**: the game becomes a folder of the site app (`game/`) plus the pages under
`app/jogar/`. The site's own code stays where it is, apart from moving its landing page into the
`(site)` route group.

## Deliveries

Each delivery ends with every gate green: tests of every touched workspace, type check, lint and
format.

1. **Foundation in the site** (no visible change):
   - strict TypeScript and the 7 fixes (R8);
   - `transpilePackages` and the environment variables (R5);
   - the merged Tailwind config and font variables (R6);
   - the `(site)` route group (R7);
   - Vitest projects with the game's setup (R9).

   The site renders as before; the Vite game still runs.

2. **The game moves into the site** (US2):
   - the code moves to `game/`, and the pages are written under `app/jogar/`;
   - the router APIs switch to Next (R1), with the scoped styles and the shared theme (R6);
   - the client-only shell (R3) and the cookie session (R4);
   - the tests move or are rewritten, with the parity table;
   - `packages/frontend` is removed.

   This cannot be split into green commits, because the old app breaks as soon as its code moves,
   so it lands as one change. Every game screen then works at `/jogar/<screen>`.

3. **Entry and account** (US1, US3):
   - the site button with the session label;
   - the `/jogar` entry routing and removal of the game's home page;
   - sign-out in the game's header, landing on `/`;
   - `emailRedirectTo` to `/jogar`.
4. **The repository follows** (US4):
   - root scripts, CI, husky, lint and architecture configs, and the legacy-debt paths;
   - end-to-end tests, `supabase/config.toml`, removal of the old launcher;
   - the docs and the constitution amendment.
5. **Validation**: the quickstart. That covers the gates, the screen comparison against `main`'s
   references, the sign-in and sign-out flows, a production build with reloads of every address,
   and a deploy dry run.

## Complexity Tracking

| Deviation                             | Why                                                                                                                      | Simpler alternative rejected because                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Delivery 2 is one large change        | Moving the code breaks the Vite app at once, and both apps cannot import the same files while they use different routers | Copying the code first would add duplicate code and duplicate lint-debt entries for the length of the branch |
| Constitution amendment (PATCH)        | Its quality gates name `packages/frontend` and port 5173, which stop existing                                            | Leaving it would make the gates name a package that is gone                                                  |
| Legacy-debt entries move to new paths | Same files, same rules, one for one; the count does not grow                                                             | Fixing the 73 entries is RED-25's work, outside this issue                                                   |
