---
description: 'Task list for RED-131: open sign-up in Portuguese, protected against abuse'
---

# Tasks: Open Sign-up in Portuguese, Protected Against Abuse

**Input**: Design documents from `specs/131-open-signup-hardening/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications", taken unattended), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before its code. Tasks marked "passes at once" cover a rule that already exists (the provider flag rule); the revert check in Polish proves them by removing what they cover.

**Organization**: grouped by user story. Paths are from the repository root; `L/` stands for `packages/league/src/`, `W/` for `packages/website/`, `G/` for `packages/website/game/`, `T/` for `packages/tools/src/` and `S/` for `specs/131-open-signup-hardening/`. League tests run with `yarn workspace @endzone/league run test <path>`, website tests with `yarn workspace @endzone/website run test <path>`, tools tests with `yarn workspace @endzone/tools run test <path>`. Add no comment that narrates a task or cites an FR or task ID; a comment is only for a non-obvious why. Never start the site's dev server. Do not touch `supabase/migrations`, `packages/database`, `W/lib/siteCopy/`, `W/components/privacyPolicy/`, `W/components/signupForm/`, `W/app/api/signup/`, the game screens other than the franchise screen's refusal, or anything in the production project.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree, a known baseline and the design source, checked before code

- [x] T001 In `.worktrees/red-131` run `yarn install`, copy `.env` and `.env.development.local` from the repository root, `yarn build:shared`, then the targeted baseline `yarn workspace @endzone/website run test game/screens/loginScreen game/screens/signupScreen game/screens/forgotPasswordScreen game/screens/resetPasswordScreen game/components/auth game/lib/authSignUp.test.tsx lib/emails components/gameButton game/server/actions/me/chooseTeam.test.ts` and `yarn workspace @endzone/league run test src/services/career`; all green; `git status` shows only `S/`
- [x] T002 [P] Read the five boards named in `S/plan.md` (canvas "Redzone Boss Admin", first page; local copies in the session scratchpad `canvas131/project/`) against `S/contracts/accountCopy.md`, `S/contracts/captcha.md` and `S/contracts/siteGameButton.md`; note any difference under a new heading R17 at the end of `S/research.md`. If a board contradicts a contract, stop and ask the owner
- [ ] T003 [P] (needs the running site) Find the port the running site serves and its folder (`lsof -iTCP -sTCP:LISTEN`, `lsof -a -p <pid> -d cwd`); if it does not serve `.worktrees/red-131`, tell the owner before the browser tasks (never start a server). Take "before" screenshots of `/`, `/play/login` and `/play/signup` at 1440 px and 390 px into `evidences/`
  - Not run: needs the owner (shared local stack and running site). Steps: find the port with `lsof -iTCP -sTCP:LISTEN`, check the folder with `lsof -a -p <pid> -d cwd`, take the six screenshots into `evidences/`.

**Checkpoint**: deps installed, baseline green, design source and server known

---

## Phase 2: Foundational

**Purpose**: the dictionary, the error view type and the hand-off documents every story writes into

**CRITICAL**: no story starts before this phase is done.

- [x] T004 [P] Create `G/lib/accountCopy/types.ts` with `AccountCopy` and `AuthErrorCopy` as in `S/data-model.md` (`byCode` keyed by the codes of `S/contracts/accountCopy.md`, `providerReturn` keyed by `OAuthErrorCode` from `G/lib/oauth/types.ts`)
- [x] T005 [P] Create `G/lib/authErrors/types.ts` with `AuthScreen` and `AuthErrorView`
- [x] T006 Create `G/lib/accountCopy/authErrorCopyPtBr.ts` (local checks, Supabase codes, invite refusal, provider returns, general) and `G/lib/accountCopy/accountCopyPtBr.ts` (common, login, signup, forgotPassword, resetPassword, providers, and `errors` from the first file) with the exact words of `S/contracts/accountCopy.md`, plus `G/lib/accountCopy/getAccountCopy.ts` returning it (depends on T004)
- [x] T007 [P] Create `S/founderHandoff.md` with its headings only: Decision and limits, Account emails, Supabase panel checks, Provider flags, CAPTCHA (order), Drafts PENDING FOUNDER, Not verified
- [x] T008 [P] Create `S/abuseCost.md` with its headings only: Rows and space per account, Rows and space per career, Cost per 1,000, Burst test, Cleanup plan

**Checkpoint**: foundation ready

---

## Phase 3: User Story 1 - A script cannot fill the database with fake careers (Priority: P1) MVP

**Goal**: per-account and game-wide career limits in the pick's transaction, measured footprint and cost, a burst script and a read-only cleanup plan

**Independent Test**: on PGlite, the 6th career of an account in 24 hours and the 201st of the hour are refused with 0 rows written and an admin is never refused; `yarn auth:signup-burst` reports what the local stack does

### Tests for User Story 1 (write first, see them fail)

- [x] T009 [P] [US1] Create `L/services/career/careerStartLimits.test.ts` on PGlite, seeding `careers` rows directly (ended, with `started_at` set) and an `admins` row: 4 careers in 24 h → null; 5 → `{ scope: 'account', retryAt: oldest + 24 h }`; a career started 25 h ago is not counted; 200 non-admin careers in the last hour → `{ scope: 'game', retryAt: oldest + 1 h }`; 61-minute-old careers not counted; admins' careers not counted toward 200
- [x] T010 [P] [US1] Create `L/services/career/chooseCareerTeam.test.ts`: with `limited: true` and 5 careers in 24 h, a new team throws `CareerLimitReachedError` and the counts of `careers` and `career_players` (`L/testing/countRowsForTest.ts`) are unchanged and the active career is still active; the active career's own team returns it with no error; without options the pick starts a career as today
- [x] T011 [P] [US1] Add to `G/server/actions/me/chooseTeam.test.ts`: a non-admin with 5 careers in 24 h gets `{ ok: false, error: 'not_allowed', message: 'You started 5 franchises in the last 24 hours. Try again in about N hours.' }`, no new rows, one `career_limit_reached { scope: 'account' }` and no `franchise_chosen` (`serverEventsForTest`); with 200 careers of others in the hour the message "Too many new franchises are starting right now. Try again in about N minutes." and `scope: 'game'`; an admin (`makeAdminForTest`) past both limits gets `ok: true`
- [x] T012 [P] [US1] Add to `G/lib/franchise.test.tsx`: when `chooseTeam` answers a refusal with a `message`, `error` is that message; without one, today's text. Add to `G/screens/franchiseScreen/franchiseScreen.test.tsx`: the mocked `useFranchise().error` shows in an alert above the teams
- [x] T013 [P] [US1] Create `T/auth/signupBurst/tallySignupBurst.test.ts`: answers `[ok, ok, over_request_rate_limit, …]` give `accepted`, `refusedByCode`, `firstRefusalAt`; `--expect-refusal` verdict false when nothing was refused or an account was created after the first refusal
- [x] T014 [P] [US1] Create `T/db/careerFootprint/careerFootprint.test.ts`: per-table deltas divided by the number of careers, totals, and MB per 1,000 from fixed before/after snapshots

### Implementation for User Story 1

- [x] T015 [US1] Create `L/services/career/careerLimitReachedError.ts` and `L/services/career/careerStartLimits.ts` (`CAREER_START_LIMITS`, `CareerLimitScope`, `CareerLimitHit`, `findCareerStartLimit`) as in `S/contracts/careerLimits.md`; T009 passes
- [x] T016 [US1] Give `L/services/career/chooseCareerTeam.ts` the `{ limited, now }` options and the check between the same-team return and `endCareer`, inside the transaction; T010 passes (depends on T015)
- [x] T017 [US1] Add `career_limit_reached: { scope: CareerLimitScope }` to `ServerEventProperties` in `W/lib/analytics/eventProperties.ts`, its entry in `W/lib/analytics/eventCatalog.ts`, and the chart `career_limit_refusals` in `W/lib/analytics/dashboards/acquisitionDashboard.ts` as in `S/contracts/analyticsEvents.md`; `yarn workspace @endzone/website run test lib/analytics` green
- [x] T018 [US1] In `G/server/actions/me/chooseTeam.ts` pass `{ limited: !player.admin }`, catch `CareerLimitReachedError`, send `career_limit_reached` and throw `ActionRefusal('not_allowed', message)` with the copy of `S/contracts/careerLimits.md` built by a new `G/server/actions/me/careerLimitMessage.ts`; T011 passes (depends on T016, T017)
- [x] T019 [US1] Keep the refusal's `message` in `G/lib/franchise.tsx` and render `error` through a new `G/screens/franchiseScreen/components/teamPickRefusal/teamPickRefusal.tsx` (destructive `Alert`) in `G/screens/franchiseScreen/franchiseScreen.tsx`; T012 passes
- [x] T020 [P] [US1] Create `T/auth/signupBurst/types.ts`, `T/auth/signupBurst/tallySignupBurst.ts` and the CLI `T/auth/signupBurst/runSignupBurst.ts` as in `S/contracts/signupBurstScript.md` (local guard, sign-ups with the anon key, count by prefix through `DATABASE_URL`, removal of its own accounts unless `--keep`); add `auth:signup-burst` to `packages/tools/package.json` and the root alias to `package.json`; T013 passes
- [x] T021 [P] [US1] Create `T/db/careerFootprint/types.ts`, `T/db/careerFootprint/careerFootprint.ts` and the CLI `T/db/careerFootprint/measureCareerFootprint.ts` as in `S/contracts/careerFootprintScript.md` (PGlite via `T/tests/testDatabase.ts`, 20 accounts, `startCareer` from `@endzone/league`); add `db:career-footprint` to `packages/tools/package.json` and the root alias; T014 passes
- [x] T022 [US1] In `supabase/config.toml` set `email_sent = 30` under `[auth.rate_limit]` and replace the commented hCaptcha example with a commented Turnstile block (`provider = "turnstile"`, the test secret, one line on why it stays commented), keeping `sign_in_sign_ups = 30` and `token_verifications = 30` (research R15)
- [ ] T023 [US1] Run `yarn db:career-footprint` and the read-only account sizes of `S/quickstart.md` 2.3; write `S/abuseCost.md`'s rows-and-space tables and cost per 1,000 accounts and per 1,000 careers on the Free and the Pro plan, with the price, its source and the date
  - Partly done: `yarn db:career-footprint` ran on PGlite (2026-11-28) and its tables are in `S/abuseCost.md`. Not run: needs the owner (shared local stack): quickstart 2.3 (`auth.users`/`auth.identities` sizes, read-only `psql`); the auth-schema line in `abuseCost.md` is an estimate until then. Prices not re-checked online (marked in `abuseCost.md`).
- [ ] T024 [US1] Write `S/abuseCost.md`'s Cleanup plan: the rule of FR-009, three read-only `select count(*)` queries (never confirmed after 30 days; careers with no finished game whose owner has not signed in for 60 days; ended careers), the steps a later issue would take after approval, and "nothing is deleted by RED-131"; run the queries on the local stack and record the counts
  - Partly done: rule, three read-only queries, steps and "nothing is deleted by RED-131" written. Not run: needs the owner (shared local stack): the three counts with `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "<query>"`, recorded in the table in `abuseCost.md`.
- [ ] T025 [US1] Run `yarn auth:signup-burst --count 40` on the local stack as committed; record the tally and research R2's explanation under Burst test in `S/abuseCost.md`; write `S/founderHandoff.md`'s "Decision and limits" (FR-001's three layers, the career limits, the per-IP values to check in the panel, the email cap against the Resend plan)
  - Partly done: `founderHandoff.md` "Decision and limits" written. Not run: needs the owner (shared local stack): `yarn auth:signup-burst --count 40`; record the tally in `abuseCost.md` → Burst test.

**Checkpoint**: US1 works on its own: limits refuse on PGlite and in the browser (quickstart 4.7), numbers written

---

## Phase 4: User Story 2 - A Brazilian visitor creates an account and signs in in Portuguese (Priority: P1)

**Goal**: the four account screens and the provider buttons read only the dictionary; Supabase errors by code; `auth_error_shown`

**Independent Test**: the four language walks find nothing outside the dictionary in any state

### Tests for User Story 2 (write first, see them fail)

- [x] T026 [P] [US2] Create `G/lib/authErrors/authErrorText.test.ts`: each code of `S/contracts/accountCopy.md` → its text and code; `unexpected_failure` with "Database error saving new user" → `invite_refused`; another `unexpected_failure`, an unknown code, no code, an `AuthRetryableFetchError`, a thrown `Error` and `null` → `unknown` with the general text; Supabase's message never appears in the result
- [x] T027 [P] [US2] Create `G/lib/accountCopy/accountCopy.test.ts`: every FR-013 code has a non-empty text; every value is a non-empty string; no value equals a Supabase English message used in the tests
- [x] T028 [P] [US2] Create `G/components/auth/authErrorAlert/authErrorAlert.test.tsx` (mock `@/lib/analytics/trackEvent`): renders the text in a destructive alert; sends `auth_error_shown { screen, code }` once when an error appears and again only when it changes; renders and sends nothing for `null`
- [x] T029 [US2] Create `G/__tests__/utils/textsOutsideCopy.ts`: collects trimmed text nodes and `placeholder`, `aria-label`, `alt`, `title` under a container and returns those that are neither a flattened value of `getAccountCopy()` nor in `['Redzone Boss', 'Google', 'Apple', 'Discord']` (research R7)
- [x] T030 [P] [US2] Create `G/screens/loginScreen/loginScreenLanguage.test.tsx`: expect `[]` for the form, submitting, empty email, empty password, `invalid_credentials`, `email_not_confirmed`, `over_request_rate_limit`, an unknown code, each `oauthError`, the provider buttons on (three providers, divider), a provider start error, and the unavailable card (depends on T029)
- [x] T031 [P] [US2] Create `G/screens/signupScreen/signupScreenLanguage.test.tsx`: form, submitting, the four local checks, success, `weak_password`, `over_email_send_rate_limit`, invite refusal, unknown, providers on, unavailable card (depends on T029)
- [x] T032 [P] [US2] Create `G/screens/forgotPasswordScreen/forgotPasswordScreenLanguage.test.tsx`: form, sending, sent, empty email, `over_email_send_rate_limit`, unknown (depends on T029)
- [x] T033 [P] [US2] Create `G/screens/resetPasswordScreen/resetPasswordScreenLanguage.test.tsx`: opening spinner (aria-label), expired link, form, saving, too short, different, `same_password`, `session_expired`, unknown (depends on T029)
- [x] T034 [P] [US2] Update `G/screens/loginScreen/loginScreen.test.tsx`, `G/screens/signupScreen/signupScreen.test.tsx`, `G/screens/forgotPasswordScreen/forgotPasswordScreen.test.tsx`, `G/screens/resetPasswordScreen/resetPasswordScreen.test.tsx` and `G/components/auth/oauthButtons/oauthButtons.test.tsx` to assert the dictionary's words and that a Supabase error shows its mapped text, never its message; update `G/lib/passwordReset/passwordReset.test.ts` and `G/lib/oauth/signInWithProvider.test.ts` to expect the error object

### Implementation for User Story 2

- [x] T035 [US2] Create `G/lib/authErrors/authErrorText.ts` per the mapping rules of `S/contracts/accountCopy.md`; T026 and T027 pass
- [x] T036 [US2] Add `auth_error_shown: { screen: AuthScreen; code: string }` to `BrowserEventProperties` in `W/lib/analytics/eventProperties.ts`, its entry in `W/lib/analytics/eventCatalog.ts` and the chart `auth_errors_by_code` in `W/lib/analytics/dashboards/acquisitionDashboard.ts`; create `G/components/auth/authErrorAlert/authErrorAlert.tsx` and `types.ts`; T028 passes
- [x] T037 [P] [US2] Create `G/components/auth/authUnavailableCard/authUnavailableCard.tsx` (dictionary words, link home)
- [x] T038 [US2] Make `requestPasswordReset` and `setNewPassword` in `G/lib/passwordReset/passwordReset.ts` and `signInWithProvider` in `G/lib/oauth/signInWithProvider.ts` return `{ error: AuthError | null }`
- [x] T039 [US2] In `G/components/auth/oauthButtons/oauthButtons.tsx` and `types.ts` take a `screen` prop, read the button words and the divider from the dictionary, and show a start error through `authErrorText` and `AuthErrorAlert` (depends on T036, T038)
- [x] T040 [US2] Move the sign-in form state and submit into a new `G/screens/loginScreen/useLoginForm.ts`; make `G/screens/loginScreen/loginScreen.tsx` read the dictionary, use `AuthErrorAlert` (screen `login`) and `AuthUnavailableCard`; make `G/screens/loginScreen/oauthErrorText.ts` return an `AuthErrorView` from the dictionary; the screen ends under 200 lines; T030 and its part of T034 pass
- [x] T041 [US2] Move the sign-up form into a new `G/screens/signupScreen/useSignupForm.ts`; make `G/screens/signupScreen/signupScreen.tsx` read the dictionary, use `AuthErrorAlert` (screen `signup`) and `AuthUnavailableCard`, show `signup.success`; delete `G/screens/signupScreen/signUpErrorText.ts` (its rule is in `authErrorText`); the screen ends under 200 lines; T031 passes
- [x] T042 [P] [US2] Make `G/screens/forgotPasswordScreen/forgotPasswordScreen.tsx` read the dictionary and show errors through `authErrorText` and `AuthErrorAlert` (screen `forgot_password`); T032 passes (depends on T038)
- [x] T043 [P] [US2] Make `G/screens/resetPasswordScreen/resetPasswordScreen.tsx` read the dictionary (the spinner's aria-label included) and show errors through `authErrorText` and `AuthErrorAlert` (screen `reset_password`); T033 passes (depends on T038)
- [x] T044 [P] [US2] Change the provider flags' description in `W/admin/lib/flagLabels.ts` to quote "Continuar com ${name}" and follow it in `W/admin/screens/flagsScreen/flagsScreen.test.tsx`

**Checkpoint**: US2 works on its own: every account screen reads Portuguese (quickstart 4.3)

---

## Phase 5: User Story 3 - The account emails arrive in Portuguese and their links work (Priority: P1)

**Goal**: Portuguese emails and subjects, the confirmation link landing signed in or with a note, a paste-ready hand-off

**Independent Test**: on the local stack, the confirmation and reset emails read Portuguese and both links reach the game (quickstart 4.4 to 4.6)

### Tests for User Story 3 (write first, see them fail)

- [x] T045 [P] [US3] Extend `W/lib/emails/authEmails.test.ts` as in `S/contracts/authEmails.md`: `lang="pt-BR"`, no English word in the plain text, the four Portuguese subjects
- [x] T046 [P] [US3] Create `G/server/auth/completeEmailConfirmation.test.ts` with the five rows of `S/contracts/authConfirmRoute.md` and the `linkError` sanitising
- [x] T047 [P] [US3] Create `W/app/play/auth/confirm/route.test.ts`: `?code=abc` calls `exchangeCodeForSession('abc')` and answers 307 to `/play`; a failed exchange answers 307 to `/play/login?emailConfirmed=1`
- [x] T048 [P] [US3] Add to `W/proxy.test.ts`: `/play/auth/confirm` passes while the game is closed, as `/play/auth/callback`
- [x] T049 [P] [US3] Change `G/lib/authSignUp.test.tsx` to expect `emailRedirectTo` `${origin}/play/auth/confirm`
- [x] T050 [P] [US3] Add to `G/screens/loginScreen/loginScreen.test.tsx`: `?emailConfirmed=1` shows `login.emailConfirmed`; `?linkError=otp_expired` and a fragment `#error_code=otp_expired` show the `otp_expired` text and send `auth_error_shown { screen: 'login', code: 'otp_expired' }`; add the two notes to `G/screens/loginScreen/loginScreenLanguage.test.tsx`

### Implementation for User Story 3

- [x] T051 [US3] Give `W/lib/emails/authEmail/authEmail.tsx` the Portuguese defaults (`pt-BR`, fallback line, footer) and update the `lang` doc in `W/lib/emails/authEmail/types.ts`; write the four emails of `W/lib/emails/authEmails.tsx` as in `S/contracts/authEmails.md`
- [x] T052 [US3] Run `yarn workspace @endzone/website emails:auth` to rewrite `supabase/templates/{confirmation,recovery,email_change,invite}.html`; set the four Portuguese subjects in `supabase/config.toml`; T045 passes
- [x] T053 [US3] Add `authConfirm` (`/play/auth/confirm`) to `G/navigation/gamePaths.ts` and to `ACCOUNT_PATHS` in `W/lib/opensWhileClosed.ts`; T048 passes
- [x] T054 [US3] Create `G/server/auth/completeEmailConfirmation.ts` and `W/app/play/auth/confirm/route.ts` (server client from `@/lib/supabase/server`, as the callback); T046 and T047 pass
- [x] T055 [US3] Point `emailRedirectTo` in `G/lib/auth.tsx` to `gamePaths.authConfirm`; T049 passes
- [x] T056 [US3] Create `G/screens/loginScreen/linkNote.ts` (reads `emailConfirmed`, `linkError` and the fragment's `error_code`) and use it in `G/screens/loginScreen/loginScreen.tsx` for the success note and the error; T050 passes
- [x] T057 [US3] Write `S/founderHandoff.md`'s "Account emails" (per email: subject to type, file in `supabase/templates/` to paste, Authentication → Emails → Templates) and "Supabase panel checks" (confirmation on, Site URL `https://redzoneboss.com/play`, redirect allow list `https://redzoneboss.com/play/**`, minimum password length 6, per-IP and email limits, Resend plan and SPF/DKIM unverified)

**Checkpoint**: US3 works on its own (quickstart 4.4 to 4.6)

---

## Phase 6: User Story 4 - The social login button never leads to a provider that is off (Priority: P2)

**Goal**: page-level proof that the flag rules the button

**Independent Test**: the sign-in and sign-up pages render no provider button with the flags off, the button with the flag on and connected, none when not connected

### Tests for User Story 4 (passes at once; proven by the revert in Polish)

- [x] T058 [P] [US4] Create `W/app/play/login/page.test.tsx`: resolve the page's async child, render it with `useAuth` and `next/navigation` mocked, the flags on PGlite (`openServerTestDatabase({ seed: false })`), `readConnectedProviders` and `next/server`'s `connection` mocked: flags off → no `oauth-*` button and no "ou"; `auth_google` on and connected → "Continuar com Google"; on but not connected → none
- [x] T059 [P] [US4] Create `W/app/play/signup/page.test.tsx` with the same three cases

### Implementation for User Story 4

- [x] T060 [US4] Write `S/founderHandoff.md`'s "Provider flags": check `auth_google` and `auth_apple` in production's `/admin/flags`; a flag on without the provider connected shows nothing; connecting Google is the founder's (OAuth credentials)

**Checkpoint**: US4 proven (Polish revert check)

---

## Phase 7: User Story 5 - "Jogar" is the main action of the site (Priority: P2)

**Goal**: the game button red and first in the header and the top section while the game is open; its click recorded

**Independent Test**: the slot and the button tests; the home at 1440 and 390 px against the boards

### Tests for User Story 5 (write first, see them fail)

- [x] T061 [P] [US5] Update `W/components/gameButton/gameButton.test.tsx`: the red tone's class in both places; the header button visible at every width (no `hidden`); the top button `px-[26px]`; a click sends `link_clicked` with `link_text` "Jogar"/"Continuar", `link_url` "/play", `link_target` "header"/"top" (mock `@/lib/analytics/trackEvent` and `next/navigation`)
- [x] T062 [P] [US5] Create `W/components/gameButtonSlot/gameButtonSlot.test.tsx` (mock `readGameButtonState`): open → the game button, then `secondary`; closed → `closed` only

### Implementation for User Story 5

- [x] T063 [US5] Make `W/components/gameButton/gameButton.tsx` a client component with the red tone, the placements of `S/contracts/siteGameButton.md` and the click event; T061 passes
- [x] T064 [US5] Add `secondary` to `W/components/gameButtonSlot/gameButtonSlot.tsx` and `types.ts`; T062 passes
- [x] T065 [US5] In `W/components/siteHeader/siteHeader.tsx` pass the outline "RECEBER NOVIDADES" (hidden below 760 px) as `secondary` and today's red one as `closed`, with the closed layout as the Suspense fallback
- [x] T066 [US5] In `W/components/topSection/topSection.tsx` pass the outline "ENTRAR NA LISTA" as `secondary` and today's pair (red "ENTRAR NA LISTA", outline "VER O JOGO") as `closed` and as the fallback
- [ ] T067 [US5] (needs the running site) Quickstart 4.1 and 4.2 in the Orca browser at 1440 and 390 px, open and closed, with and without a session; screenshots next to the two Home boards in `evidences/`
  - Not run: needs the owner (running site, Orca browser): quickstart 4.1 and 4.2 at 1440 and 390 px against the two Home boards.

**Checkpoint**: US5 works on its own

---

## Phase 8: User Story 6 - CAPTCHA is ready for the founder to switch on (Priority: P3)

**Goal**: Turnstile in the three forms only with a site key; its token sent to Supabase; nothing changes without a key

**Independent Test**: with no key the requests equal today's; with the test key the widget shows and the token is sent

### Tests for User Story 6 (write first, see them fail)

- [x] T068 [P] [US6] Create `G/components/auth/captchaCheck/captchaCheck.test.tsx` (mock `@marsidev/react-turnstile` and `@game/lib/env`): no key → nothing rendered, `required` false; a key → the widget with `siteKey` and `language: 'pt-br'`; success sets the token, expiry and error clear it, `reset()` clears it
- [x] T069 [P] [US6] Extend `G/lib/authSignUp.test.tsx` and create `G/lib/authSignIn.test.tsx`: without a token the request object equals today's (no `captchaToken` key); with one, `options.captchaToken` is it
- [x] T070 [P] [US6] Extend `G/lib/passwordReset/passwordReset.test.ts`: `resetPasswordForEmail` gets `captchaToken` only when given
- [x] T071 [P] [US6] Add to `G/screens/signupScreen/signupScreen.test.tsx`, `G/screens/loginScreen/loginScreen.test.tsx` and `G/screens/forgotPasswordScreen/forgotPasswordScreen.test.tsx`: with a key and no token, submit sends nothing and shows "Confirme que você não é um robô."; with a token, the call carries it and the widget is reset after the answer; add the "check not done" state to the three language walks

### Implementation for User Story 6

- [x] T072 [US6] `yarn workspace @endzone/website add @marsidev/react-turnstile@1.6.3`
- [ ] T073 [P] [US6] Add `turnstileSiteKey` from `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to `G/lib/env.ts` (written out in full, as the other public variables) and an empty `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` with a one-line note to `.env.example`
  - Partly done: `turnstileSiteKey` in `G/lib/env.ts`. Not done: the empty `NEXT_PUBLIC_TURNSTILE_SITE_KEY=` line in `.env.example`, held back because the build was told not to touch `.env*`; the owner adds it (one line plus a note) or confirms `.env.example` is allowed.
- [x] T074 [US6] Create `G/components/auth/captchaCheck/captchaCheck.tsx`, `useCaptchaToken.ts` and `types.ts` as in `S/contracts/captcha.md`; T068 passes (depends on T072, T073)
- [x] T075 [US6] Give `signUp` and `signIn` in `G/lib/auth.tsx` and `requestPasswordReset` in `G/lib/passwordReset/passwordReset.ts` the optional `captchaToken`, spread only when present; T069 and T070 pass
- [x] T076 [US6] Wire `useCaptchaToken` and `CaptchaCheck` into `G/screens/signupScreen/useSignupForm.ts`, `G/screens/loginScreen/useLoginForm.ts` and `G/screens/forgotPasswordScreen/forgotPasswordScreen.tsx`, after the last field and above the button; T071 passes; the screens stay under 200 lines
- [x] T077 [US6] Write `S/founderHandoff.md`'s "CAPTCHA (order)" with the four steps of `S/contracts/captcha.md`, the reversed-order warning in bold, and copy the privacy-policy line and the launch text drafts from the spec's Assumptions under "Drafts PENDING FOUNDER"
- [ ] T078 [US6] (needs the running site and the owner's restart) Quickstart 4.8: CAPTCHA on locally with the test keys, the widget at 1440 and 390 px in dark and light against the two CAPTCHA boards, the "check not done" alert, then `yarn auth:signup-burst --count 40 --expect-refusal` (0 accepted, 40 `captcha_failed`, 0 accounts); record the result under Burst test in `S/abuseCost.md`; restore the local settings (quickstart 5)
  - Not run: needs the owner (local Supabase restart and dev server restart): quickstart 4.8, then `yarn auth:signup-burst --count 40 --expect-refusal`; record in `abuseCost.md`; restore per quickstart 5.

**Checkpoint**: all stories work

---

## Phase 9: Polish & Cross-Cutting Concerns

- [x] T079 Run every revert check of `S/quickstart.md` section 3, one at a time: revert, run the named test, see the stated failure, restore, see it pass; record each in `evidences/`. Includes the provider flag check for T058 and T059 and the "Sign In" check for FR-015
- [x] T080 [P] Line counts of every touched component, hook, service and test (`wc -l`): `loginScreen.tsx` and `signupScreen.tsx` under 200, hooks under 100, services under 150, tests under 300; no `index` file, no barrel, no comment that narrates the change or cites an ID (`git diff origin/main` read in full)
- [x] T081 [P] Scope check on `git diff origin/main --stat`: nothing under `supabase/migrations`, `packages/database`, `W/lib/siteCopy`, `W/components/privacyPolicy`, `W/components/signupForm`, `W/app/api/signup`; `supabase/config.toml` holds only the subjects, `email_sent` and the commented CAPTCHA block; every file maps to a task above
- [ ] T082 Full suites: `yarn test` (league, website, tools at least), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
  - Partly done: `yarn typecheck` and `yarn lint` green; prettier clean on every changed file and the spec folder; targeted suites green (league `src/services/career` 24 tests, tools `src/auth` + `src/db/careerFootprint` 9 tests, website game/screens, game/components/auth, game/lib, game/server/auth, game/server/actions/me, app/play, components, lib, admin/screens/flagsScreen, proxy.test.ts: 328 files, 2276 tests). The full `yarn test` runs through `yarn ci:local` by the coordinator.
- [ ] T083 (needs the running site) Run `S/quickstart.md` section 4 end to end in the Orca browser at 1440 and 390 px, light and dark, with screenshots in `evidences/`; restore the local stack (section 5)
  - Not run: needs the owner (running site, local stack changes for 4.4 to 4.8).
- [ ] T084 Read `S/founderHandoff.md` and `S/abuseCost.md` once more: every section filled, nothing left as a heading only, every founder action marked as the founder's; after the merge `/finish-issue` runs `/sync-dashboards` for the two new charts
  - Partly done: both documents read; every section filled; the sections that wait on local-stack runs say "Not run: needs the owner" with the steps. `/sync-dashboards` runs after the merge.

---

## Dependencies & Execution Order

- **Setup (Phase 1)** first; **Foundational (Phase 2)** blocks every story (the dictionary and the hand-off files)
- **US1 (Phase 3)** is independent of the other stories
- **US2 (Phase 4)** is independent of US1; it creates `useLoginForm`, `useSignupForm`, `AuthErrorAlert` and the walks that US3 and US6 extend
- **US3 (Phase 5)** after US2 for the login screen's notes (T050, T056); its emails and route (T045 to T049, T051 to T055) can start after Foundational
- **US4 (Phase 6)** after US2 (the button's Portuguese words)
- **US5 (Phase 7)** is independent of every other story
- **US6 (Phase 8)** after US2 (the form hooks) and after US3's `auth.tsx` change (T055)
- **Polish (Phase 9)** after the stories

### Parallel opportunities

- T004, T005, T007, T008 in Phase 2
- US1 tests T009 to T014 together; T020 and T021 together
- US2 tests T026 to T028, then T030 to T034 after T029
- US5 entirely in parallel with US1 to US3
- US3's email work (T045, T051, T052) in parallel with its route work (T046 to T049, T053 to T055)

---

## Implementation Strategy

1. Setup and Foundational.
2. US1 (the open risk) and US5 (independent) first; stop and show the owner the limits refusing in
   the browser and the home against the boards (mid-build checkpoint).
3. US2, then US3 and US4.
4. US6 last: it changes nothing visible without a key.
5. Polish.

## Notes

- Founder-gated items are documents, never code that reaches production: pasting the emails, enabling
  CAPTCHA, the privacy line, the launch text, the provider flags and connecting Google.
- The game screens other than the franchise refusal stay English (Clarifications).

## Revert evidence (T079)

Run on 2026-11-28 with a script that applies one revert, runs the named test file, records the
first failing test, restores the file and runs it again. Every row failed reverted and passed
restored. The "one English line" row failed two tests: the template file check and the Portuguese
language check.

| Change reverted                                           | Reverted     | First failing test                                                                                           | Restored                                                                                                                      |
| --------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | -------------- |
| chooseCareerTeam skips the limit                          | 1 failed     | 2 passed (3)                                                                                                 | chooseCareerTeam > refuses a new team past the account limit, writes nothing and keeps the active career                      | 3 passed (3)   |
| chooseCareerTeam skips the limit (action)                 | 2 failed     | 6 passed (8)                                                                                                 | choosing a team > career start limits > refuses a non-admin with 5 careers in 24 hours, writes nothing and says when to retry | 8 passed (8)   |
| game-wide count without admins exclusion                  | 1 failed     | 5 passed (6)                                                                                                 | findCareerStartLimit > does not count admins' careers toward the game-wide limit                                              | 6 passed (6)   |
| account limit not counted                                 | 1 failed     | 5 passed (6)                                                                                                 | findCareerStartLimit > refuses the 6th career of the day, until the oldest counted start leaves the window                    | 6 passed (6)   |
| chooseTeam limits admins                                  | 1 failed     | 7 passed (8)                                                                                                 | choosing a team > career start limits > never refuses an admin, past both limits                                              | 8 passed (8)   |
| chooseTeam sends no career_limit_reached                  | 2 failed     | 6 passed (8)                                                                                                 | choosing a team > career start limits > refuses a non-admin with 5 careers in 24 hours, writes nothing and says when to retry | 8 passed (8)   |
| franchise provider drops the message                      | 1 failed     | 5 passed (6)                                                                                                 | the player's franchise in the browser > shows the server's words when the refusal carries a message                           | 6 passed (6)   |
| franchise screen renders no refusal                       | 1 failed     | 10 passed (11)                                                                                               | a refused pick > shows the refusal above the teams and stays on the screen                                                    | 11 passed (11) |
| tally verdict ignores later acceptance                    | 1 failed     | 5 passed (6)                                                                                                 | expectedRefusalHeld > fails when a sign-up passed after the first refusal                                                     | 6 passed (6)   |
| footprint keeps unchanged tables                          | 1 failed     | 2 passed (3)                                                                                                 | footprintPerUnit > divides each table delta by the number of careers, largest first, and leaves unchanged tables out          | 3 passed (3)   |
| authErrorText returns error.message                       | 20 failed    | 7 passed (27)                                                                                                | authErrorText > maps invalid_credentials to its Portuguese text                                                               | 27 passed (27) |
| dictionary loses a code                                   | 2 failed     | 1 passed (3)                                                                                                 | the account dictionary > has a text for every Supabase code the screens handle                                                | 3 passed (3)   |
| Sign In typed back on the sign-in button                  | 17 failed    | 2 passed (19)                                                                                                | the sign-in screen speaks only Portuguese > in the form                                                                       | 19 passed (19) |
| AuthErrorAlert without trackEvent                         | 2 failed     | 1 passed (3)                                                                                                 | AuthErrorAlert > shows the text in a destructive alert and records it once                                                    | 3 passed (3)   |
| emailRedirectTo back to /play                             | 2 failed     | 1 passed (3)                                                                                                 | AuthProvider sign-up > sends the confirmation link to the route that signs the player in                                      | 3 passed (3)   |
| completeEmailConfirmation: failed exchange to /play/login | 3 failed     | 9 passed (12)                                                                                                | completeEmailConfirmation > says the email is confirmed when the code cannot sign in this browser                             | 12 passed (12) |
| linkError passed through unchecked                        | 4 failed     | 6 passed (10)                                                                                                | completeEmailConfirmation > never passes a link error like <script> through                                                   | 10 passed (10) |
| confirm path not open while closed                        | 1 failed     | 17 passed (18)                                                                                               | proxy > lets /play/auth/confirm through while the game is closed                                                              | 18 passed (18) |
| on.has(flag) removed in readOAuthProviders (login page)   | 3 failed (3) | the login page follows the provider flags > shows no provider button and no divider while every flag is off  | 3 passed (3)                                                                                                                  |
| on.has(flag) removed in readOAuthProviders (signup page)  | 3 failed (3) | the signup page follows the provider flags > shows no provider button and no divider while every flag is off | 3 passed (3)                                                                                                                  |
| GameButton back to tone outline                           | 1 failed     | 4 passed (5)                                                                                                 | GameButton > is the red primary button, taller and wider in the top section than in the header                                | 5 passed (5)   |
| GameButton sends no link_clicked                          | 1 failed     | 4 passed (5)                                                                                                 | GameButton > records the click with its place on the page                                                                     | 5 passed (5)   |
| GameButtonSlot ignores secondary                          | 1 failed     | 1 passed (2)                                                                                                 | GameButtonSlot > puts the game button first and the secondary action after it while the game is open                          | 2 passed (2)   |
| one English line back in authEmails.tsx                   | 2 failed     | 12 passed (14)                                                                                               | the account emails Supabase sends > keeps 'invite' in supabase/templates as its component renders it                          | 14 passed (14) |
| captchaToken always sent on sign-up                       | 1 failed     | 2 passed (3)                                                                                                 | AuthProvider sign-up > sends no captchaToken key at all without a token                                                       | 3 passed (3)   |
| captchaToken always sent on reset                         | 1 failed     | 4 passed (5)                                                                                                 | the password reset > sends no captchaToken key without a token                                                                | 5 passed (5)   |
| sign-in sends options without a token                     | 1 failed     | 1 passed (2)                                                                                                 | AuthProvider sign-in > sends the email and the password as before when there is no CAPTCHA token                              | 2 passed (2)   |
| sign-up form ignores a missing token                      | 1 failed     | 8 passed (9)                                                                                                 | with CAPTCHA switched on > sends nothing until the check is done                                                              | 9 passed (9)   |
| CaptchaCheck shows without a key                          | 1 failed     | 2 passed (3)                                                                                                 | CaptchaCheck > shows Cloudflare's widget in Portuguese with the site key                                                      | 3 passed (3)   |
| flag description back to Continue with                    | 1 failed     | 5 passed (6)                                                                                                 | the feature flags screen > names each sign-in provider flag, and turns one off without asking                                 | 6 passed (6)   |
| CaptchaCheck widget not remounted on reset                | 1 failed     | 2 passed (3)                                                                                                 | CaptchaCheck > keeps the token once solved, drops it on expiry and on error, and mounts a fresh check on reset                | 3 passed (3)   |
| sign-in form never resets the check                       | 1 failed     | 20 passed (21)                                                                                               | with CAPTCHA switched on > sends the check's token and starts a fresh check after the answer                                  | 21 passed (21) |
| sign-in form ignores a missing token                      | 1 failed     | 20 passed (21)                                                                                               | with CAPTCHA switched on > sends nothing until the check is done                                                              | 21 passed (21) |
| forgot form ignores a missing token                       | 1 failed     | 4 passed (5)                                                                                                 | with CAPTCHA switched on > sends nothing until the check is done                                                              | 5 passed (5)   |
| login ignores the fragment's error_code                   | 1 failed     | 20 passed (21)                                                                                               | a player back from a link in an email > reads Supabase's error from the address's fragment                                    | 21 passed (21) |

### Review fixes (after commit 88f09a5b)

Same method. The lock test reads the statement order through the test database's `QueryCounter`:
PGlite holds one connection, so two picks cannot race there. The limit message's count comes from
`CAREER_START_LIMITS`; a hard-coded 5 equals the constant today, so only the plural has a revert row.

| Change reverted                        | Reverted     | First failing test                                                                                  | Restored                                                                                                  |
| -------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | -------------- |
| refusal keeps the team details open    | 2 failed (2) | a team pick refused by a career limit > closes the team details and shows the refusal on the screen | 2 passed (2)                                                                                              |
| no advisory lock before the counts     | 1 failed     | 6 passed (7)                                                                                        | findCareerStartLimit > takes the game-wide lock before it counts any career                               | 7 passed (7)   |
| header newsletter red while open       | 1 failed     | 1 passed (2)                                                                                        | SiteHeader > makes the game button the red one and the newsletter the outline one while the game is open  | 2 passed (2)   |
| header newsletter outline while closed | 1 failed     | 1 passed (2)                                                                                        | SiteHeader > keeps the newsletter button red and alone while the game is closed                           | 2 passed (2)   |
| top list button red while open         | 1 failed     | 1 passed (2)                                                                                        | TopSection > puts the red game button first and the list as the outline one while the game is open        | 2 passed (2)   |
| top list button outline while closed   | 1 failed     | 1 passed (2)                                                                                        | TopSection > keeps the red list button and the outline preview button while the game is closed            | 2 passed (2)   |
| burst guard trusts NODE_ENV            | 3 failed     | 2 passed (5)                                                                                        | assertBurstIsLocal > refuses the real project whatever NODE_ENV says (production)                         | 5 passed (5)   |
| limit message always plural            | 2 failed     | 2 passed (4)                                                                                        | careerLimitMessage > says one hour, not one hours                                                         | 4 passed (4)   |
| user_already_exists not mapped         | 1 failed     | 27 passed (28)                                                                                      | authErrorText > says the same for user_already_exists as for email_exists                                 | 29 passed (29) |
| forgot submit does not catch a throw   | 1 failed     | 5 passed (6)                                                                                        | the forgot password screen > shows the general text and lets the player try again when the request throws | 6 passed (6)   |
| reset submit does not catch a throw    | 1 failed     | 4 passed (5)                                                                                        | the reset password screen > shows the general text and lets the player try again when saving throws       | 5 passed (5)   |
| confirm route sends no game_login      | 1 failed     | 9 passed (10)                                                                                       | completeEmailConfirmation > enters the game once the code became the session, and records the sign-in     | 10 passed (10) |
| stale refusal not cleared on mount     | 1 failed     | 1 passed (2)                                                                                        | a team pick refused by a career limit > is gone when the player comes back to the screen later            | 2 passed (2)   |
