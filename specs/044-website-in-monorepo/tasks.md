---
description: 'Task list for RED-44, the website in this repository'
---

# Tasks: The Website in This Repository

**Input**: Design documents from `specs/044-website-in-monorepo/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the development guard is a rule and gets a test written first. The rest of the site
moves without behavior changes; the proof is the gates and the local signup (quickstart).

**Organization**: tasks are grouped by user story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US5)

---

## Phase 1: Setup

- [x] T001 Import `endzone-manager/website` at `2ffe2a3` into `packages/website` with
      `git archive`, without `yarn.lock`, `biome.json` and `eslint.config.mjs` (research R1).

  Done: 54 files minus the three left behind.

- [x] T002 `packages/website/package.json`: `@endzone/website`, every dependency pinned to the old
      lockfile's resolution, no Biome or ESLint packages, `installConfig.hoistingLimits:
workspaces`, scripts `dev`, `build`, `start`, `lint`, `typecheck`, `test` (research R2, R3).
      `yarn install` passes; React 19 lives in the site's folder and React 18 at the root.

  Done: `yarn install` passes with the same peer warnings as before. Without `hoistingLimits`, `next build` failed in `PostHogProvider` on React 18's `ReactNode` (research R3); with it, `react` 19.2.3 and `@types/react` 19.2.8 sit in `packages/website/node_modules`, 18.3.1 at the root.

---

## Phase 2: User Story 1 - The site keeps working, from this repository (Priority: P1) 🎯 MVP

- [x] T003 [US1] `yarn workspace @endzone/website typecheck` and `build` pass as imported.

  Done: type check and build pass once the hoisting is fixed.

- [x] T004 [US1] Rename to the style guide (research R6), updating every import:
      `components/<Name>/index.tsx` → `components/<name>/<name>.tsx`, `components/Skeletons/*` →
      `components/skeletons/<name>.tsx`, `components/ui/<name>.tsx` →
      `components/ui/<name>/<name>.tsx` (`dropdown-menu` → `dropdownMenu`),
      `lib/i18n-context.tsx` → `lib/i18nContext.tsx`, `lib/rate-limit.ts` → `lib/rateLimit.ts`.

  Done: the case-insensitive disk kept `components/Footer` and friends as the folder names on the first pass; the folders were renamed in two steps. Parent-relative imports (`../WrapperLink`, `../utils`) became `@/` imports, which the pre-commit check requires.

- [x] T005 [US1] Split `components/signupForm/signupForm.tsx` under 200 lines into
      sub-components under `components/signupForm/components/`, without changing the markup or
      the requests.

  Done: `signupForm.tsx` is 191 lines; `components/signupPitch`, `components/signupSuccess`, `components/signupField` and `postSignup.ts` (+ `types.ts`) took the rest, markup and requests unchanged.

- [x] T006 [US1] Fix every ESLint finding in the site without changing behavior (research R5), and
      format it with the repository's Prettier.

  Done: 55 findings fixed; none exempted. Strings that were tested with `||` go through `lib/isPresent.ts`, which keeps the empty-string fallback. Other fixes: the GTM `<noscript>` iframe gets a `title` (a11y); `ThemeSwitcher` reads `mounted` from `useSyncExternalStore` instead of a `setState` in an effect; `lib/supabase/proxy.ts` now calls `hasEnvVars()` (it tested the function itself; the file is unused, left from the Supabase template).

- [x] T007 [US1] `next.config.ts`: `turbopack.root` and `outputFileTracingRoot` at the repository
      root, so the build no longer guesses the workspace root.

---

## Phase 3: User Story 2 - Development never touches the real database (Priority: P1)

- [x] T008 [US2] Write `packages/website/lib/assertLocalSupabase.test.ts` and see it fail (no
      module): a missing `NEXT_PUBLIC_SUPABASE_URL` and a non-local one throw naming the variable;
      `http://127.0.0.1:54421` and `http://localhost:54421` pass.

  Done: fails first on the missing module; 7 cases.

- [x] T009 [US2] Write `packages/website/lib/assertLocalSupabase.ts`; T008 passes.

  Done: T008 passes.

- [x] T010 [US2] `next.config.ts`: load the repository's env files with `@next/env`
      (`loadEnvConfig(repositoryRoot, dev)`), and call `assertLocalSupabase` when Next starts the
      development server. Root `.env.example` documents `NEXT_PUBLIC_SUPABASE_URL` and
      `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; the site's `.env.example` goes. Add the two local
      values to `.env.development.local` of the main checkout and this worktree.

  Done: `loadEnvConfig` needs `forceReload`, since Next has already loaded the site's own folder and caches the result. The root `.env` has no `NEXT_PUBLIC_*`, so a local production build inlines nothing from the real project.

- [x] T011 [US2] Quickstart steps 2 and 3: the guard refuses a non-local URL; with local settings
      the site serves the home page and a signup lands in the local `newsletter_signups` (test row
      removed afterwards).

  Done: with `NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co`, `next dev -p 3100` exits with "Refusing to start: NEXT_PUBLIC_SUPABASE_URL points to example.supabase.co, not to this machine". With the local settings: the home page answers 200 and matches redzoneboss.com at 1440 px (screenshots `site-published.png`, `site-local.png` in the scratchpad; only Next's dev badge differs); `POST /api/signup` gives `Successfully signed up!`, the row `Teste Monorepo | red44-check@example.com | pt-BR` is in the local table, a repeat gives `You are already signed up!`, and a name with digits gets the same validation error as before. Server stopped, test row deleted.

---

## Phase 4: User Story 4 - One set of rules for the whole repository (Priority: P2)

- [x] T012 [P] [US4] `eslint.config.mjs`: ignore `**/.next/**` and `**/next-env.d.ts`; apply the
      React hooks and accessibility block to `packages/website/**/*.{ts,tsx}` too. `yarn lint`
      passes with no new entry in `eslint-legacy-debt.json`.

  Done: `eslint-legacy-debt.json` unchanged.

- [x] T013 [P] [US4] Root `package.json`: `dev` runs the site too (`WEBSITE`), plus `dev:website`,
      `build:website` and `test:website`. `.github/workflows/ci.yml`: `@endzone/website` in the
      test matrix.
- [x] T014 [P] [US4] `docs/STYLE_GUIDE.md`: the App Router names and URL-segment folders under
      `packages/website/app/**` as an exception next to the TanStack one.

---

## Phase 5: User Story 3 - redzoneboss.com is published from this repository (Priority: P1)

- [x] T015 [US3] `packages/website/vercel.json`: framework `nextjs`, `yarn install --immutable`,
      `yarn build`.

---

## Phase 6: User Story 5 - The docs describe the site (Priority: P3)

- [x] T016 [P] [US5] `README.md` (a Website section: run it, its variables, the user's Vercel
      switch), `CLAUDE.md` (workspace list, commands, port 3000), `packages/website/README.md`
      (Yarn commands instead of npm).

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T017 Gates (quickstart step 1), each judged by its exit code through `rtk proxy`.

  Done: `yarn install --immutable`, `yarn lint`, `yarn typecheck`, frontend `tsc`, `yarn lint:arch`, `yarn build` (with `next build`) and `yarn test` exit 0: backend 1,438 and 3 skipped, frontend 885, shared 39, website 7. `prettier --check .` flags only the untracked tool folders once the generated `next-env.d.ts` joins `.prettierignore`. `yarn db:generate`: no schema changes.

- [x] T018 Self-review the diff, record the quickstart here, push (the pre-push hook must print
      test totals), open the PR `RED-44: Trazer o website para este repo e ficar com um repo só`.
      Step 4 (Vercel) is the user's.

  Done: quickstart steps 1 (T017), 2 and 3 (T011) ran; step 4 is the user's. Every hunk maps to an
  FR. Two tool folders (`.claude-flow`, `.swarm`) that a local hook dropped in `packages/website`
  were caught in `git diff --cached` and left out. PR opened as
  `RED-44: Trazer o website para este repo e ficar com um repo só`.

---

## Phase 8: Manual deploy (spec Clarifications, after the merge)

- [x] T019 [US3] `scripts/deployWebsite.sh` and the root script `deploy:website`: refuse without
      the project link (`packages/website/.vercel/project.json`, git-ignored), refuse when CI on
      `origin/main` is not green, extract `origin/main` with `git archive` into a temporary folder,
      add the link, and run `vercel deploy --prod` (CLI pinned at 60.1.3) from it; `--dry-run`
      stops before the upload.

  Done: `bash -n` passes. Without a link the script exits 1 with the `login` and `link` commands.
  With a fake link, `--dry-run` reports `origin/main 7691aea`, lists the clean copy (no `.env`,
  no `node_modules`, 10.7 MB in 1,576 files) and removes it. The CI query returns 0 of 8 checks
  not green for `7691aea` and 1 of 5 for `3949b6f`, whose Prettier check failed, so the script
  would refuse that one.

- [x] T020 [US3] README (Website section: why the project is unconnected, the commands, the
      one-time link and Vercel settings) and CLAUDE.md (`yarn deploy:website`).
- [ ] T021 [US3] The user links the project, applies the Vercel settings, runs
      `yarn deploy:website`, checks redzoneboss.com and a signup, then archives
      `endzone-manager/website` (SC-004).

---

## Dependencies & Execution Order

- T001 → T002 → T003; T004 → T005 → T006; T007 and T010 both edit `next.config.ts` (in that
  order); T008 → T009 → T010 → T011; T012 before T006's final lint run; T013–T016 independent;
  T017–T018 last.
