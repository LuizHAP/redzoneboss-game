# Tasks: The SEO Audit's Leftovers

**Input**: Design documents from `specs/118-seo-audit-leftovers/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests come first and are seen failing before the
code changes; the Polish phase reverts each change to prove its test again.

**Organization**: grouped by user story. All paths are under `packages/website/` unless they start
with `specs/`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a known-green baseline before any change

- [x] T001 Confirm the workspace is installed and the baseline passes: from `.worktrees/red-118`, `yarn workspace @endzone/website vitest run app/robots.test.ts app/sitemap.test.ts "app/(site)/page.test.tsx" app/play/layout.test.ts lib/campaign/shortLinks.test.ts proxy.test.ts lib/gameAvailability.test.ts`
- [x] T002 Record the starting state: `grep -rn keywords packages/website --include=*.ts --include=*.tsx` finds only `app/(site)/layout.tsx`, and no file under `packages/website/` sets `X-Robots-Tag` or a route segment config (`dynamic`, `revalidate`)

---

## Phase 2: Foundational

None. `isGameOpen()` (`lib/gameAvailability.ts`), the proxy, the game layout's `robots` metadata and
the pattern for testing `next.config.ts` (`lib/campaign/shortLinks.test.ts`) all exist. Every story
can start after Phase 1.

---

## Phase 3: User Story 1 - Search engines keep the game out of the results once it opens (Priority: P1)

**Goal**: `robots.txt` follows the `game` flag both ways, and every `/play` response says noindex.

**Independent Test**: with the flag on, `/robots.txt` has no `Disallow: /play` and `/play/login`
carries `X-Robots-Tag`; with the flag off, `Disallow: /play` is back (quickstart 2 and 3).

### Tests for User Story 1 (write first, they must fail before T007 to T009)

- [x] T003 [P] [US1] Rewrite `app/robots.test.ts` around the real `isGameOpen()` with only `@/lib/supabase/api` and `next/server`'s `connection` mocked (the pattern of `lib/gameAvailability.test.ts` and `components/gameButton/readGameButtonState.test.ts`), `forgetGameAvailability()` in `beforeEach`, and fake timers for the 15 s window. Cases: flag on gives `{ userAgent: '*', allow: '/', disallow: ['/api/'] }` and the sitemap `https://redzoneboss.com/sitemap.xml`; flag off gives the current `disallow: ['/play', '/api/']` (the existing assertion, kept as is); row missing and a failed read with no earlier answer both give the closed answer; a flip from off to on after 15 s shows in the next call (FR-003 to FR-006, FR-008); `connection()` is awaited before the flag is read (the guard against prerendering)
- [x] T004 [P] [US1] Create `lib/playNoindexHeaders.test.ts`: `playNoindexHeaders()` returns rules for the sources `/play` and `/play/:path*`, each with the single header `X-Robots-Tag: noindex, nofollow`; those two sources equal the `/play` entries of `config.matcher` in `proxy.ts`; and, as `lib/campaign/shortLinks.test.ts` does for redirects, `next.config.ts` (called with `PHASE_PRODUCTION_BUILD`) answers `await config.headers?.()` equal to `playNoindexHeaders()` (FR-007)
- [x] T005 [P] [US1] Add to `app/play/layout.test.ts` a test that `metadata.robots` equals `{ index: false, follow: false }`, so the head tag the contract relies on cannot go unnoticed (FR-007, `contracts/playNoindex.md`)
- [x] T006 [US1] Run T003 to T005 against the unchanged code: T003 and T004 must fail (T003 on the flag-on case and the `connection()` guard, T004 on the missing module); T005 passes by design, it guards existing behavior and is proven in T019

### Implementation for User Story 1

- [x] T007 [US1] Make `app/robots.ts` async: `await connection()` from `next/server`, then `await isGameOpen()` from `@/lib/gameAvailability`; return `rules: { userAgent: '*', allow: '/', disallow: open ? ['/api/'] : ['/play', '/api/'] }` and the same `sitemap` line as today. A one-line comment says why `connection()` comes first (the file is otherwise prerendered and the flag's cache reads the clock). No segment config (FR-003 to FR-006, FR-008)
- [x] T008 [P] [US1] Create `lib/playNoindexHeaders.ts` exporting `playNoindexHeaders()`: one rule per source in `['/play', '/play/:path*']`, each with `headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]`. A short comment says why both sources and why a header next to the layout's tag (redirects, the 503 rewrite and route handlers have no head)
- [x] T009 [US1] In `next.config.ts` add `headers: async () => playNoindexHeaders()` to the returned config, beside `redirects`, importing from `./lib/playNoindexHeaders` (depends on T008)
- [x] T010 [US1] Run T003 to T005 plus `proxy.test.ts` and `lib/gameAvailability.test.ts`: all pass

**Checkpoint**: US1 works on its own. Stop and run quickstart 2 and 3 against the local stack before
continuing; if the header is missing on the 503, apply the fallback in research R3 before moving on.

---

## Phase 4: User Story 2 - The site's head no longer names the NFL (Priority: P2)

**Goal**: no page of the site carries a keywords meta; the rest of the head is untouched.

**Independent Test**: `curl -s http://localhost:3000/ | grep -ic 'name="keywords"'` returns 0 for
every site page (quickstart 4).

### Tests for User Story 2 (write first)

- [x] T011 [P] [US2] Create `app/(site)/layout.test.tsx` (site project, Node): mock the third-party and component imports the layout pulls in (`@next/third-parties/google`, `@/components/postHogProvider/postHogProvider`, `@/components/siteShell/siteShell`, `@/components/structuredData/structuredData`, `@/components/campaignCapture/campaignCapture`), then assert `metadata` has no `keywords` and still holds `authors`, `creator`, `publisher`, `formatDetection`, `other['contact:email']`, `verification.google` and `robots` (index and follow true, with the googleBot rules) exactly as the file has them today (FR-001, FR-002)
- [x] T012 [P] [US2] Add to `app/(site)/page.test.tsx` a test that the home page's `metadata` has no `keywords` property, next to the existing metadata test (FR-001)
- [x] T013 [US2] Run T011 and T012 against the unchanged layout: T011 fails on the keywords assertion and passes the rest; T012 passes (the page never set it) and stays as a guard

### Implementation for User Story 2

- [x] T014 [US2] Delete the `keywords` array from `metadata` in `app/(site)/layout.tsx`, touching no other key (FR-001, FR-002)
- [x] T015 [US2] Run T011 and T012: both pass

**Checkpoint**: US2 works on its own (quickstart 4).

---

## Phase 5: User Story 3 - The www address redirects for good (Priority: P3)

**Goal**: the owner has the step and the commands to make the www redirect permanent. No code, so
no test; it is checked with `curl` after the owner's change (spec, Assumptions).

**Independent Test**: quickstart 5.1.

- [x] T016 [US3] Run the "before" commands of `specs/118-seo-audit-leftovers/quickstart.md` section 5.1 against the live site (read-only `curl -sI`) and paste the starting answers into the pull request description, as the baseline for SC-005
- [x] T017 [US3] Confirm `specs/118-seo-audit-leftovers/quickstart.md` section 5.1 holds the owner's Vercel step (Settings, Domains, `www.redzoneboss.com`, redirect to `redzoneboss.com` with 308) and the `curl` checks, and copy that step into the pull request description for the owner (FR-010); no code or config file changes

**Checkpoint**: nothing in the repository changed for US3.

---

## Phase 6: Polish and Cross-Cutting Concerns

**Purpose**: proof the tests can fail, full suites, and the manual check against the local stack.

- [x] T018 Revert check, robots: save `app/robots.ts` to the session scratchpad, restore the committed version (`git show HEAD:packages/website/app/robots.ts > packages/website/app/robots.ts`, or the `main` version if the change is not yet committed), run `app/robots.test.ts` and confirm the flag-on and `connection()` cases fail, then put the new file back and confirm it passes. Also confirm that dropping only the `connection()` call fails the guard test
- [x] T019 Revert check, noindex: (a) remove `headers` from `next.config.ts` and confirm the wiring test in `lib/playNoindexHeaders.test.ts` fails; (b) change the sources in `lib/playNoindexHeaders.ts` to `['/play/:path*']` only and confirm the parity test fails; (c) remove `robots` from `metadata` in `app/play/layout.tsx` and confirm the new test in `app/play/layout.test.ts` fails. Restore each change after its check
- [x] T020 Revert check, keywords: put the `keywords` array back in `app/(site)/layout.tsx` and confirm `app/(site)/layout.test.tsx` fails; remove it again and confirm it passes
- [x] T021 Run the full suites at the tip with no assertion loosened (FR-012, constitution Quality Gates): `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`
- [x] T022 Build check: `yarn workspace @endzone/website build` and read the route table: `/robots.txt` is dynamic (`ƒ`), not static (`○`). If the build cannot run here, record why and rely on T023's flip
- [ ] T023 Run `specs/118-seo-audit-leftovers/quickstart.md` sections 2, 3 and 4 against the local stack and the Orca browser, and record pass or fail with the output: `robots.txt` with the flag off, on and off again (15 s between flips); `X-Robots-Tag` and the head tag on `/play`, the four account screens and a game screen, with the flag on and off (including the 503); no keywords meta on the five site pages; the game and the site look and behave as before (FR-011). Leave the local flag as the owner had it (`yarn db:reset` turns it off)
- [x] T024 Measurement (constitution VI): confirm the diff touches nothing under `packages/website/lib/analytics/`, no event and no dashboard, as the spec's Measurement section says; no `/sync-dashboards` after the merge
- [ ] T025 After the merge and the owner's deploy (the owner's steps, not an agent's): the Vercel step of quickstart 5.1 and its `curl` checks (SC-005), the live checks of 5.2 (SC-001, SC-002, SC-003, SC-006), and the Search Console check of 5.3 four weeks after the game opens (SC-004)

---

## Dependencies and Execution Order

- **Setup (T001, T002)** first. No foundational work.
- **US1 (T003 to T010)**: tests T003, T004, T005 in parallel, then T006; T007 and T008 in parallel
  after T006; T009 needs T008; T010 last.
- **US2 (T011 to T015)** and **US3 (T016, T017)** do not depend on US1 or on each other; they can
  run in parallel with it. T014 and T009 touch different files.
- **Polish (T018 to T025)** needs every story done. T018 to T020 each need the story they revert;
  T021 to T023 run on the final tip; T025 waits for the merge.

### Parallel example: User Story 1

```text
Task: "Rewrite app/robots.test.ts (T003)"
Task: "Create lib/playNoindexHeaders.test.ts (T004)"
Task: "Add the noindex test to app/play/layout.test.ts (T005)"
```

## Implementation Strategy

1. Setup, then US1 (the only item that changes what search engines store), and stop at its
   checkpoint to run quickstart 2 and 3.
2. US2 and US3 are small and independent; ship them in the same pull request (one issue, one PR).
3. Polish: revert checks, full suites, the manual check, then the pull request titled
   `RED-118: Site: sobras da auditoria de SEO`, followed by `yarn ci:local` on its pushed head.

## Notes

- Every hunk maps to an FR: `robots.ts` to FR-003 to FR-006 and FR-008; `playNoindexHeaders.ts` and
  `next.config.ts` to FR-007; `(site)/layout.tsx` to FR-001 and FR-002; the quickstart to FR-010.
  FR-009 is held by the unchanged `app/sitemap.test.ts`; FR-011 by the manual check in T023.
- Comments in code are kept to a non-obvious why, with no issue or task IDs.
- Do not touch `specs/055-site-seo/audit.md`.
