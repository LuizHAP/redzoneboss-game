# Implementation Plan: Open Sign-up in Portuguese, Protected Against Abuse

**Branch**: `lpansarini/red-131-cadastro-aberto-portugues-protecao-contra` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/131-open-signup-hardening/spec.md`

## Summary

The game is open to the public. This issue closes what is left, in six stories:

1. **Abuse limits (US1).** Two career limits inside the game's server, counted from `careers.started_at` in
   one transaction with the pick: at most 5 new careers per non-admin account in 24 hours and 200 per
   hour across all non-admin accounts. A refused pick writes nothing, sends `career_limit_reached` and
   shows an English alert on the franchise screen with when to try again. Supabase Auth's per-IP limit
   stays the outer layer, but the local stack does not enforce it (research R2), so a sign-up burst
   script shows the refusal through CAPTCHA with Cloudflare's test keys instead. A repeatable PGlite
   script measures rows and space per career; the cost per 1,000 accounts and careers and a read-only
   cleanup plan are written in `abuseCost.md`.
2. **Portuguese account screens (US2).** One typed Portuguese dictionary (`game/lib/accountCopy/`) for
   sign-in, sign-up, forgot-password, new-password, the provider buttons and every error. Supabase
   errors are shown by `code`, never by message (`game/lib/authErrors/authErrorText.ts`). A language
   walk test renders every state of the four screens and fails on any text outside the dictionary.
   Each error shown sends `auth_error_shown`.
3. **Portuguese emails and a confirmation link that lands (US3).** The four account emails and their
   subjects in Portuguese, regenerated into `supabase/templates`. The sign-up's `emailRedirectTo`
   moves to a new route `/play/auth/confirm` that exchanges the code for the cookie session; when the
   exchange fails (another browser), it lands on the sign-in screen with an "e-mail confirmado" note.
   A founder hand-off (`founderHandoff.md`) carries the paste-ready subjects and files and every panel
   check.
4. **Provider button follows its flag (US4).** Page-level tests for `/play/login` and `/play/signup`
   over the real `readOAuthProviders` on PGlite.
5. **"Jogar" first (US5).** With the game open, the game button becomes the red primary in the header
   (now also on phones, as the artboard draws) and in the top section, and the newsletter button the
   outline secondary. Closed, both stay as today. The click sends `link_clicked` with the place.
6. **CAPTCHA ready, off (US6).** Cloudflare Turnstile through `@marsidev/react-turnstile`, rendered
   only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set; its token goes to `signUp`,
   `signInWithPassword` and `resetPasswordForEmail`. No key is added; the founder enables it.

No migration (research R14). Nothing reaches the production project; every founder action is a
hand-off line.

## Technical Context

**Language/Version**: TypeScript 5, React 19.2, Next.js 16.4 App Router (Route Handlers, Server
Actions), Node 22

**Primary Dependencies**: `@supabase/ssr` 0.8 and `@supabase/supabase-js` 2.90.1 (auth-js error codes),
Drizzle ORM, `@react-email/components`, Radix-based game UI, Tailwind CSS, Vitest + Testing Library.
New: `@marsidev/react-turnstile` (US6; research R8)

**Storage**: Supabase Postgres; tests on PGlite built from `supabase/migrations`. No schema change: the
limits read the existing `careers.started_at` and `admins`

**Testing**: Vitest in `@endzone/league` (the limit counts on PGlite), `@endzone/website` (the action,
screens, route, pages, emails, site buttons, catalog) and `@endzone/tools` (the burst tally, the
footprint script's arithmetic). Manual checks in the Orca browser on the local stack, with the local
mail viewer (`http://localhost:54424`)

**Target Platform**: the site and the game in the browser (`redzoneboss.com`, `/play`), desktop and
phone

**Project Type**: web application in the Yarn monorepo (`packages/league`, `packages/website`,
`packages/tools`)

**Performance Goals**: the limit check adds two indexed-or-small count queries to a pick that already
copies ~2,800 rows; no measurable change. The site's header keeps streaming its button as today

**Constraints**: nothing reaches the production project (constitution V); no per-IP limit in the site's
own code (FR-001); the game screens stay English (Clarifications); launch text, newsletter and privacy
policy unchanged (FR-023, FR-024); files within the style guide's limits (components 200, hooks 100,
services 150, utils 100, tests 300); comments only for a non-obvious why

**Scale/Scope**: 1 to 3 visitors a day today; the limits are sized for a promoted launch (200
careers/hour ≈ 560k rows/hour worst case)

### Validation limits

There is no FormRequest in this repository. The fields the account screens send go to Supabase Auth,
whose rules are the source of truth:

| Field                     | Rule (local, `supabase/config.toml` / auth container)                     | Client check (FR-012)                          | Production                                    |
| ------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------- |
| email                     | format checked by Supabase (`email_address_invalid`, `validation_failed`) | required, trimmed                              | same rule; not verified (hand-off)            |
| password (sign-up, reset) | `minimum_password_length = 6` (`GOTRUE_PASSWORD_MIN_LENGTH=6`)            | required, at least 6, the two fields equal     | panel value not verified; hand-off asks for 6 |
| password (sign-in)        | none beyond required                                                      | required                                       | -                                             |
| CAPTCHA token             | verified by Supabase only when `[auth.captcha]` is on                     | required on submit only when a site key is set | off until the founder (FR-025)                |

### Readiness check

- **Contract status**: as shipped. Every piece built on is on `main`: `readOAuthProviders`,
  `/play/auth/callback`, `chooseCareerTeam`, `startCareer`, `authEmails.tsx`, the site's
  `GameButtonSlot`. No back-end half is pending. The production panel's values are not verified and
  are hand-off items (spec Assumptions).
- **Design source**: canvas "Redzone Boss Admin"
  (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), first page, boards:
  - "Home · Jogar em destaque (RED-131)" (`HomePlay.dc.html`), 1440 px, without and with a session;
  - "Home · Jogar em destaque, celular" (`HomePlayPhone.dc.html`), 390 px: the header shows only the
    red "JOGAR"/"CONTINUAR"; the top section shows the red game button then "ENTRAR NA LISTA" outline;
  - "Cadastro · CAPTCHA" (`SignupCaptcha.dc.html`, dark): the Turnstile widget after the last field and
    above the submit button, 300 × 65 px, centred, the same in sign-up, sign-in and forgot-password; the
    "Confirme que você não é um robô." alert at the top of the form;
  - "Cadastro · CAPTCHA, celular, tema claro" (`SignupCaptchaPhone.dc.html`);
  - "Entrar · português" (`LoginPt.dc.html`): normal and "E-mail ou senha incorretos." states.

  The boards' Portuguese copy was proposed by the designer; `contracts/accountCopy.md` keeps it word
  for word where it exists and adds what the boards do not draw (success alerts, every error,
  new-password screen, provider buttons). Deviations, each intentional: the widget's own text
  ("Confirme que você é humano", "CLOUDFLARE", "Privacidade · Termos") is Cloudflare's iframe, not our
  copy; the new-password screen and the provider buttons have no board (words change only, layout
  unchanged, spec "Design source").

- **States**: each account screen: form, sending, success (sign-up, forgot), error (local, Supabase by
  code, general, network), expired link (new password), authentication unavailable, provider buttons
  on/off, CAPTCHA on/off/failed. Franchise screen: limit refusal alert. Site: game open/closed × session
  yes/no × 1440/390 px. Loading: the new-password screen's spinner (aria-label in Portuguese). No new
  no-permission state.
- **Copy**: Portuguese only for the account screens and emails (`contracts/accountCopy.md`,
  `contracts/authEmails.md`); English for the franchise refusal (`contracts/careerLimits.md`), as the
  rest of that screen (FR-004). No Norwegian or English dictionary (Clarifications).
- **Gaps**: decided in `research.md`; the open questions for the owner, none blocking, are listed under
  Complexity Tracking.

## Constitution Check

_Checked before research and again after the design._

| Principle                                   | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear                  | PASS. The spec carries RED-131 and its three comments verbatim. Every file below maps to an FR (named in `tasks.md`). Not touched: the launch text, the privacy policy, the newsletter, the game screens' language, the production panel. Two small edits outside the account screens are FR-driven: the admin flag description that quotes the button's words (FR-010) and the franchise screen's refusal alert (FR-004)                               |
| II. Tested rules (non-negotiable)           | PASS. Tests first in every story: the limits on PGlite with row counts, the code mapping per code, the language walk over every state, the confirm route's three outcomes, the page-level provider test, the site buttons, the emails' language and subjects, the CAPTCHA token on and off. Each is shown failing with its change reverted (`quickstart.md` section 3). `yarn test` of league, website and tools before the PR                          |
| III. Code organization                      | PASS. camelCase folders and descriptive files, no `index` or barrels, types in `types.ts`. `loginScreen.tsx` (207) and `signupScreen.tsx` (226) are already over the 200-line limit; the change moves their form logic into `useLoginForm`/`useSignupForm` hooks and shares `AuthUnavailableCard` and `AuthErrorAlert`, so both end under 200. `auth.tsx` (≈370) and `franchiseScreen.tsx` (283) are over the limit today and only get a few lines each |
| IV. Server-authoritative, deterministic     | PASS. The career limits are decided by the server in the pick's transaction; the client only shows the refusal. No simulation or RNG touched                                                                                                                                                                                                                                                                                                            |
| V. Isolated environments and versioned data | PASS. Manual tests only on the local Supabase; the burst and footprint scripts refuse anything but this machine (`assertLocalServices`) or run on PGlite. No migration. `supabase/config.toml` changes only local values (rate limits, the commented CAPTCHA block, subjects). Production changes are the founder's, listed in `founderHandoff.md`                                                                                                      |
| VI. Measured features                       | PASS. `auth_error_shown` (browser: the sign-in and sign-up calls go from the browser to Supabase) and `career_limit_reached` (server, `captureServerEvent`) in `eventProperties.ts` and `eventCatalog.ts`, each on a new chart of "Redzone · Aquisição"; the game button reuses `link_clicked`. `catalogCoverage.test.ts` passes; `/finish-issue` runs `/sync-dashboards`                                                                               |

Quality gates: `yarn test` (league, website, tools), `yarn typecheck`, `yarn lint`,
`yarn prettier --check .`, the browser check at 1440 and 390 px in light and dark.

Re-check after design: no new violation. The new runtime dependency (`@marsidev/react-turnstile`) is
the one addition the reviewer should weigh (research R8).

## Project Structure

### Documentation (this feature)

```text
specs/131-open-signup-hardening/
├── spec.md
├── plan.md                 # This file
├── research.md             # R1–R16: decisions on the settled questions
├── data-model.md           # Limits, copy, error view, events, config values, footprint shape
├── quickstart.md           # Commands, revert checks, Orca browser steps
├── checklists/requirements.md
├── contracts/
│   ├── careerLimits.md          # league function, error, chooseTeam refusal, event
│   ├── accountCopy.md           # the full pt-BR dictionary and the code → text map
│   ├── authConfirmRoute.md      # GET /play/auth/confirm and the login screen's notes
│   ├── authEmails.md            # the four emails and their subjects in Portuguese
│   ├── siteGameButton.md        # header and top section per state and width
│   ├── captcha.md               # env var, widget props, token flow, founder order
│   ├── signupBurstScript.md     # yarn auth:signup-burst
│   ├── careerFootprintScript.md # yarn db:career-footprint
│   └── analyticsEvents.md       # auth_error_shown, career_limit_reached, link_clicked, charts
├── abuseCost.md            # (written during implementation) rows and space per career, cost per 1,000, cleanup plan
├── founderHandoff.md       # (written during implementation) paste-ready emails, panel checks, CAPTCHA order, drafts
└── tasks.md
```

### Source Code (repository root)

Every path exists or is marked (new).

```text
packages/league/src/services/career/
├── careerStartLimits.ts                 (new: the two limits, the one place their numbers live, and the count)
├── careerStartLimits.test.ts            (new: counts on PGlite, admins excluded, retry time)
├── careerLimitReachedError.ts           (new: scope and retryAt)
├── chooseCareerTeam.ts                  (existing: optional `limited` check inside the transaction)
└── chooseCareerTeam.test.ts             (new: refused pick writes no row, same team counts for nothing)

packages/tools/
├── package.json                         (existing: auth:signup-burst, db:career-footprint)
└── src/
    ├── auth/signupBurst/
    │   ├── runSignupBurst.ts            (new: the CLI, local only)
    │   ├── tallySignupBurst.ts          (new: the tally, pure)
    │   ├── tallySignupBurst.test.ts     (new)
    │   └── types.ts                     (new)
    └── db/careerFootprint/
        ├── measureCareerFootprint.ts    (new: the CLI on PGlite)
        ├── careerFootprint.ts           (new: per-table deltas and the cost arithmetic)
        ├── careerFootprint.test.ts      (new)
        └── types.ts                     (new)

package.json                             (existing: root aliases auth:signup-burst, db:career-footprint)
supabase/config.toml                     (existing: email_sent, commented [auth.captcha] for Turnstile, pt subjects)
supabase/templates/{confirmation,recovery,email_change,invite}.html   (existing: regenerated)
.env.example                             (existing: NEXT_PUBLIC_TURNSTILE_SITE_KEY, empty)

packages/website/
├── package.json                         (existing: @marsidev/react-turnstile)
├── proxy.test.ts                        (existing: /play/auth/confirm opens while closed)
├── lib/opensWhileClosed.ts              (existing: adds gamePaths.authConfirm)
├── lib/emails/authEmails.tsx            (existing: Portuguese)
├── lib/emails/authEmails.test.ts        (existing: pt-BR lang, no English words, subjects)
├── lib/emails/authEmail/authEmail.tsx   (existing: pt-BR defaults for lang, fallback line, footer)
├── lib/emails/authEmail/types.ts        (existing: doc of lang)
├── lib/analytics/eventProperties.ts     (existing: auth_error_shown, career_limit_reached)
├── lib/analytics/eventCatalog.ts        (existing: two entries)
├── lib/analytics/dashboards/acquisitionDashboard.ts   (existing: two charts)
├── admin/lib/flagLabels.ts              (existing: the description quotes "Continuar com")
├── admin/screens/flagsScreen/flagsScreen.test.tsx     (existing: follows the description)
├── app/play/auth/confirm/route.ts       (new)
├── app/play/auth/confirm/route.test.ts  (new)
├── app/play/login/page.test.tsx         (new: flag → button, page level)
├── app/play/signup/page.test.tsx        (new)
├── components/gameButton/gameButton.tsx (existing: client, red, visible on phones in the header, link_clicked)
├── components/gameButton/gameButton.test.tsx          (existing: red, phone, click event)
├── components/gameButtonSlot/gameButtonSlot.tsx       (existing: `secondary` next to the open button)
├── components/gameButtonSlot/types.ts                 (existing)
├── components/gameButtonSlot/gameButtonSlot.test.tsx  (new: open/closed order)
├── components/siteHeader/siteHeader.tsx (existing: newsletter outline when open, red when closed)
├── components/topSection/topSection.tsx (existing: game red first when open, as today when closed)
└── game/
    ├── lib/env.ts                       (existing: turnstileSiteKey)
    ├── lib/auth.tsx                     (existing: captchaToken option, emailRedirectTo → /play/auth/confirm)
    ├── lib/authSignUp.test.tsx          (existing: confirm route as redirect, token only when present)
    ├── lib/authSignIn.test.tsx          (new: sign-in carries the token only when present)
    ├── lib/franchise.tsx                (existing: keeps the refusal's message)
    ├── lib/passwordReset/passwordReset.ts        (existing: returns the error object, captchaToken)
    ├── lib/passwordReset/passwordReset.test.ts   (existing)
    ├── lib/oauth/signInWithProvider.ts           (existing: returns the error object)
    ├── lib/oauth/signInWithProvider.test.ts      (existing)
    ├── lib/accountCopy/
    │   ├── types.ts                     (new: AccountCopy)
    │   ├── accountCopyPtBr.ts           (new: screens)
    │   ├── authErrorCopyPtBr.ts         (new: errors by code)
    │   ├── getAccountCopy.ts            (new)
    │   └── accountCopy.test.ts          (new: every code of FR-013 has a text)
    ├── lib/authErrors/
    │   ├── authErrorText.ts             (new: unknown error → { code, text })
    │   ├── authErrorText.test.ts        (new)
    │   └── types.ts                     (new: AuthErrorView, AuthScreen)
    ├── __tests__/utils/textsOutsideCopy.ts       (new: the language walk's collector)
    ├── navigation/gamePaths.ts          (existing: authConfirm)
    ├── server/auth/completeEmailConfirmation.ts      (new)
    ├── server/auth/completeEmailConfirmation.test.ts (new)
    ├── server/actions/me/chooseTeam.ts  (existing: limited unless admin, refusal, event)
    ├── server/actions/me/chooseTeam.test.ts      (existing: limit cases)
    ├── components/auth/authErrorAlert/{authErrorAlert.tsx, authErrorAlert.test.tsx, types.ts}   (new: alert + auth_error_shown)
    ├── components/auth/authUnavailableCard/authUnavailableCard.tsx  (new: shared by sign-in and sign-up)
    ├── components/auth/captchaCheck/{captchaCheck.tsx, useCaptchaToken.ts, captchaCheck.test.tsx, types.ts}   (new)
    ├── components/auth/oauthButtons/oauthButtons.tsx         (existing: copy, code mapping, screen prop)
    ├── components/auth/oauthButtons/oauthButtons.test.tsx    (existing)
    ├── components/auth/oauthButtons/types.ts                 (existing: screen)
    ├── screens/loginScreen/loginScreen.tsx                   (existing: copy, notes, captcha)
    ├── screens/loginScreen/useLoginForm.ts                   (new)
    ├── screens/loginScreen/oauthErrorText.ts                 (existing: dictionary)
    ├── screens/loginScreen/linkNote.ts                       (new: emailConfirmed / linkError / hash error)
    ├── screens/loginScreen/loginScreen.test.tsx              (existing: Portuguese assertions)
    ├── screens/loginScreen/loginScreenLanguage.test.tsx      (new: language walk, sign-in states)
    ├── screens/signupScreen/signupScreen.tsx                 (existing)
    ├── screens/signupScreen/useSignupForm.ts                 (new)
    ├── screens/signupScreen/signUpErrorText.ts               (existing: removed; folded into authErrorText)
    ├── screens/signupScreen/signupScreen.test.tsx            (existing)
    ├── screens/signupScreen/signupScreenLanguage.test.tsx    (new)
    ├── screens/forgotPasswordScreen/forgotPasswordScreen.tsx (existing)
    ├── screens/forgotPasswordScreen/forgotPasswordScreen.test.tsx   (existing)
    ├── screens/forgotPasswordScreen/forgotPasswordScreenLanguage.test.tsx   (new: language walk)
    ├── screens/resetPasswordScreen/resetPasswordScreen.tsx   (existing)
    ├── screens/resetPasswordScreen/resetPasswordScreen.test.tsx     (existing)
    ├── screens/resetPasswordScreen/resetPasswordScreenLanguage.test.tsx     (new: language walk)
    ├── screens/franchiseScreen/franchiseScreen.tsx           (existing: renders the refusal alert)
    ├── screens/franchiseScreen/components/teamPickRefusal/teamPickRefusal.tsx   (new)
    └── screens/franchiseScreen/franchiseScreen.test.tsx      (existing: refusal shown)
```

**Structure Decision**: the existing monorepo. The limit lives in the league next to `chooseCareerTeam`
so the count shares the pick's transaction (FR-005); the website holds the action, the screens, the
route and the site. The two scripts live in `packages/tools`, beside the other local-only `db:*`
scripts. The written results (`abuseCost.md`, `founderHandoff.md`) live in the spec folder.

## Complexity Tracking

No constitution violation to justify. Choices the reviewer should know:

| Choice                                                                    | Why                                                                                                         | Simpler alternative rejected because                                         |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| New dependency `@marsidev/react-turnstile`                                | handles the script load, the explicit render, reset and expiry, the way Supabase's docs wire Turnstile      | a hand-written loader is ~80 more lines of browser timing code to test (R8)  |
| A new route `/play/auth/confirm` instead of reusing `/play/auth/callback` | the callback needs `provider` and sends `game_login` with it; a confirmation has neither                    | overloading the callback mixes two flows and their failure meanings (R4)     |
| The burst criterion shown with CAPTCHA test keys, not the per-IP limit    | the local auth server applies per-IP limits only with a rate-limit header the CLI never sets (R2, measured) | a fake proxy that injects the header is a test of our proxy, not of Supabase |
| Two refactors inside the touched screens (form hooks, shared card/alert)  | sign-in and sign-up are already over the 200-line limit and this change adds to them                        | leaving them grows two files the style guide already flags                   |

Open questions for the owner (proposed default in brackets; none blocks the build):

1. The local `enable_confirmations` stays `false`, and the quickstart switches it on for the email
   checks only? [Yes: committing `true` would make every local sign-up go through the mail viewer.]
2. The per-IP criterion is met with CAPTCHA's test keys plus the career limits, since the local stack
   cannot enforce the per-IP limit (R2)? [Yes; the founder checks the production values in the panel.]
3. The cost estimate depends on the production plan (Free: 500 MB database; Pro: 8 GB disk included).
   Which plan is the project on? [Assume Pro; `abuseCost.md` gives both.]
