---
description: 'Tasks for the launch marketing, partner program and privacy policy'
---

# Tasks: Launch Marketing, Partner Program and Privacy Policy

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: written first wherever they prove a behavior: the campaign rules, both routes, the pages'
required content, and both migrations.

**Rules for every task**:

- Run from `.worktrees/red-56`, and judge the gates by exit code through `rtk proxy`.
- The agent never starts the dev servers, never posts, creates accounts or sends messages.
- The user authorized the whole process without questions (2026-10-12): push and the PR go without
  asking; the merge is the user's.
- Site paths are relative to `packages/website`, backend paths to `packages/backend/src`.

## Format: `[ID] [P?] [Story] Description`

- US1: the origin of a sign-up; US2: the privacy policy; US3: partner application, `/partners` and
  the media kit; US4: the supporters page; US5: the marketing documents.

---

## Phase 1: Setup

- [x] T001 Check the worktree: `yarn install --immutable` done, `.env` and `.env.development.local`
      copied, `.husky/_` present; record the `main` commit the branch starts from (`555259a`).

---

## Phase 2: Foundational (the database)

- [x] T002 Write `db/signupCampaignMigration.test.ts` first (PGlite, `initTestDatabase({ seed: false })`):
  - `newsletter_signups` has nullable `utm_medium`, `utm_campaign`, `utm_content`;
  - `partner_applications` exists with the columns of [data-model.md](data-model.md), a unique
    email, RLS on, and insert policies for `anon` and `service_role` only.

  Run it and see it fail.

- [x] T003 Add `db/schema/partnerApplications.ts` (Drizzle, following `featureFlags.ts` for RLS and
      policies, `anonRole` and `serviceRole` from `drizzle-orm/supabase`) and its line in
      `db/schema/schema.ts`; run `yarn db:generate` (name `partner_applications`); then
      `yarn workspace @endzone/backend drizzle-kit generate --custom --name signup_campaign` and
      write the three `ADD COLUMN IF NOT EXISTS` statements. T002 passes, with `rowLevelSecurity`
      and `migrationFiles` tests still green.

**Checkpoint**: the schema is ready.

---

## Phase 3: User Story 1 - A partner's link counts for the partner (Priority: P1) 🎯 MVP

**Goal**: FR-001 to FR-004. **Independent Test**: quickstart step 3.

- [x] T004 [P] [US1] Write `lib/campaign/readCampaign.test.ts` first, against
      [contracts/campaignCapture.md](contracts/campaignCapture.md): valid and invalid `ref`
      (uppercase lowered, spaces, symbols, 1 and 41 characters), UTM trimming and limits, nothing
      found gives `null`. Then `lib/campaign/types.ts` and `lib/campaign/readCampaign.ts`.
- [x] T005 [P] [US1] Write `lib/campaign/signupOrigin.test.ts` first: `ref` beats `utmSource`, which
      beats `website`; medium, campaign and content carried or null. Then `lib/campaign/signupOrigin.ts`.
- [x] T006 [US1] Write `lib/campaign/campaignStore.test.ts` first (jsdom): save then load, the most
      recent save wins, a `sessionStorage` that throws gives `null` and no error. Then
      `lib/campaign/campaignStore.ts` (key `rzb-campaign`).
- [x] T007 [US1] `components/campaignCapture/campaignCapture.tsx` (client, renders nothing): on mount,
      `readCampaign(window.location.search)` and save when found; mount it in
      `app/(site)/layout.tsx`. Test in `campaignCapture.test.tsx`: a page with `?ref=x` saves, a page
      without leaves the earlier value.
- [x] T008 [US1] The sign-up sends the campaign: `components/signupForm/postSignup.ts` adds the stored
      campaign to the body; extend `signupForm.test.tsx` (the body carries `ref` when stored).
- [x] T009 [US1] Write `app/api/signup/route.test.ts` first (mock `@/lib/supabase/api` and the rate
      limit): the insert gets `source: 'quarta-pra-uma'` with `ref`, `source: 'x'` and the UTM columns
      with UTM, `source: 'website'` with nothing or a bad `ref`; the duplicate and honeypot answers
      stay as today. Then change `app/api/signup/route.ts` and `lib/validations.ts` (an optional
      campaign schema reused by both routes).

**Checkpoint**: sign-ups carry their origin.

---

## Phase 4: User Story 2 - A visitor knows what happens to their data (Priority: P1)

**Goal**: FR-005, FR-006, FR-012 (privacy link). **Independent Test**: quickstart step 5.

- [x] T010 [US2] Write `app/(site)/privacy/page.test.tsx` first: the page renders each topic of
      [contracts/sitePages.md](contracts/sitePages.md) (controller, contact `SITE_CONFIG.email`, data
      per form, PostHog and Google analytics, purposes, legal basis, retention, rights, withdrawal,
      last update), its metadata title and canonical. Then `components/privacyPolicy/` (sections
      under 200 lines each) and `app/(site)/privacy/page.tsx`.
- [x] T011 [US2] The sign-up's legal line links to `/privacy` (`lib/siteCopy/` and
      `components/signupForm/`), with a test; the footer (`components/footer/footer.tsx`) links to
      Parceiros, Apoiadores and Privacidade, with a test; `app/sitemap.ts` lists the four pages, with
      `sitemap.test.ts` updated; the header's anchors become `/#preview`, `/#features`, `/#faq`,
      `/#signup` and the logo `/` (research D10), with its test adjusted only where the href is
      asserted.

**Checkpoint**: the policy is one click away from the form and every footer.

---

## Phase 5: User Story 3 - A creator applies to be a partner (Priority: P2)

**Goal**: FR-007 to FR-010. **Independent Test**: quickstart step 4.

- [x] T012 [US3] Write `app/api/partners/route.test.ts` first, against
      [contracts/partnersApi.md](contracts/partnersApi.md): valid application stored with the visit's
      origin and `consented_at`; duplicate email answered 200 without a second insert; honeypot;
      each invalid field and missing consent give 400 with Portuguese messages; rate limit 429;
      database failure 500. Then `lib/validations.ts` (`partnerApplicationSchema`),
      `lib/partners/savePartnerApplication.ts` and `app/api/partners/route.ts`.
- [x] T013 [US3] `components/partnerForm/` (client; react-hook-form like the sign-up; fields, consent
      checkbox linking `/privacy`, honeypot, success and error states) with
      `partnerForm.test.tsx` first: validation messages, consent required, the body sent with the
      stored campaign, success shown.
- [x] T014 [US3] `components/partnerProgram/` (who it is for, what the partner gets, what is asked,
      the rules: paid-partnership label or #publi, no giveaways, no real league marks, how the link
      works) and `components/mediaKit/` (downloads of `brand/wordmark-dark.svg`,
      `brand/wordmark-light.svg`, `brand/icon.svg`, `brand/share-pt.png`, `hqPreview.webp`; the
      one-line, paragraph and key-facts texts), then `app/(site)/partners/page.tsx` with metadata.
      Test `app/(site)/partners/page.test.tsx`: each section present, every download points at an
      existing file in `public/`, no forbidden word (NFL, AFC, NFC, Super Bowl, R$).

**Checkpoint**: a creator can apply.

---

## Phase 6: User Story 5 - The owner runs the launch (Priority: P2)

**Goal**: FR-016. **Independent Test**: quickstart step 6.

- [x] T015 [P] [US5] `docs/marketing/X_POSTS.md`: the 10 posts and the thread from
      [research-2026-10-10.md](research-2026-10-10.md) section G, revised (no Portuguese-interface
      claim, no price, no in-game partner team, links with `ref`/UTM). Check every post with a
      script kept in the scratchpad (X count, link = 23): all ≤ 280. Record the counts in the file.
- [x] T016 [P] [US5] `docs/marketing/PARTNER_OUTREACH.md`: the DM templates (first contact and
      follow-up), the proposal paragraph matching `/partners`, how to make a partner link, the
      rules (rótulo de parceria paga ou #publi, sem sorteio, sem marcas), and when to renew.
- [x] T017 [US5] `docs/marketing/LAUNCH_PLAN.md`: the funnel; the six-week calendar (week 0 now,
      weeks 1 to 6 from 19/out to 29/nov) with the owner's and the agent's parts; measurement queries
      on `newsletter_signups` and `partner_applications` by `source` and campaign; the price and
      channel decisions with the research's recommendation and the owner questions from the spec;
      the owner's checklist. Add `docs/marketing/` to `docs/README.md`.

---

## Phase 7: User Story 4 - Supporters are recognized (Priority: P3)

**Goal**: FR-011. **Independent Test**: quickstart step 5.

- [x] T018 [US4] `lib/supporters/{supporters,types}.ts` (empty array), `components/supporterList/`
      and `app/(site)/supporters/page.tsx` with metadata. Test first in
      `app/(site)/supporters/page.test.tsx`: the empty state links to `/partners`; with a mocked
      list, each supporter shows name, platform and an external link with `rel="noopener"`.

---

## Phase 8: Community links (FR-013)

- [x] T019 `lib/constants.ts` reads `NEXT_PUBLIC_WHATSAPP_CHANNEL_URL` and `NEXT_PUBLIC_DISCORD_URL`;
      `components/communityLinks/` renders the links that are set and nothing otherwise, used in the
      footer and the sign-up's success message. Test both states. Document both variables in
      `.env.example`.

---

## Phase 9: Polish, validation and hand-off

- [x] T020 On the user's stack (already running from this worktree or the main checkout: check the
      cwd of ports 3000/3001 first): `supabase migration up` for the new migrations, then quickstart
      steps 3 to 5 with `playwright-cli`, test emails only, and record each result here. If the stack
      runs from another checkout, record that the check waits and continue.

  **Done (2026-10-12), in part**: the user's servers run from `.worktrees/red-57`, so the pages of
  this branch could not be opened on their stack; the visual check waits for a stack on this
  branch. `supabase migration up --local` applied both migrations (the three columns and
  `partner_applications`). Against the local Supabase with the publishable key, as the site sends:
  inserting an application answered 201, reading applications answered 200 with `[]` (RLS keeps
  them private), and a sign-up with `source` and UTM columns answered 201 and was stored as sent.
  The test rows were deleted.

- [x] T021 Gates (quickstart step 1 and 2): install, typecheck, lint, lint:arch, prettier, build,
      test; `git diff origin/main -- supabase/migrations` holds only this feature's migrations.
      Record the counts.
- [x] T022 Self-review `git diff origin/main -M`: scope map (file → FR) under this task; no tool
      folders; no forbidden word on the pages or in the docs; comments only for non-obvious whys.

  **Done (2026-10-12)**: install, typecheck, lint, lint:arch, Prettier (after formatting this
  file), build and test exit 0: backend 1,482 passed and 3 skipped, shared 937, website 1,078. The
  migrations diff holds only `partner_applications` and the three sign-up columns. 82 files; no
  tool folder; no league mark on the pages or in `docs/marketing/`; no price on the pages or in
  the posts. Scope map:
  - FR-001–FR-004: `lib/campaign/`, `components/campaignCapture/`, `app/(site)/layout.tsx`,
    `components/signupForm/postSignup.ts`, `app/api/signup/route.ts` and their tests, the
    `signup_campaign` migration.
  - FR-005, FR-006: `app/(site)/privacy/`, `components/privacyPolicy/`,
    `components/pageHeading/`, the legal line in `signupForm.tsx` and `lib/siteCopy/`.
  - FR-007–FR-010: `app/(site)/partners/`, `components/partnerProgram/`, `components/mediaKit/`,
    `components/contentBlock/`, `components/partnerForm/` (and the `url` type in `signupField`),
    `app/api/partners/`, `lib/partners/`, `lib/validations.ts`, `db/schema/partnerApplications.ts`,
    `schema.ts`, the `partner_applications` migration and `signupCampaignMigration.test.ts`.
  - FR-011: `app/(site)/supporters/`, `components/supporterList/`, `lib/supporters/`.
  - FR-012: `components/footer/`, `app/sitemap.ts`, `components/siteHeader/siteHeader.tsx` and
    `sitePage.test.tsx` (anchors to the home sections, research D10).
  - FR-013: `components/communityLinks/`, `lib/constants.ts`, `signupSuccess.tsx`, `.env.example`.
  - FR-016: `docs/marketing/`, `docs/README.md`.
  - Records: `specs/056-launch-marketing/`, and `specs/057-fictional-league/tasks.md` (RED-57's
    merge and publish).

- [x] T023 Push and open the PR "RED-56: Divulgação: programa de parceiros, política de privacidade e
      material de lançamento" (body: what changed, the decisions by default, the owner questions,
      the owner's checklist, the scope map, the validation). Watch CI until green.

  **Done (2026-10-12)**: PR #23; CI green on `69916fa`.

- [x] T025 Owner review of PR #23 (spec, Session 2026-10-12, owner review): page addresses in
      English (`app/(site)/partners`, `supporters`, `privacy`, every link, the sitemap, the docs and
      this folder; no redirect); every site page in one shared frame with the header and the footer
      (`components/siteFrame/`, used by `sitePage.tsx` and the three pages); the FAQ's contact
      question with an email link (`lib/siteCopy/`, `faqSection.tsx`); "Contato" in the footer.
      Tests: each page sits between the header and the footer, the frame's order, the FAQ's last
      answer and the footer's mailto. Each new test failed with its change reverted.
- [x] T026 The game's address follows FR-018 (owner, 2026-10-12): `app/jogar` → `app/play`, every
      `/jogar` in `gamePaths.ts`, `proxy.ts`, `robots.ts`, `vitest.config.ts`, the tests, the e2e
      specs, `playwright.config.ts`, `supabase/config.toml`, the docs and the constitution (1.0.3).
      No redirect. Applied migrations keep their comments. Owner: add
      `https://redzoneboss.com/play/**` to the real project's redirect URLs and restart the local
      Supabase from a checkout with the new `config.toml`.

- [x] T024 After the user merges: watch the `main` run and its publish (RED-58), check the three
      pages on redzoneboss.com, record it on the next branch, then `/finish-issue RED-56`.

  **Done (2026-10-12, recorded on RED-60's branch)**: merged as `ca000d7` (PR #23); the `main` run
  passed and published at 18:55:49 UTC, and Supabase applied the migrations. On redzoneboss.com,
  `/partners`, `/supporters` and `/privacy` answer 200 with the header, the footer and their
  titles; the FAQ ends with "Como falo com vocês?"; `/play`, `/jogar` and `/parceiros` answer 404;
  the sitemap lists the three pages and `robots.txt` disallows `/play`; the five media kit files
  download. Linear was already Done (no API key to delete it); worktree and local branch removed.

---

## Dependencies

- T002 → T003 before T009 and T012 (columns and table).
- US1: T004 and T005 in parallel; T006 → T007 → T008; T009 after T004, T005 and T003.
- US2 is independent of US1 (T010, T011).
- US3 needs T003 and the campaign helpers (T004–T006).
- US5 (docs) is independent and can run any time; T015 and T016 in parallel.
- US4 and the community links are independent.
- T020 to T024 last, in order.

## Parallel Opportunities

- T004 and T005; T015 and T016; T018 and T019 once T011 lands (they share the footer).

## Implementation Strategy

1. The schema (Phase 2), then US1 (the measurable funnel) and US2 (the policy): the MVP that makes
   traffic safe and countable.
2. US3 (partners), US5 (documents), US4 (supporters), community links.
3. Check on the user's stack, gates, self-review, PR.
