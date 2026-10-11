---
description: 'Task list for RED-55, the site found by search engines'
---

# Tasks: The Site, Found by Search Engines

**Input**: `specs/055-site-seo/` (spec, plan, research, data-model, contracts/crawl.md, quickstart,
logo-prompt.md)

**Tests**: every changed behavior gets a test that asserts what a crawler or visitor receives,
shown to fail with its change reverted (research R12).

**Organization**: plan.md's deliveries.

- US1 (crawlable) is Phases 2 and 3.
- US2 (Portuguese only) is Phase 4.
- US3 (the brand) is Phases 5 and 6.
- US4 (skills and audit) is Phase 1.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Skills and audit (US4)

- [x] T001 Record the baseline test totals of the worktree (`yarn test` through `rtk proxy`).

  Done: baseline at `a41ad84`: backend 1,447 passed and 3 skipped, shared 937, website 992.

- [x] T002 [US4] Copy the 14 SEO skill folders from `~/Documents/Projetos/synchr/website/.claude/skills`
      into `.claude/skills/` unchanged. Prove with `diff -r` per folder that they are identical.

  Done: the 14 folders copied with `cp -R`; `diff -r` against the synchr originals is empty for all 14 (`77c8b82`). No name collides with the project's skills.

- [x] T003 [US4] Run the audit (`site-audit-orchestrator`, starting with `seo-growth-stage-strategy`,
      then `technical-seo-audit` and `indexing-crawl-health-audit`) against the live
      https://redzoneboss.com.
  - Write `specs/055-site-seo/audit.md`: stage, findings, each marked "fix here (task)", "later
    issue" or "left, because".
  - Name the missing referenced skills (research R1) and what is inferred without Search Console.

  Done: `audit.md` (`9dee119`): early, pre-launch stage; 28 findings, each with a status; the six missing referenced skills named; observed versus inferred stated. The user later moved findings 18, 20 and 23 into this issue (T018, T017, T012).

## Phase 2: Crawl basics (US1)

- [x] T004 [P] [US1] `packages/website/app/robots.ts` and `app/sitemap.ts` per
      [contracts/crawl.md](contracts/crawl.md), with tests `app/robots.test.ts` and
      `app/sitemap.test.ts`.

  Done: `app/robots.ts` (allow `/`, disallow `/jogar` and `/api/`, sitemap at `${SITE_CONFIG.url}/sitemap.xml`) and `app/sitemap.ts` (the home page with the build date). `app/robots.test.ts` and `app/sitemap.test.ts` failed before the routes existed.

- [x] T005 [P] [US1] `packages/website/proxy.ts`: rewrite to `/404` with `{ status: 404 }`; extend
      `proxy.test.ts` to assert the status.

  Done: `proxy.ts` rewrites with `{ status: 404 }`; its comment now says why (Vercel served the rewritten page with 200). `proxy.test.ts` asserts the status in the three closed-game cases, which failed before the change.

- [x] T006 [US1] Metadata base and canonical:
  - in `packages/website/lib/constants.ts`, `SITE_CONFIG.url` defaults to
    `https://redzoneboss.com`;
  - in `app/layout.tsx`, `metadataBase` comes from `SITE_CONFIG.url`;
  - in `app/(site)/page.tsx`, `alternates.canonical: '/'`;
  - test the page metadata.

  Done: `SITE_CONFIG.url` defaults to `https://redzoneboss.com` and drops a trailing slash; `app/layout.tsx` takes `metadataBase` from it instead of `VERCEL_URL`; the home page declares `alternates.canonical: '/'` (T009), asserted by `app/(site)/page.test.ts`.

- [x] T007 [P] [US1] `packages/website/components/structuredData/structuredData.tsx` renders plain
      `<script type="application/ld+json">` with `<` escaped, and the Portuguese description. Add
      `structuredData.test.tsx`, which parses both scripts.

  Done: `StructuredData` renders two plain `<script type="application/ld+json">` through `serializeJsonLd` (escapes `<`); the WebSite schema gains `inLanguage: pt-BR` and the Portuguese lede. `structuredData.test.tsx`: the schemas parsed from the server markup (failed with `next/script`, which renders nothing on the server), and a `</script>` in the data stays inside the tag (fails without the escape).

## Phase 3: Portuguese only (US2)

- [x] T008 [US2] Remove English and the language plumbing (research R3):
  - remove `siteCopyEnUs.ts`, `components/languageSwitch/`, `lib/setLanguage.ts`,
    `lib/resolveLanguage.ts`, `lib/i18nContext.tsx`, `lib/getCachedSiteLanguage.ts`,
    `lib/i18n.ts` and their tests;
  - `getSiteCopy()` takes no argument; the `Language` prop leaves every site component, the game
    button and the signup form;
  - `lib/validations.ts` and the signup API use the Portuguese messages;
  - `lib/constants.ts` keeps one Portuguese description.

  Done: removed `siteCopyEnUs.ts`, `components/languageSwitch/`, `lib/i18n.ts`, `lib/i18nContext.tsx`, `lib/resolveLanguage.ts`, `lib/setLanguage.ts`, `lib/getCachedSiteLanguage.ts` and their tests, and the `langSwitch` text. `getSiteCopy()` takes no argument; the sections, header, footer, page, game button and signup card lose the `Language` prop (five section `types.ts` files went with it). `lib/validations.ts` exports one Portuguese `signupSchema`, used by the card and the API. The card now shows its Portuguese message for any server error other than 429; it used to show the API's English text ("Failed to save signup..."), and a new test fails if it does. `SITE_CONFIG.description` (English and Portuguese) is gone; the lede serves as the description.

- [x] T009 [US2] `app/(site)/page.tsx` exports static Portuguese `metadata` (title, the lede as
      description, `pt_BR` Open Graph and Twitter). `components/sitePage/siteContent.tsx` awaits
      `connection()` before `readGameButtonState()`, and its test asserts that order (fails if the
      flag is read first).

  Done: `app/(site)/page.tsx` exports static `metadata`: today's Portuguese title, the lede as description, canonical `/`, Open Graph `pt_BR` with no alternate locale, Twitter `summary_large_image`. `SiteContent` awaits `connection()` before `readGameButtonState()`; its test fails if the flag is read first (shown by making the call `void connection()`).

- [x] T010 [US2] Update the tests that carried English or the switch (`sitePage`, `signupForm`,
      `gameButton`, `siteCopy`, `validations`, page metadata) without loosening any assertion. In
      `tests/entry.spec.ts`, ask for "Jogar" instead of "Play".

  Done: `sitePage` (no `lang` wrapper; the English test became "offers no other language"; preview, footer and session labels in Portuguese), `signupForm`, `gameButton`, `gameButtonLabel`, `siteCopy`, `validations` and the page metadata tests rewritten without loosening any assertion. `tests/entry.spec.ts` asks for "Jogar". Site tests 68 (was 74: the language modules' 11 cases left, 5 new ones came).

## Phase 3b: Audit additions (2026-10-10, FR-020 and FR-021)

- [x] T017 [US1] Portuguese not-found page (research R13): `app/not-found.tsx` with
      `components/siteShell/` holding the fonts and frame taken from `app/(site)/layout.tsx`; copy in
      `siteCopyPtBr.ts`; test `app/not-found.test.tsx`.

  Done: `app/not-found.tsx` (wordmark linking home, "ERRO 404", "Página não encontrada", the text, "VOLTAR AO INÍCIO", footer) inside `SiteShell`, which now holds the Barlow and Oswald fonts and the frame for the site layout too. `app/not-found.test.tsx` fails without the page. Production build: `/_not-found` has the Portuguese title and `noindex`; `next start` answers `/nao-existe` and, with the flag off, `/jogar`, `/jogar/login` and `/jogar/roster` with 404 and this page.

- [x] T018 [US1] The home page served ready (research R14): `SitePage` without props;
      `components/gameButtonSlot/` in a `Suspense` in the header (no fallback) and in the top section
      ("Ver o jogo"); `readGameButtonState` awaits `connection()` and is wrapped in `cache()`;
      remove `siteContent.tsx` and `skeletons/siteSkeleton.tsx`.

  Done: as described; the header game button hides on narrow screens by its own classes. Tests: `app/(site)/page.test.tsx` renders the page while the flag never answers and finds the content and "Ver o jogo" (fails with the old page: only the skeleton); `readGameButtonState.test.ts` took over the `connection()` order test; `sitePage.test.tsx` prerenders the page with the real slots (mutations caught: slot always closed, top slot without its fallback); `gameButton.test.tsx` checks the header button's narrow-screen classes. Production build: `/` is ◐ (partial prerender) and `index.html` holds the H1, every section, the footer and both JSON-LD scripts. `next start` with the flag on: first byte 12 ms, both buttons "Jogar"; flag off: no button, "Ver o jogo". Local mobile trace (Slow 4G, 4× CPU): LCP 707 ms, CLS 0. Website suite 990 passed.

## Phase 4: Preview without NFL marks (US3)

- [x] T011 [US3] With the user's stack running and the local flag on, recapture `/jogar/dashboard`
      at 1440×1180 in dark mode with the payroll hidden. Blur and grayscale every team name, city,
      abbreviation, stadium, conference, division and player name, and every team color square
      (research R11). Convert to `public/centralPreview.webp` and zoom-check it (SC-007).

  Done: on the user's stack (`.worktrees/red-55`, local flag on, the local account), `/jogar/dashboard` at 1440×1180 in dark mode, the Next dev badge and the payroll block hidden. Before the shot, every visible text holding one of the 143 marks from the local `teams` and `stadiums` tables (names, cities, abbreviations, conferences, divisions, stadiums) or a player name like "S. Vea" got `blur(max(6px, half the font size)) grayscale(1)` (66 texts), and every element styled with one of the 49 team colors went grayscale (49). A check after the changes found no visible mark left uncovered. The first pass used a flat 6 px blur, and "PACKERS"/"BROWNS" could still be guessed at the larger sizes; the blur now grows with the font. Zoomed crops of the header, team card, score, standings, upcoming list, top players and the league scores show no readable name and no team color. `public/centralPreview.webp` 1440×1180, 39 KB (was 55 KB); no email or other personal data. The dev server had lost the root env after the icon files arrived (the flag read as closed) and the user restarted it before the capture.

## Phase 5: Brand (US3)

- [x] T012 [US3] **Wait for the user's Claude Design export** (`logo-prompt.md`):
  - put the icon, the lockups (the wordmark SVG included) and the share image in
    `packages/website/public/brand/`;
  - generate `app/icon.png` and `app/apple-icon.png` from the icon, and remove `app/favicon.ico`;
  - set `openGraph.images` and `twitter.images` on the home page;
  - drop `/logo.png` from `app/jogar/layout.tsx`'s icons and Open Graph.
  - add the icon as the Organization `logo` in `structuredData.tsx` (FR-022), with a test.

  If the export is not ready when everything else is, ask the user whether to ship the interim
  `app/icon.tsx` (research R10).

  Done: the user chose the ball chevron (2026-10-11); its files came in one approved download from the design's `logo/` folder (research R10). `app/favicon.ico` rebuilt from the design's 16/32/48 px PNGs (it was one 256 px PNG of the old helmet), `app/icon.png` 512 px, `app/apple-icon.png` 180 px; `public/brand/` has `icon.svg`, `wordmark-dark.svg`, `wordmark-light.svg` and `share-pt.png` (1200×630). The home page shares that image on Open Graph and Twitter with its size and alt text; the Organization data has `logo: https://redzoneboss.com/icon.png`; `app/jogar/layout.tsx` no longer names `/logo.png`. Tests that failed before: `app/icons.test.ts` (ICO frames 16/32/48 as PNGs, 512 and 180 px icons), the share image in `app/(site)/page.test.tsx` (metadata and the file's size), the logo in `structuredData.test.tsx`, `app/jogar/layout.test.ts`. On the dev server the head lists the three icons and the share image tags, every file answers 200, and `/jogar/login` inherits the icons. Website suite 994 passed.

## Phase 6: Validation

- [x] T013 Quickstart steps 1 to 4 (gates, skills `diff`, production build checks with
      `next start`, brand checks). Re-check every audit finding marked "fix here".

  Done at `9fac5bd`:
  - Step 1: `yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn build` and `yarn test` all exit 0 (backend 1,447 passed and 3 skipped, shared 937, website 994); Prettier clean on the changed files.
  - Step 2: `diff -r` against the synchr originals is empty for all 14 skills; every audit finding has a status.
  - Step 3: site rebuilt with the local env (no real-project URL in `.next`), `next start -p 3100`. robots.txt and sitemap.xml 200 per the contract; `/nao-existe` 404 with the Portuguese page; with the local flag off, `/jogar`, `/jogar/login` and `/jogar/dashboard` 404 with the same page (flag restored to on). `/` with no Accept-Language, a Googlebot UA, a WhatsApp UA, and `en-US` plus `site-lang=en-US`: `lang="pt-BR"`, the Portuguese title and lede inside `<head>`, canonical, `og:locale pt_BR` with no alternate, `og:image` and `twitter:image`, the three icons, no English text, no PT/EN switch, two JSON-LD tags that parse (Organization with the logo, WebSite in pt-BR). `/` is ◐ and `index.html` holds the H1 and every section.
  - Step 4: `favicon.ico` frames are byte-identical to the design's 16/32/48 px ball PNGs; `/jogar` pages list the same icons; the preview zoom check is under T011.
  - Audit re-check: findings 1–16, 18, 20 and 23 hold locally; 2 (metadata in `<head>` for Googlebot) and 13 (preview bots) checked with their user agents. Lighthouse and the live behavior wait for T016.

- [x] T014 Self-review `git diff origin/main -M`:
  - a scope map under this task;
  - no tool folders;
  - nothing under `game/`;
  - `app/jogar/` changed only for the icon.

  Done: the branch contains `origin/main` (`14b716e`); 107 files. No tool folder, nothing under `game/`; `app/jogar/` has only `layout.tsx` (drops `/logo.png`) and its test. Scope map:
  - FR-001: `.claude/skills/` (14 folders).
  - FR-002: `specs/055-site-seo/audit.md`.
  - FR-003, FR-004: `app/robots.ts`, `app/sitemap.ts` and tests.
  - FR-005: `proxy.ts` and its test.
  - FR-006, FR-008: `app/layout.tsx`, `lib/constants.ts`, `app/(site)/page.tsx` and its test.
  - FR-007: `components/structuredData/` (`serializeJsonLd.ts`, the component, the test).
  - FR-009, FR-010: the language removal across `components/*Section/`, `siteHeader`, `footer`, `sitePage`, `gameButton`, `signupForm`, `lib/siteCopy/`, `lib/validations.ts`, the deleted `languageSwitch/` and `lib/i18n*`, `resolveLanguage`, `setLanguage`, `getCachedSiteLanguage`; `tests/entry.spec.ts`.
  - FR-011, FR-012, FR-013, FR-022: `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png`, `app/icons.test.ts`, `public/brand/`, `app/jogar/layout.tsx` and its test, the share image in `app/(site)/page.tsx`, the logo in `structuredData.tsx`.
  - FR-019: `public/centralPreview.webp`.
  - FR-020: `app/not-found.tsx` and its test, `components/siteShell/`, `app/(site)/layout.tsx`, the 404 copy in `lib/siteCopy/`.
  - FR-021: `components/gameButtonSlot/`, `readGameButtonState.ts`, `sitePage`, `siteHeader`, `topSection`, the removed `siteContent.tsx` and `skeletons/siteSkeleton.tsx`.
  - Spec Kit: `specs/055-site-seo/` (spec, plan, research, data model, contract, quickstart, tasks, checklist, logo prompt).

- [ ] T015 With the user's ok, push and open the PR
      `RED-55: SEO do site (redzoneboss.com): skills de SEO no projeto e correções técnicas`.
- [x] T016 After the merge and the user's deploy:
  - run quickstart step 5 on the live site (Rich Results, link preview, Lighthouse SEO);
  - the user submits the sitemap to Search Console and Bing;
  - then `/finish-issue RED-55`.

  Done on 2026-10-11, against redzoneboss.com after the user's `yarn deploy:website` of `d1c85b4`:
  - Step 3 holds live: `robots.txt` and `sitemap.xml` match the crawl contract; `/jogar`,
    `/jogar/login` and `/nao-existe` answer 404 with "Página não encontrada"; the home head has the
    contract's title, description, canonical, `pt-BR`, robots, Open Graph and Twitter tags with
    `share-pt.png` (1200×630), two JSON-LD scripts (Organization with the logo, WebSite) and the
    48/512/180 px icons, with no `/logo.png`. The head is the same for no headers, Googlebot,
    WhatsApp, `Accept-Language: en-US` and the `site-lang=en-US` cookie, and there is no EN switch.
  - Link preview: Facebook, X, WhatsApp and Telegram user agents get `og:image` and
    `summary_large_image`, and the image answers 200 to each. The live favicon is byte-identical to
    `app/favicon.ico`.
  - Schema Markup Validator: 2 items (Organization, WebSite), 0 errors, 0 warnings. Google's Rich
    Results Test asks for a Google sign-in and a reCAPTCHA, so it is the user's to run.
  - Lighthouse 13.4 (Chrome DevTools): SEO, Accessibility and Best Practices 100 on mobile and
    desktop. The only flag is `label-content-name-mismatch` (weight 0): the logo link's
    `aria-label="Redzone Boss"` against its visible "REDZONE BOSS" on two lines.
  - Mobile LCP, Lighthouse 12.8 with simulated throttling, three runs: 1.5 s, 2.7 s and 2.9 s
    (performance 97, 94, 94), against the audit's 7.1 s. PageSpeed Insights' anonymous daily quota
    was used up, so these ran locally.
  - Still the user's: the Rich Results Test, and submitting the sitemap to Search Console and Bing.

---

## Dependencies

- T002 before T003. Phases 2 and 3 can start after T001; T009 needs T008; T018 needs T009.
- T011 needs the user's stack; T012 needs the user's export. Both can land last.
