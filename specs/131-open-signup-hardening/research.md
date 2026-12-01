# Research: Open Sign-up in Portuguese, Protected Against Abuse

Read and measured on 2026-11-28 in the worktree, against the local stack the main checkout runs
(Supabase CLI 2.117.0, auth `gotrue v2.196.0`, `@supabase/auth-js` 2.90.1).

## R1. The abuse layers (FR-001)

**Decision**: three layers, as the Clarifications decided. (1) Supabase Auth's per-IP limit on sign-up
and sign-in, configured in the production panel (founder check) and mirrored in the local
`config.toml`. (2) Two career limits in the game's server, counted in the database. (3) Turnstile wired
in the three forms and off until the founder sets the keys. No per-IP limit in the site's code.

**Rationale**: the sign-up goes from the browser to Supabase with the public key
(`AuthProvider.signUp`, `game/lib/auth.tsx`); no server of the site sees it, so only Supabase sees the
visitor's address. What costs the database is the career, not the account: an unconfirmed account
cannot sign in, so it cannot create a career (spec Findings). The career limits guard the expensive
part whatever the sign-up path.

**Alternatives considered**: a per-IP limit in a Next route (bypassed by calling Supabase directly; the
in-memory `lib/rateLimit.ts` resets per serverless instance); a database trigger on `auth.users` (does
not see the address); CAPTCHA on at once (needs the founder's keys and a privacy-policy line).

## R2. Does the local Supabase enforce the per-IP sign-up limit? (FR-007)

**Decision**: no. The plan records it and meets the criterion another way: the burst script runs
against the local stack twice, once as is (it reports that every sign-up is accepted and why) and once
with CAPTCHA switched on locally with Cloudflare's test secret, where every scripted sign-up is refused
with `captcha_failed` and 0 accounts are created. The career limits (R3) are shown on PGlite: the 6th
career of an account and the 201st of the hour are refused with 0 rows written.

**Evidence**:

- The local auth container's environment has `GOTRUE_RATE_LIMIT_OTP=30` (the CLI's mapping of
  `sign_in_sign_ups = 30`) and no `GOTRUE_RATE_LIMIT_HEADER`.
- The auth binary carries the log line "request does not have a value for the rate limiting header,
  rate limiting is not applied": GoTrue keys its per-IP limiters on that header, which the hosted
  platform sets and the CLI does not.
- Probe, no row created: 40 `POST /auth/v1/signup` with an invalid email in a row from this machine
  all answered `422` (the handler's validation), none `429`. With the limiter active, the requests past
  the burst of 30 would have been refused before the handler.
- `GOTRUE_RATE_LIMIT_EMAIL_SENT=360000` locally: the CLI ignores `email_sent` without its own SMTP, so
  the email cap cannot be tested locally either.

**Rationale**: the criterion asks that a script be refused "with CAPTCHA or the per-IP limit active".
CAPTCHA can be made active locally with the public test keys (site key `1x00000000000000000000AA`,
secret `1x0000000000000000000000000000000AA`, both always pass for a real widget; a script without a
token always fails). That exercises the same Supabase check production will run once the founder
turns it on.

**Alternatives considered**: a local proxy that adds the header (Supabase's CLI has no setting for the
auth container's environment; a hand-run container is a test of our setup, not of Supabase); running
the script against the production project (forbidden, constitution V).

## R3. Where the career limits live and how they are tested (FR-002 to FR-005)

**Decision**: `packages/league/src/services/career/careerStartLimits.ts` holds the four numbers
(5 per account, 24 h; 200 per game, 1 h) and `findCareerStartLimit(tx, userId, now)`, which counts
`careers` rows by `started_at`:

- per account: `user_id = $user and started_at > now - 24h` (ended careers included: every creation
  counts);
- game-wide: `started_at > now - 1h and user_id not in (select user_id from admins)`.

It returns `null` or `{ scope: 'account' | 'game', retryAt }`, where `retryAt` is the oldest counted
`started_at` plus the window. `chooseCareerTeam(db, userId, teamId, { limited })` calls it inside its
transaction, after the "same team again" early return and before `endCareer`, and throws
`CareerLimitReachedError`; the transaction rolls back, so nothing is written and the active career is
not ended. `chooseTeam` passes `limited: !player.admin`, catches the error, sends
`career_limit_reached` and refuses with `not_allowed` and an English message with the hours or
minutes left.

**Tests on PGlite**: the limit test seeds `careers` rows directly with `started_at` in the past
(ended rows need no copy of the rosters), so 200 careers cost 200 small inserts, not 560,000 rows.
`chooseTeam.test.ts` covers the action end to end with the existing `twoPlayersForTest` and
`makeAdminForTest`, asserting the counts of `careers` and `career_players` before and after, the
refusal and the event.

**Rationale**: the count must share the pick's transaction and come from the database to hold across
server instances (FR-005). Only `chooseTeam` creates careers for a non-admin: `acceptJobOffer` moves
the existing career to a new team (no new career), and every path that deletes careers is admin-only
(`requireAdminWithCareer`), so the count cannot be reset by a player. The race between two picks of
different accounts at the 200th career may let one extra through; that is acceptable for a guard of
this size.

**Alternatives considered**: a counter table (a migration and a second source of truth); the check in
the action outside the transaction (a refused pick could still race the write); limits in the website
(the numbers would live far from the rows they guard).

## R4. The confirmation link (FR-018)

**Decision**: the sign-up's `emailRedirectTo` becomes `<origin>/play/auth/confirm`, a new Route Handler.
`completeEmailConfirmation(params, exchangeCode)` decides where to go:

| Address the link lands on                                       | Outcome                                                    |
| --------------------------------------------------------------- | ---------------------------------------------------------- |
| `?code=…`, the exchange succeeds (same browser)                 | the cookie session is set; redirect to `/play` (the entry) |
| `?code=…`, the exchange fails (other browser, no PKCE verifier) | redirect to `/play/login?emailConfirmed=1`                 |
| `?error_code=…` (expired or used link)                          | redirect to `/play/login?linkError=<code>`                 |
| neither                                                         | redirect to `/play/login`                                  |

The login screen shows a success alert for `emailConfirmed=1` and the mapped text for `linkError`; it
also reads `error_code` from the address's fragment, since a redirect keeps the fragment and GoTrue may
put the error there.

**Rationale**: the browser client is `createBrowserClient` from `@supabase/ssr`, which uses the PKCE
flow and keeps the code verifier in a cookie. Supabase confirms the email in its own `/verify` step and
only then sends the code, so a code proves the email is confirmed even when the exchange fails. The
exchange works in a server route because the verifier cookie travels with the request (the OAuth
callback does the same). `/play` is a server page that never exchanges the code, which is why today's
player lands signed out. The path is added to `opensWhileClosed` so the link works with the game closed
(plan B), and the allow list `/play/**` already covers it locally and in the hand-off.

**Alternatives considered**: reusing `/play/auth/callback` (needs a `provider` and sends `game_login`
with it); a browser page that exchanges the code (works only where the verifier is, and needs a page
for a pure redirect); a `token_hash` link in the template with `verifyOtp` (changes what the founder
pastes and the template's single `{{ .ConfirmationURL }}` checked by `authEmails.test.ts`).

## R5. Supabase errors by code (FR-013, FR-014)

**Decision**: `game/lib/authErrors/authErrorText.ts` turns any error into `{ code, text }`:

- an object with a string `code` known to the dictionary → that text;
- `code === 'unexpected_failure'` with the message "Database error saving new user" → the invite
  refusal (the message is read to recognise the trigger's refusal, never shown);
- an `AuthRetryableFetchError` or anything else (no code, unknown code, a thrown `Error`) →
  `{ code: 'unknown', text: general }`.

The four call sites change to hand it the error object: `useAuth().error` on sign-in and sign-up,
`requestPasswordReset` and `setNewPassword` (now return `{ error: AuthError | null }`), and
`signInWithProvider`. The codes of FR-013 plus `otp_expired`, `flow_state_expired`, `bad_code_verifier`
and `email_exists` have their own texts; the codes exist in auth-js 2.90.1's `ErrorCode`.

**Rationale**: auth-js exposes `error.code`; Supabase's messages are English and change between
releases. One function makes the screen language test independent of what Supabase answers.

**Alternatives considered**: mapping by message (brittle, and what today's `signUpErrorText` does);
`isAuthApiError` checks at each site (duplicated).

## R6. The account dictionary (FR-010, FR-011)

**Decision**: `game/lib/accountCopy/` in the manner of `lib/siteCopy`: `types.ts` (`AccountCopy`),
`accountCopyPtBr.ts` (screens, provider buttons, CAPTCHA, link notes) importing
`authErrorCopyPtBr.ts` (local checks, Supabase codes, provider returns, general), and
`getAccountCopy()` returning the Portuguese object. Every text is a static string, no interpolation,
so the language test can compare whole strings. The provider buttons hold one full string per
provider ("Continuar com Google"). The words are in `contracts/accountCopy.md`.

**Rationale**: the spec asks for one typed dictionary and no selector; a future English dictionary is
a second object of the same type.

**Alternatives considered**: extending `siteCopy` (the site's words and the game's account words have
different owners and tests); an i18n library (no second language yet).

## R7. The language walk test (FR-015)

**Decision**: a helper `textsOutsideCopy(container, copy, allowed)` in `game/__tests__/utils/` collects
every non-empty trimmed text node and the `placeholder`, `aria-label`, `alt` and `title` attributes
under the container and returns those that are not a value of the dictionary (flattened) nor of the
allow list (`Redzone Boss`, `Google`, `Apple`, `Discord`). Four test files, one per screen, render each
state with `useAuth` and the network helpers mocked, the Turnstile component mocked to an empty
element, and expect `[]`. The revert check puts "Sign In" back in the dictionary's place on the
screen and sees the test name it.

**Rationale**: comparing against the dictionary's values instead of a list of English words catches
any word that bypasses the dictionary, including Portuguese typed inline.

**Alternatives considered**: a Playwright walk (needs the dev server and Supabase states it cannot
produce, like each error code); an English word list (misses what it does not list).

## R8. Turnstile wiring (FR-025)

**Decision**: `@marsidev/react-turnstile` 1.6.3 (MIT; peer `react` and `react-dom`
`^17.0.2 || ^18.0.0 || ^19.0`, checked with `npm view` on 2026-11-28). `CaptchaCheck` renders `<Turnstile siteKey options={{
language: 'pt-br', size: 'normal', theme: 'auto' }} />` centred after the last field, only when
`env.turnstileSiteKey` is set (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, inlined at build). `useCaptchaToken`
keeps the token, clears it on expiry or error, and exposes `reset()` the form calls after every
Supabase answer (a token works once). Without a key the hook reports "not required" and the forms send
exactly what they send today: the `captchaToken` option is spread only when a token exists. With a key
and no token, the submit stops with "Confirme que você não é um robô." (local check).

**Rationale**: Supabase's documented wiring; the token goes in `options.captchaToken` of `signUp`,
`signInWithPassword` and `resetPasswordForEmail`, the three requests Supabase protects. OAuth and
`updateUser` are not protected and need none.

**Alternatives considered**: a hand-written loader for `challenges.cloudflare.com/turnstile/v0/api.js`
(more timing code to own and test); hCaptcha (paid
for the invisible mode, a puzzle more often; Clarifications chose Turnstile); invisible mode (the
artboard draws the visible widget).

## R9. "Jogar" as the primary button (FR-022)

**Decision**: `GameButtonSlot` gains a `secondary` node rendered after the game button when the game is
open; `closed` keeps today's role. `GameButton` turns red (`tone: 'red'`), becomes a client component to
send its click, and in the header shows at every width (the phone board draws it alone in the header);
the newsletter link becomes the outline secondary, still hidden below 760 px.

| Place  | Game open                                                                | Game closed (as today)                      |
| ------ | ------------------------------------------------------------------------ | ------------------------------------------- |
| Header | red "JOGAR"/"CONTINUAR" (all widths), outline "RECEBER NOVIDADES" (≥760) | red "RECEBER NOVIDADES" (≥760)              |
| Top    | red "JOGAR"/"CONTINUAR", outline "ENTRAR NA LISTA"                       | red "ENTRAR NA LISTA", outline "VER O JOGO" |

The Suspense fallback of both places is the closed layout, as the top section's is today.

**Rationale**: the order and tones are the artboards'; the labels stay those of `siteCopyPtBr`
(FR-023).

**Alternatives considered**: a new async component per place (duplicates the slot); reading the flag in
the header itself (the slot already caches it per request).

## R10. The game button's click (Measurement)

**Decision**: `link_clicked` with `link_text` "Jogar"/"Continuar", `link_url` and `to_page` `/play`,
`from_page` the pathname, and `link_target` `header` or `top`. `link_target` is free text on the event
(today the anchor's target, which carries nothing for a same-tab link).

**Rationale**: the existing chart breaks down by `link_url`, so the game button's clicks show as one
bar; the place is one filter away.

**Alternatives considered**: a new event (the spec reuses `link_clicked`); `WrapperLink` (opens a new tab
by default and pushes the router itself).

## R11. Rows and space per career, cost per 1,000 (FR-008)

**Decision**: `yarn db:career-footprint` (tools) builds the PGlite database from the migrations, creates
one account, records per public table the row count and `pg_total_relation_size`, starts 20 careers
for 20 accounts, and prints per table the rows and bytes per career (the deltas divided by 20), with
the totals per 1,000 careers and per 1,000 accounts. The account part counts `public.users` on PGlite
and, read-only on the local stack, the size of one `auth.users` and `auth.identities` row
(`pg_column_size`). The output is pasted into `abuseCost.md` with the price used.

**First estimate** (to be replaced by the measurement): 2,536 `career_players` + 256 `games` + 32
`team_stats` + 3 other rows ≈ 2,827 rows; the local database shows ~600 bytes per `games` row with its
indexes; at ~250 bytes per `career_players` row, a career is ≈ 0.8 MB, so 1,000 careers ≈ 0.8 GB.
That fills the Free plan's 500 MB database at ~600 careers and fits ~10,000 careers in the Pro plan's
8 GB of included disk, beyond which disk is billed per GB-month (prices to be checked on
supabase.com/pricing when written).

**Rationale**: PGlite is Postgres with the same on-disk format and the same migrations, so sizes match
production's within index bloat, and the script leaves the shared local database untouched.

**Alternatives considered**: measuring on the local stack (writes 20 careers into the database the
main checkout shares); a hand count (the spec asks for a repeatable step).

## R12. The cleanup plan (FR-009)

**Decision**: `abuseCost.md` writes the rule (accounts never confirmed after 30 days; careers with no
finished game whose owner has not signed in for 60 days; ended careers left by team switches), one
read-only `select count(*)` query per group over `auth.users.email_confirmed_at`,
`auth.users.last_sign_in_at`, `careers.status` and `games.status`, and the steps a later issue would
take after the founder's approval (export, delete child-first with `deleteCareers`, never the
account's row without its own decision). Nothing is deleted, scheduled or migrated.

**Rationale**: the spec forbids deletion here; a counted rule lets the founder decide on numbers.

**Alternatives considered**: a scheduled job behind a flag (out of scope by the Clarifications).

## R13. The account emails (FR-016, FR-017)

**Decision**: `authEmails.tsx` in Portuguese with the subjects of FR-016; `AuthEmail`'s defaults become
`lang="pt-BR"`, the fallback line "O botão não funcionou? Copie este link no navegador:" and the footer
"Você recebeu este e-mail por causa de uma conta no Redzone Boss." (the welcome email passes its own
values and does not change). `yarn workspace @endzone/website emails:auth` rewrites the four files;
`config.toml`'s subjects change by hand; `authEmails.test.ts` keeps both in step and gains a check that
the rendered text has `lang="pt-BR"` and none of a short list of English words. `founderHandoff.md`
lists, per email, the subject to type, the file to paste and the panel path.

**Rationale**: the existing generator and test already guarantee the repository and the files match;
only the words and the language checks are new.

**Alternatives considered**: separate Portuguese files beside the English ones (two sets to keep in
step, and no English is wanted).

## R14. No migration

**Decision**: no schema change. The limits read `careers.started_at` (exists, `defaultNow()`), `user_id`
and `admins.user_id`.

**Rationale**: `careers` has one row per career (dozens today, thousands at most soon); both counts scan
it in well under a millisecond. An index on `started_at` can come with a later migration if the table
grows, and would not change the code.

**Alternatives considered**: an index migration now (a migration to ship and apply through Supabase's
integration for no measurable gain).

## R15. Local `config.toml` values (FR-006)

**Decision**: `[auth.rate_limit]` keeps `sign_in_sign_ups = 30` and `token_verifications = 30` (Supabase's
defaults, chosen over lower ones for shared addresses, spec Edge Cases) and sets `email_sent = 30`
(hosted default with custom SMTP; ignored locally, R2). A commented `[auth.captcha]` block names
`provider = "turnstile"` and the test secret, for the quickstart. `enable_confirmations` stays `false`
(open question 1 in the plan). The hand-off lists the same values for the panel plus confirmation on,
the Site URL `https://redzoneboss.com/play` and the allow list `https://redzoneboss.com/play/**`.

**Rationale**: the file is the record of the intended values; the CLI applies what it supports.

**Alternatives considered**: `enabled = false` with `secret = "env(…)"` (the CLI may refuse to start
when the variable is missing on another machine).

## R16. The franchise screen's refusal (FR-004)

**Decision**: today a refused pick only logs: `FranchiseProvider.selectFranchise` sets
"Failed to save franchise selection" and nothing renders `error`. The provider keeps the action's
`message` when there is one, and the franchise screen renders it in a destructive alert
(`TeamPickRefusal`) above the teams. Copy in English: "You started 5 franchises in the last 24 hours.
Try again in about 7 hours." and "Too many new franchises are starting right now. Try again in about
40 minutes."

**Rationale**: the acceptance scenario asks that the screen say the limit was reached and when to try
again; the "existing refusal" the spec names reaches the provider but not the screen.

**Alternatives considered**: a toast (the game uses alerts on the account and franchise flow).

## R17. The boards against the contracts (T002)

**Decision**: no difference found. Read on 2026-11-28 from the local copies of the five boards.

- "Home · Jogar em destaque" (1440 px): header red "JOGAR"/"CONTINUAR" then outline "RECEBER
  NOVIDADES"; top section red game button then outline "ENTRAR NA LISTA", as `siteGameButton.md`.
- "Home · Jogar em destaque, celular" (390 px): header only the red game button; top section the red
  game button then "ENTRAR NA LISTA", as `siteGameButton.md`.
- "Entrar · português": every word equals `accountCopy.md`'s sign-in rows and
  `invalid_credentials`.
- "Cadastro · CAPTCHA" and its phone board: sign-up, sign-in and forgot-password words equal
  `accountCopy.md`; the widget sits after the last field and above the button, 300 × 65 px, centred;
  the "Confirme que você não é um robô." alert sits at the top of the form, as `captcha.md`. The
  widget's own words ("Confirme que você é humano", "CLOUDFLARE", "Privacidade · Termos") are
  Cloudflare's iframe (plan, Design source).
