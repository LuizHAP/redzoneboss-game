---
description: "Task list for RED-54, the site's new design"
---

# Tasks: The Site's New Design

**Input**: Design documents from `specs/054-site-redesign/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/copy.md,
contracts/page.md, quickstart.md

**Tests**: every new behavior gets a test that asserts what the visitor sees or what the server
receives (R11). Each one is shown to fail with its change reverted before the task is marked done,
and the proof is recorded under the task.

**Organization**: by user story, following plan.md's deliveries.

- Delivery 1 (foundation) is Phase 2.
- Delivery 2 (header and top section) is US1-A, US2 and US3, then the checkpoint.
- Delivery 3 is US1-B.
- US4 moves the game button.
- Deliveries 4 and 5 are the last phase.

Every delivery ends green on every gate. All source paths are under `packages/website/` unless
they start with `specs/`, `tests/` or the repository root.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story the task serves (US1 to US4)

---

## Phase 1: Setup

- [x] T001 Check the worktree `.worktrees/red-54`:
  - `.env`, `.env.development.local` and `.husky/_` are present;
  - `yarn install --immutable` passes;
  - record the baseline test totals of the tree (`yarn test` through `rtk proxy`): backend,
    shared and website (site and game projects).

  Done: `.env`, `.env.development.local` and `.husky/_` present; `yarn install --immutable` 0 when the worktree was made. Baseline at `a596d05`: backend 1,447 passed and 3 skipped, shared 937, website 945 (site 27, game 918).

- [x] T002 Design references (quickstart step 0):
  - In Chrome, signed in to claude.ai, open `Redzone Boss Site.dc.html` and confirm through
    `OmeletteService/GetFile` that its version is still `1791544772236193`. A newer version
    stops the work for the user.
  - In present mode, take full-page captures at a 1440 px and a 400 px window, in Portuguese and
    in English (the `lang` tweak). Scroll and stitch where the page is taller than the window.
  - Capture today's `/` from the user's stack at the same widths, in both languages, as the
    "before".
  - Keep everything in the scratchpad (`refs54/`), never in the repository.

  Done: GetFile reports version `1791544772236193`, as pinned. Present mode renders the design inside a sandboxed iframe; with this Chrome's page zoom, a 1440 px window is not 1440 CSS px, so the iframe was set to 1440 and 400 CSS px wide and captured (`refs54/design-1440-pt-top.jpg`, `design-400-pt-top.jpg`). English references were not taken: the design's EN button does not react in present mode, and changing the `lang` tweak could save into the user's design file; the layout is the same and the English text is pinned in `contracts/copy.md`. The rest of the page is captured section by section at T029. The "before" is today's `/` from this worktree's site on :3100 (the user's stack was down), full page at 1440 and 400 px in pt-BR and en-US (`refs54/before-*.png`).

---

## Phase 2: Foundational (Delivery 1)

**Purpose**: the palette, the fonts, the dark wrapper, the copy and the language resolution that
every section needs.

- [x] T003 [P] Add the design's palette as fixed colors `site.*` in `tailwind.config.ts` (R2:
      backgrounds, borders, text, red, amber, error). Leave the theme tokens and the game's colors
      alone.

  Done: `site.*` in `tailwind.config.ts` with the 21 colors of R2, plus a `font-site` family (`--font-site-sans`) for Barlow; the theme tokens, `redzone.*` and the game's colors are untouched.

- [x] T004 Wrap the site in a dark shell:
  - in `app/(site)/layout.tsx`, load Oswald (500, 600, 700) and Barlow (400, 600) with
    `next/font/google`, as the game's layout does;
  - wrap the children in `<div className="site-shell ...">` with the font variables,
    `color-scheme: dark`, the base text color and Barlow;
  - in `app/globals.css`, add `body:has(.site-shell)` with the page background `#0f0505`, and a
    `scroll-margin-top` for `.site-shell [id]` that clears the 68 px header (R3);
  - add a test next to `game/styles/gameShellStyles.test.ts`'s pattern, in
    `app/siteShellStyles.test.ts`. It checks that the body rule exists and is scoped to
    `.site-shell`, and that no site rule targets `.game-shell` or `:root`.

  Done: `app/(site)/layout.tsx` loads Barlow (400, 600) as `--font-site-sans` and Oswald (500, 600, 700) as `--font-display`, the game's variable name, and wraps the children in `.site-shell` (page background, Barlow 16/1.5, base text, `color-scheme: dark`). `app/globals.css` gets `body:has(.site-shell)` with `theme('colors.site.page')` and `.site-shell [id] { scroll-margin-top: 68px }`. `app/siteShellStyles.test.ts`: the two new rules failed before the CSS and pass with it; the third case guards that no unscoped `body` rule paints the page dark. The wrapper carries no `lang` yet (T017).

- [x] T005 [P] Replace the site's copy in `lib/i18n.ts` with [contracts/copy.md](contracts/copy.md):
  - every key in both languages, the features and FAQ as ordered pairs, and the added strings
    (`pvAlt`, `langSwitch`, `suSending`, `metaTitle`);
  - keep `playGame` and `continueGame`;
  - keep the `Language` type and `getTranslations`;
  - add `lib/i18n.test.ts`: both languages have the same keys, four features and five FAQ items,
    and the headline and `navCta` in each language match the contract.

  Done: the copy lives in `lib/siteCopy/` (`types.ts`, `siteCopyPtBr.ts`, `siteCopyEnUs.ts`, `getSiteCopy.ts`) instead of `lib/i18n.ts`, which would pass the size limit with both languages. Today's `translations` in `lib/i18n.ts` stay until T025 removes the old components that read them. `lib/siteCopy/siteCopy.test.ts` (4 cases: same keys, four features and five questions, the headline and call to action, the game button labels) fails without the module.

- [x] T006 Language resolution (R4, data-model):
  - `lib/i18nContext.tsx` resolves the language with a valid `site-lang` cookie first, then
    `Accept-Language` (`pt…` → `pt-BR`, else `en-US`);
  - `lib/setLanguage.ts` is a `'use server'` action that takes form data `lang`, rejects anything
    but `pt-BR`/`en-US`, and sets the cookie (path `/`, one year, `SameSite=Lax`);
  - tests in `lib/i18nContext.test.ts` and `lib/setLanguage.test.ts`: the cookie wins, the header
    decides without it, an invalid cookie is ignored, the action sets the cookie and rejects
    other values.

  Done: `lib/resolveLanguage.ts` (`SITE_LANGUAGE_COOKIE`, `isLanguage`, `resolveLanguage`), `lib/setLanguage.ts` (server action; ignores anything but the two languages; cookie `site-lang`, path `/`, one year, `SameSite=Lax`, `HttpOnly`) and `getSiteLanguage()` in `lib/i18nContext.tsx`. `getLanguageFromHeaders` stays until the page switches over (T011). Tests: `lib/resolveLanguage.test.ts` (4), `lib/setLanguage.test.ts` (2), `lib/i18nContext.test.ts` (2), all failing before the code. Data model updated: the cookie is `HttpOnly`.

**Checkpoint**: gates green; `/` still shows today's page, now inside the dark shell.

---

## Phase 3: User Story 1-A — Header and top section (Priority: P1) 🎯 MVP

**Goal**: the new header and top section, as in the design, at both widths.

**Independent Test**: `/` at 1440 and 400 px shows the header and top section like the design's
references; the links reach their anchors.

- [x] T007 [P] [US1] Create `components/wordmark/wordmark.tsx`, with its types in `types.ts`:
  - "REDZONE" white, then "BOSS" in a red block with an amber bottom band;
  - two sizes, header (22 px, 34 px tall, 4 px band) and footer (18 px, 28 px, 3 px), as in
    [contracts/page.md](contracts/page.md);
  - its accessible name is "Redzone Boss".

  Done: `components/wordmark/` (header 22 px/34 px tall/4 px band, footer 18 px/28 px/3 px), `role=img` named "Redzone Boss". The site's buttons share `components/siteButton/siteButtonVariants.ts` (cva: red and outline tones, amber focus outline).

- [x] T008 [P] [US1] Create `components/sectionHeading/sectionHeading.tsx`, with types: eyebrow
      (Oswald 13 px, amber, letter spacing 0.16em, optional 28×2 px rule) and an `h2` (Oswald
      52/36 px, uppercase, line height 1).

  Done: `components/sectionHeading/` (eyebrow and `h2`, 36/52 px) on top of `components/eyebrow/` (Oswald 13 px amber, optional 28×2 px rule), which the top section also uses before its `h1`.

- [x] T009 [US1] Create `components/siteHeader/siteHeader.tsx`, with types, per the contract:
  - sticky, 68 px, the wordmark linking to `#top`;
  - wide only: links to `#preview`, `#features`, `#faq` and the red `navCta` → `#signup`;
  - a slot for the language switch (T016) and one for the game button (T026).
  - Through `WrapperLink`, the links fire `link_clicked` as today.

  Done: `components/siteHeader/`, sticky 68 px, the wordmark linking to `#top`, and wide-only links to `#preview`, `#features`, `#faq` and the red `navCta` → `#signup`. The in-page links are plain anchors (they work without JavaScript); `WrapperLink` and its `link_clicked` event stay for the links that leave the page (email, Instagram, T024). The language switch (T016) and the game button (T026) go into the nav.

- [x] T010 [US1] Create `components/topSection/topSection.tsx`, with types, as `#top`:
  - the stripes-and-glow background;
  - the two-column grid that wraps;
  - the eyebrow with its rule, the `h1` (`h1a`, line break, `h1b` in red) and the lede;
  - `ctaJoin` → `#signup` (red) and `ctaSee` → `#preview` (outline);
  - the card container `#signup`, holding today's `SignupForm` until T013.

  Done: `components/topSection/` as `#top`, with the stripes-and-glow background, the auto-fit grid, eyebrow, `h1`, lede, `ctaJoin` → `#signup`, `ctaSee` → `#preview`, and the `#signup` card holding today's `SignupForm` until T013.

- [x] T011 [US1] Rewire `app/(site)/page.tsx`: the header and top section in `Suspense` with the
      resolved language, followed for now by today's footer. Add `app/(site)/page.test.tsx`, which
      renders the page's sections for each language and checks the order, the anchors (`#top`,
      `#signup`) and the header links' targets.

  Done: `components/sitePage/sitePage.tsx` composes the page synchronously from the resolved language (header, `<main>` with the sections, then the footer passed as children), wrapped in `lang`. `app/(site)/page.tsx` resolves the language once with `getSiteLanguage` in a single `Suspense` and keeps today's footer for now; `getLanguageFromHeaders` is gone. `components/sitePage/sitePage.test.tsx` (jsdom, 4 cases: the `h1` and every header and top link target in Portuguese and English, the form inside `#signup` inside `#top`, the wordmark to `#top`, the wrapper's `lang`) failed without `SitePage`. On :3100 the header and the left column match the design at 1440 px.

---

## Phase 4: User Story 2 — Signup card (Priority: P1)

**Goal**: the design's card around today's signup logic (R6).

**Independent Test**: sign up a new address and see the confirmation stay; the same address
again shows the same confirmation and adds no row.

- [x] T012 [US2] In `lib/validations.ts`, use the design's invalid-email message (`suErr`) in both
      languages. Keep the name rules and their messages. Update the schema's test, or add one,
      to assert the new message.

  Done: `lib/validations.ts` uses the design's invalid-email text in both languages ("Digite um email válido." / "Enter a valid email address."); the name rules and the server's default schema are otherwise unchanged. New `lib/validations.test.ts` (3 cases); the email case failed with the old messages.

- [x] T013 [US2] Restyle `components/signupForm/signupForm.tsx` as the card in
      [contracts/page.md](contracts/page.md):
  - keep `react-hook-form`, the zod schema, the hidden bot trap, `postSignup`, the rate-limit and
    generic error messages, and the `newsletter_signup` event;
  - the labels are `suName`/`suEmail`, with the placeholders `Vince` and `you@example.com`;
  - the email border is red while invalid;
  - `suBtn` reads `suSending` while busy, and `suLegal` sits below;
  - delete `components/signupForm/components/signupPitch/`;
  - restyle `components/signupForm/components/signupSuccess/` as the confirmation (`okEyebrow`, `okTitle`, `okBody`),
    which stays; drop the five-second reset;
  - split the fields into a sub-component if the file passes 200 lines.

  Done: `components/signupForm/signupForm.tsx` keeps `react-hook-form`, the zod schema, the bot trap, `postSignup`, the 429 and generic messages and the `newsletter_signup` event. It is now the design's card: `suTitle`/`suSub`, labels `NOME`/`EMAIL` with the `Vince` and `you@example.com` placeholders, the red border and `aria-invalid` on an invalid field, `suSending` while busy, `suLegal`. It adds `noValidate`, so the browser's own bubble no longer hides the design's message. `signupPitch` is deleted; `signupSuccess` is the design's confirmation (`role=status`) and stays, with no five-second reset. 163 lines. The `h2`s take the design's `#f3eaea`, not white (also in `sectionHeading`).

- [x] T014 [US2] Create `components/signupForm/components/focusOnSignupHash/focusOnSignupHash.tsx`,
      a client helper that focuses the name field when the address is `#signup` (on load and on
      `hashchange`). Use it in the card.

  Done: `components/signupForm/components/focusOnSignupHash/` focuses the name field when the address is `#signup` (on load and on `hashchange`), and after a click on any `#signup` link, since a second click leaves the hash unchanged and fires no `hashchange`.

- [x] T015 [US2] Add `components/signupForm/signupForm.test.tsx`, with a jsdom pragma and `fetch`
      mocked:
  - a valid submit posts name, email and the bot trap, then shows the confirmation, which is
    still there after six seconds;
  - an invalid email shows `suErr` and posts nothing;
  - 429 shows the rate-limit message;
  - 500 shows the generic error and keeps the typed values;
  - a repeated email (`success: true`) shows the confirmation;
  - `#signup` focuses the name field.

  Done: `components/signupForm/signupForm.test.tsx` (jsdom, 7 cases): what is posted and the confirmation, the confirmation still there after six seconds, a repeated email confirmed the same way, the invalid email message with `aria-invalid` and nothing posted, the 429 message, the 500 message with the typed values kept, the focus on `#signup`. All 7 failed against today's form. Reverting one piece at a time: the five-second reset fails "keeps the confirmation" (the first version of that test passed with the reset, because fake timers were turned on after the timer was set; fixed), and removing the focus helper fails the focus case. The `noValidate` change is checked in the browser at T029, since jsdom does not block a submit on invalid fields.

---

## Phase 5: User Story 3 — Language (Priority: P2)

**Goal**: the PT/EN switch, remembered, with the page title in the chosen language.

**Independent Test**: a Portuguese browser gets Portuguese; switching to EN changes every text
and the title, and a reload keeps English.

- [x] T016 [US3] Create `components/languageSwitch/languageSwitch.tsx`, with types:
  - a `<form action={setLanguage}>` with two 32 px buttons named `lang` (`pt-BR`, `en-US`);
  - the current one is red with `aria-pressed="true"`, the group is labelled `langSwitch`;
  - put it in the header's slot, at every width.

  Done: `components/languageSwitch/`, a server component: `<form action={setLanguage}>` holding a group labelled `langSwitch` with two submit buttons `name=lang` (`pt-BR`/`en-US`, 32 px, Oswald 13 px); the current one is red with `aria-pressed=true`. It sits in the header between the section links and `navCta`, at every width. In a browser on :3100: Portuguese browser → PT pressed; EN → every text and the title in English, cookie `site-lang=en-US` (`HttpOnly`, `Lax`), still English after a reload. With JavaScript off the server renders the form with `name="lang"` and the hidden action id; EN posts it, and the page comes back in English with the cookie set.

- [x] T017 [US3] Wrap the page in `lang={language}` (the `.site-shell` div, or the page's
      `<main>`), and add `generateMetadata` in `app/(site)/page.tsx`:
  - `metaTitle`, `SITE_CONFIG.description[lang]` and the Open Graph locale for the language;
  - every other field of today's metadata stays in `app/(site)/layout.tsx`.

  Done: the `lang` wrapper came with `SitePage` (T011). `app/(site)/page.tsx` adds `generateMetadata`: `metaTitle`, `SITE_CONFIG.description[lang]`, Open Graph (`type`, `locale`/`alternateLocale` per language, `url`, `siteName`, title, description) and Twitter (`summary_large_image`). Title, description, Open Graph and Twitter left `app/(site)/layout.tsx`, which keeps keywords, authors, robots, Google verification, `formatDetection` and `other`. The dev server logs no warning for the dynamic metadata.

- [x] T018 [US3] Tests: `components/languageSwitch/languageSwitch.test.tsx` (jsdom) checks the two
      buttons, their values and the pressed state. The page and metadata test checks the
      Portuguese and English title and description, and the wrapper's `lang`.

  Done: `components/languageSwitch/languageSwitch.test.tsx` (jsdom, 3 cases: both buttons with their name and value, the pressed one per language, submit buttons in a form) and `app/(site)/page.test.ts` (2 cases: Portuguese and English title, description, Open Graph locale and Twitter card); both failed before the code. The wrapper's `lang` is covered by `sitePage.test.tsx`.

- [x] T019 **Mid-build checkpoint, stop and wait.**
  - Build the site from this worktree: `npx next dev -p 3100` in `packages/website`, or the
    user's `yarn dev`.
  - Capture header and top at 1440 and 400 px in both languages with `playwright-cli`.
  - Send the user the captures next to T002's references, with every difference seen so far and
    the decisions to confirm (the game button's outline style, R5; the confirmation that stays,
    R6).
  - Continue only after their answer, recorded under this task.

  Done: header and top captured from :3100 at 1440 and 400 px in both languages and put next to the design (`refs54/checkpoint-1440-pt.png`, `checkpoint-400-pt.png`, `build-1440-en-US.png`). The first 400 px design capture wrapped the two buttons onto two lines; the design's iframe had a scrollbar inside its 400 px, and at 400 px of usable width the design puts them side by side as the build does. Sent to the user with the deviations so far, the game button's outline style (R5) and the open copy questions. The user answered "Ok, continue" on 2026-10-10: the outline game button and the look of header and top are accepted; the FAQ and features copy stays open for T031.

---

## Phase 6: User Story 1-B — The rest of the page (Priority: P1)

**Goal**: preview, vision, features, FAQ, community and footer, as in the design; the old site
pieces removed.

**Independent Test**: the whole page side by side with T002's references at both widths and in
both languages.

- [x] T020 [US1] Capture the Central for the preview (R8):
  - On the user's stack, with the local `game` flag on and the local account, open
    `/jogar/dashboard` at 1440 px wide.
  - Clip 1440×1180 after `networkidle` plus 5 s, and convert it to WebP with sharp into
    `public/centralPreview.webp`, under 250 KB.
  - Check that it shows no email or other personal data.
  - Turn the flag back to how the user had it.

  Done: on the user's stack (`.worktrees/red-46`, the same game code as main) with the local `game` flag on and the local account, `/jogar/dashboard` at 1440×1180 in dark mode (the first capture came out light, as the headless browser defaults to a light system theme, and with the Next dev badge; both fixed: `colorScheme: dark`, badge hidden for the shot). Converted with sharp to `public/centralPreview.webp`, 1440×1180, 56 KB. No email or other personal data on it. It shows the game as it is: the old header and logo (RED-43), week 3 of the local season, and the Roster Pulse's payroll over the cap from the local data. At the user's request (2026-10-10) the payroll block was hidden for the capture (its `mt-4 border-t pt-4` wrapper set to `display: none`), so the card ends after the top players; recaptured, 1440×1180, 55 KB. The flag was left on, as the user had it.

- [x] T021 [P] [US1] Create `components/previewSection/previewSection.tsx`, with types, as
      `#preview`: the heading, `pvBody`, the 1440:1180 frame with `next/image` (`pvAlt`, lazy,
      `sizes` for 1200 px and full width), and `pvNote`. Delete `public/game-preview.jpg`.

  Done: `components/previewSection/` as `#preview`: the heading block (max 640 px), the 1440:1180 frame with `next/image` (`/centralPreview.webp`, `pvAlt`, `fill`, `sizes` for 1200 px and full width, `object-top`), and `pvNote`. `public/game-preview.jpg` is deleted. The image itself comes from T020. Sections share `components/siteSection/` (side padding 20 px, 64/104 px vertical, bottom rule, 1200/880/760 px widths).

- [x] T022 [P] [US1] Create `components/visionSection/visionSection.tsx` and
      `components/featuresSection/featuresSection.tsx`, with types, per the contract: the vision
      band with `vi1` and `vi2`; the four numbered tiles `01`–`04` with 1 px rules.

  Done: `components/visionSection/` (band `#140707`, auto-fit grid 360 px with 40/64 px gaps, `vi2` in Oswald 24 px uppercase under a rule) and `components/featuresSection/` as `#features` (four tiles `01`–`04` in a grid separated by 1 px `#2e1717` rules).

- [x] T023 [P] [US1] Create `components/faqSection/faqSection.tsx`, with types, as `#faq` (R7):
  - five `<details name="site-faq">`, the first one `open`;
  - each `<summary>` holds the question and a sign box that shows `+`, or `–` in amber when open;
  - the answer below.

  Done: `components/faqSection/` as `#faq`: five `<details name="site-faq">`, the first one `open`; each `<summary>` hides the native marker and holds the question and a 28 px sign box showing `+`, or `–` in amber when open.

- [x] T024 [P] [US1] Create `components/communitySection/communitySection.tsx`, with types: the
      heading, `joBody`, and the red email button and outline Instagram button through
      `WrapperLink`. Restyle `components/footer/footer.tsx` with the small wordmark and `foot`.

  Done: `components/communitySection/` (red glow from the top, the email as a red button and Instagram as an outline button, both through `WrapperLink`, so `link_clicked` still fires) and `components/footer/footer.tsx`, now synchronous: the footer wordmark and `foot`.

- [x] T025 [US1] Finish the page:
  - `app/(site)/page.tsx` renders all eight sections in order;
  - redraw `components/skeletons/*` dark in the new shapes;
  - delete `components/header/`, `components/landingHero/`, `components/logo/` and
    `components/themeSwitcher/` once nothing imports them;
  - extend `app/(site)/page.test.tsx`: all eight sections in order with their anchors, the FAQ's
    shared name with only the first item open, four feature tiles, and the community links.

  Done: `SitePage` renders the header, the six sections in `<main>` and the footer; `app/(site)/page.tsx` renders it inside one `Suspense` with the new dark `components/skeletons/siteSkeleton.tsx`. Deleted: `components/header/`, `landingHero/`, `logo/`, `themeSwitcher/` and the three old skeletons. `gameButtonLabel` reads `getSiteCopy`, and `lib/i18n.ts` keeps only the `Language` type (the old `translations` and the detection helpers had no reader left). `sitePage.test.tsx` gains 6 cases (sections in order with their ids and headings, the preview's image and note, the four numbered features, the FAQ's shared name with only the first item open, the community links, the footer), all failing before the sections existed. Site tests 67/67.

---

## Phase 7: User Story 4 — Game button (Priority: P2)

**Goal**: RED-46's button in the new places, following the flag (R5).

**Independent Test**: flag off shows "Ver o jogo" and no game button; flag on shows the button
in the header (wide) and in place of "Ver o jogo", with the session's label.

- [x] T026 [US4] Give `components/gameButton/gameButton.tsx` a `placement` (`header` | `top`)
      that sets the outline look of `ctaSee` (52 px in the top section, 38 px in the header).
      Keep its flag and session logic.

  Done: `GameButton` is now a synchronous link styled as the outline button (Oswald, uppercase like the design's other buttons; `top` 52 px, `header` 38 px), taking `hasSession` and a `placement`. The flag and session logic moved to `components/gameButton/readGameButtonState.ts`, which returns `null` while the game is closed (without reading the session) or `{ hasSession }`. Tests: `gameButton.test.tsx` rewritten for the new props (labels, `/jogar`, outline and height per placement) and `readGameButtonState.test.ts` (2 cases), all failing before the change.

- [x] T027 [US4] Place it:
  - in `siteHeader` beside `navCta`, wide only;
  - in `topSection` in place of `ctaSee`, deciding from one flag answer per render so the two
    never disagree;
  - extend `components/gameButton/gameButton.test.tsx` and the page test for both: flag off →
    `ctaSee` present and no `/jogar` link; flag on and no session → "Jogar"/"Play" in both
    places and no `ctaSee`; with a session → "Continuar"/"Continue".

  Done: `SitePage`, `SiteHeader` and `TopSection` take `game` (`GameButtonState | null`), read once per request by `components/sitePage/siteContent.tsx`, so the two buttons cannot disagree. Header: beside `navCta`, wide only; top: in place of `ctaSee`. `sitePage.test.tsx` gains 3 cases (closed: `ctaSee` and no `/jogar` link; open without a session: "Jogar" in header and top, no `ctaSee`; with a session: "Continue" twice), failing before. **Bug found on the way**: reading the flag in parallel with the language (`Promise.all`) ran `isGameOpen`'s `Date.now()` before the request's cookies and headers; with `cacheComponents` Next dev aborted and restarted the render, the aborted Supabase read came back as an error, and the 15 s cache kept "closed", so the page showed no button with the flag on. `SiteContent` now reads the language first, then the flag, as RED-46 did; `siteContent.test.tsx` fails with the parallel read and passes with the sequential one. `SiteContent` lives in a component because a page file may not export it, and the cached language moved to `lib/getCachedSiteLanguage.ts`, shared with `generateMetadata`. In a browser on :3100 with the local flag on: 1440 px shows "Jogar" in the header and the top, 400 px in the top only (the header's is hidden, as `navCta`); signed in with the local account, "Continue" in both. Site tests 74/74.

- [x] T028 [US4] Keep `tests/entry.spec.ts` true to the new page: the "Play" links on `/` while
      the flag is on. Adjust only its selectors, and only if the new markup needs it.

  Done: no change needed. `tests/entry.spec.ts` looks for links named "Play" with `href=/jogar` on `/`; the header's is first and visible at Playwright's default 1280 px, and the uppercase style does not change the link's text.

---

## Phase 8: Polish & Cross-Cutting (Deliveries 4 and 5)

- [x] T029 Run quickstart steps 2 to 5 on the running site:
  - compare the full page with T002's references at 1440 and 400 px in both languages;
  - check `scrollWidth` at 320, 400, 760, 1024 and 1440 px;
  - check the links and anchors, keyboard focus, the FAQ with JavaScript off, and the switch with
    JavaScript off;
  - sign up locally: new address, repeated address, invalid email, rate limit (delete the test
    rows afterwards);
  - check the light-theme visitor.

  Record every difference in the **Deviations** list below, as intentional with its reason or as a
  gap fixed in this task.

  Done: full page captured at 1440 and 400 px in both languages
  from :3100 and compared with the design shifted inside its iframe. Preview frame, vision,
  features, FAQ, community and footer match. Found and fixed: header, top and footer content
  started at 140 px instead of the design's 120 px at 1440 (the design pads a content-box
  1200 px box; the padding moved outside it, `aae3ab9`). Checks: no horizontal scroll at 320,
  400, 760, 1024 and 1440 px; Prévia, Recursos, FAQ and Receber novidades land at 68 px, just
  below the header, and the last one leaves the cursor in the name field; a visitor with
  `theme=light` saved gets `html.light` and still a dark body and shell; the FAQ opens one
  answer at a time by mouse and by Enter, with an amber `–`. Signup on the local Supabase: an
  invalid email shows the message with `aria-invalid`; a new address confirms and saves one row;
  the same address confirms again with no second row; past the development limit (20 a minute,
  5 per 15 minutes in production) the API answers 429 and the card shows the rate-limit message
  with the email kept; test rows deleted. Without JavaScript the streamed content stays behind
  the skeleton, as on today's site (spec edge case and research R10 corrected). With the Central
  screenshot from T020 the preview matches the design's frame, ratio and note.

- [x] T030 Check that `/jogar` did not change:
  - with the flag on, capture `/jogar/login` signed out, and `/jogar/dashboard` and
    `/jogar/roster` signed in, at 1280×1400;
  - compare them pixel by pixel with fresh captures from `main` (the user's stack) or with RED-46's
    references;
  - check that the theme the player saved still applies in the game.

  Done: with the flag on, `/jogar/login` signed out and `/jogar/dashboard` and `/jogar/roster` signed in, at 1280×1400, captured from the user's :3000 (`red-46`, main's game code) and from this branch's :3100 against the same backend: 0 differing pixels on all three. The site never writes the `theme` key, and both captures follow the same saved theme.

- [x] T031 **Copy confirmation, stop and wait** (R13, FR-014). Send the user the five FAQ answers
      and the four features in both languages, as built. Apply what they change to `lib/i18n.ts`
      and [contracts/copy.md](contracts/copy.md), and record the decision in the spec's
      Clarifications.

  Done: the user confirmed the five FAQ answers as designed, and chose to say only what the game already has in the features. Checked in the code first: players carry salary and contract years, the Central shows the payroll against the cap, the roster has a depth chart, seasons have 18 weeks with division standings and playoff seeds; playoff games, free agency, trades and the draft do not exist yet. The user approved the new texts for features 02 and 03 in both languages (spec Clarifications); `lib/siteCopy/` and `contracts/copy.md` updated, and the change is in the deviation list.

- [x] T032 Run every gate at the tip through `rtk proxy`, judged by exit code (quickstart step 1),
      and compare the totals with T001: `yarn install --immutable`, `yarn typecheck`, `yarn lint`,
      `yarn lint:arch`, `yarn prettier --check .`, `yarn build`, `yarn test`. Run the E2E suite if
      ports 3000 and 3001 are free; otherwise say so.

  Done at `abb82e0`, through `rtk proxy` and judged by exit code: `yarn install --immutable`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, Prettier on every changed file, `yarn build`, `yarn test`, all 0. Tests: backend 1,447 passed and 3 skipped, shared 937, website 992 (site 74, game 918). Against T001: backend, shared and game unchanged; site 27 → 74. The E2E suite did not run: ports 3000 and 3001 hold the user's stack from `.worktrees/red-46`, which Playwright would reuse instead of this branch. After the gates only a comment changed (the FAQ's), checked with ESLint and Prettier.

- [x] T033 Self-review `git diff main -M`:
  - every hunk maps to an FR in a scope map recorded under this task;
  - no tool folders (`.claude-flow/`, `.swarm/`, `ruvector.db`, `agentdb.rvf*`);
  - no file under `game/` or `app/jogar/` changed;
  - no component over 200 lines.

  Done: `git diff origin/main -M`, 85 files. Scope map:
  - FR-001…FR-004 (the page as designed): `tailwind.config.ts` (`site.*`, `font-site`), `app/(site)/layout.tsx` (fonts, `.site-shell`), `app/globals.css`, `components/{siteButton,wordmark,eyebrow,sectionHeading,siteSection,siteHeader,topSection,previewSection,visionSection,featuresSection,faqSection,communitySection,footer,sitePage}/`, `components/skeletons/siteSkeleton.tsx`; removed `components/{header,landingHero,logo}/` and the old skeletons.
  - FR-005…FR-007: the anchors in `siteHeader` and `topSection`, `signupForm/components/focusOnSignupHash/`, `faqSection`.
  - FR-008, FR-009: `components/signupForm/` and its sub-components, `lib/validations.ts`.
  - FR-010, FR-011: `lib/{resolveLanguage,setLanguage,i18nContext,getCachedSiteLanguage}.ts*`, `components/languageSwitch/`, `generateMetadata` in `app/(site)/page.tsx`, the metadata moved out of the layout, `lang` on `SitePage`.
  - FR-012: the `body:has(.site-shell)` rule, `components/themeSwitcher/` removed.
  - FR-013: `components/gameButton/` (`readGameButtonState`, `types`, `gameButtonLabel`), `components/sitePage/siteContent.tsx`.
  - FR-014: `lib/siteCopy/`, `lib/i18n.ts` reduced to the `Language` type.
  - FR-015: `previewSection`, `public/centralPreview.webp`; `public/game-preview.jpg` removed.
  - FR-016: `communitySection`. FR-017: the layout keeps the remaining metadata; `StructuredData`, analytics and `WrapperLink` untouched. FR-019: the amber focus outlines. FR-020: the tests.
  - Docs: `specs/054-site-redesign/`.

  No file under `game/` or `app/jogar/`, no tool folder (`.claude-flow/`, `.swarm/`, `ruvector.db`, `agentdb.rvf*`; the ones `git add` caught once were dropped by amending a local commit). Largest component: `signupForm.tsx`, 163 lines. Every added comment states a reason; the FAQ's "without JavaScript" became "lets the browser keep one answer open".

- [x] T034 Record the results under each task. With the user's ok, push (the pre-push hook must
      print test totals) and open the PR `RED-54: Novo design do site (redzoneboss.com)`, with the
      captures next to the design.

  Done: pushed after the pre-push hook's full suite (backend 1,447 and 3 skipped, shared 937, website 992); PR #18, with the design and the build side by side at 1440 and 400 px and the preview section attached. Before the PR the user asked to hide the payroll line from the Central screenshot (T020).

- [ ] T035 After the merge, the user's steps: `yarn deploy:website --dry-run`, then
      `yarn deploy:website`, and a look at redzoneboss.com in both languages and on a phone.

---

## Deviations from the design

Filled by T019 and T029. Each row is intentional (with the spec or research line) or a gap that was
fixed.

| Where               | Design                                                                      | Build                                                                                                                                     | Why                                    |
| ------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Signup card         | validates the email in the browser only, no request                         | posts to today's API with today's name rules and messages under each field                                                                | FR-008, R6                             |
| Signup confirmation | replaces the form and stays                                                 | the same; today's site removed it after 5 s                                                                                               | design, R6                             |
| Repeated email      | not drawn                                                                   | the same confirmation, no new row                                                                                                         | FR-009, R6                             |
| PT/EN switch        | component state, opens in Portuguese                                        | a form posting to the server: the browser's language first, the choice kept in a cookie, works without JavaScript                         | Q3, R4                                 |
| Game button         | none                                                                        | while the game is open: outline button beside `navCta` (wide) and in place of `ctaSee` (T026, pending the checkpoint)                     | Q1, R5                                 |
| Features 02 and 03  | contracts, free agency, trades and the draft; 18-week seasons with playoffs | only what the game has: salaries, contracts, the salary cap and the depth chart; 18-week seasons, division standings and the playoff race | user, 2026-10-10 (spec Clarifications) |
| Preview             | the live Career HQ mockup ("gameday") scaled into the frame                 | a screenshot of the game's current Central (T020), its payroll block hidden at the user's request                                         | Q6, R8                                 |

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1-A → US2 → US3 → **checkpoint T019** → US1-B → US4 → Phase 8.
- US2 needs T010's card container; US3 needs T009's header slot; US4 needs T009 and T010.
- T020 needs the user's stack and the local game flag; it can run any time before T021.
- T031 can be asked as soon as T025 shows the text, and must be answered before T034.

## Parallel Opportunities

- Phase 2: T003 and T005 together, then T004 and T006.
- US1-A: T007 and T008 together, then T009 and T010.
- US1-B: T021, T022, T023 and T024 touch different files and can run together once T020 is done
  (T021 needs the image).

## Implementation Strategy

- **MVP**: Phases 1 to 5, the new header and top section with the working card and the language
  switch, shown to the user at T019 before the rest is built.
- Then US1-B completes the page, US4 brings the game button back, and Phase 8 validates, confirms
  the copy and ships.
