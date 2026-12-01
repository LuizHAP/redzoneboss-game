# Quickstart: Open Sign-up in Portuguese, Protected Against Abuse

Everything here runs on this machine against the local stack or PGlite. Nothing touches the production
project. The site's dev server is already running; never start it. Find its port with
`lsof -iTCP -sTCP:LISTEN` if 3000 is taken (the steps below say 3000).

## 0. Prepare (worktree `.worktrees/red-131`)

```bash
cd /Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-131
yarn install
cp ../../.env ../../.env.development.local .
yarn build:shared
```

The local stack is shared with the main checkout (one stack at a time). Open the game for the session:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"
```

## 1. Automated checks (targeted; the full suites run in Polish)

```bash
yarn workspace @endzone/league run test src/services/career/careerStartLimits.test.ts src/services/career/chooseCareerTeam.test.ts
yarn workspace @endzone/website run test game/server/actions/me/chooseTeam.test.ts
yarn workspace @endzone/website run test game/lib/authErrors game/lib/accountCopy game/lib/authSignUp.test.tsx game/lib/authSignIn.test.tsx game/lib/passwordReset game/lib/oauth game/components/auth
yarn workspace @endzone/website run test game/screens/loginScreen game/screens/signupScreen game/screens/forgotPasswordScreen game/screens/resetPasswordScreen
yarn workspace @endzone/website run test game/server/auth app/play/auth app/play/login app/play/signup proxy.test.ts
yarn workspace @endzone/website run test lib/emails
yarn workspace @endzone/website run test components/gameButton components/gameButtonSlot
yarn workspace @endzone/website run test lib/analytics game/screens/franchiseScreen admin/screens/flagsScreen
yarn workspace @endzone/tools run test src/auth/signupBurst src/db/careerFootprint
```

## 2. Measurements (FR-007, FR-008, FR-009)

2.1 Footprint on PGlite, pasted into `abuseCost.md`:

```bash
yarn db:career-footprint
```

2.2 Burst against the local stack as committed (expect 40 accepted, the R2 line, accounts removed):

```bash
yarn auth:signup-burst --count 40
```

2.3 Account rows on the local stack, read-only (sizes of one auth account):

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select pg_column_size(u.*) as auth_user_bytes from auth.users u limit 1" -c "select pg_column_size(i.*) as identity_bytes from auth.identities i limit 1" -c "select pg_column_size(p.*) as public_user_bytes from public.users p limit 1"
```

2.4 Cleanup candidate counts, read-only: run the three `select count(*)` queries written in
`abuseCost.md` with the same `psql` address. Record the numbers (all near 0 locally).

## 3. Revert checks (constitution II: each test fails without its change)

For each line, revert only the named change, run the named test, see it fail with the stated symptom,
restore, see it pass.

| Change reverted                                                        | Test                                           | Expected failure                                      |
| ---------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| `chooseCareerTeam` skips `findCareerStartLimit`                        | `chooseTeam.test.ts` limit cases               | the 6th pick creates a career; `career_players` grows |
| game-wide count without the `admins` exclusion                         | `careerStartLimits.test.ts` admin case         | admin careers count toward the 200                    |
| `chooseTeam` passes `limited: true` for admins                         | `chooseTeam.test.ts` admin case                | the admin is refused                                  |
| `authErrorText` returns `error.message`                                | `authErrorText.test.ts`                        | Supabase's English text expected to be absent         |
| "Sign In" typed back on the sign-in button                             | `loginScreenLanguage.test.tsx`                 | the walk lists "Sign In"                              |
| `emailRedirectTo` back to `/play`                                      | `game/lib/authSignUp.test.tsx`                 | the request's `emailRedirectTo` is `/play`            |
| `completeEmailConfirmation` returns `/play/login` on a failed exchange | `completeEmailConfirmation.test.ts`            | no `emailConfirmed=1`                                 |
| the `on.has(flag)` condition removed in `readOAuthProviders`           | `app/play/login/page.test.tsx`, signup twin    | a Google button with the flag off                     |
| `GameButton` back to `tone: 'outline'`                                 | `gameButton.test.tsx`                          | the class is not the red one                          |
| `GameButtonSlot` ignores `secondary`                                   | `gameButtonSlot.test.tsx`                      | no newsletter button after the game button            |
| one English line back in `authEmails.tsx`                              | `authEmails.test.ts`                           | the English-word check names it                       |
| `captchaToken` sent always (even `undefined`)                          | `authSignUp.test.tsx`, `passwordReset.test.ts` | the no-key request differs from today's               |
| `AuthErrorAlert` without `trackEvent`                                  | `authErrorAlert.test.tsx`                      | no `auth_error_shown`                                 |

## 4. In the Orca browser (local stack, 1440 px and 390 px, light and dark)

4.1 **Site, game open, no session** (`http://localhost:3000/`): header shows red "JOGAR" then outline
"RECEBER NOVIDADES"; top section red "JOGAR" then outline "ENTRAR NA LISTA". At 390 px the header shows
only red "JOGAR". Compare with "Home · Jogar em destaque (RED-131)" and its phone board. Click "JOGAR"
in the header: lands on `/play/login`. (PostHog is off locally; the event is covered by the test.)

4.2 **Site, game closed**: `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = false where key = 'game'"`,
wait 15 s, reload: header red "RECEBER NOVIDADES", top red "ENTRAR NA LISTA" then "VER O JOGO", no game
button. Switch the flag back on.

4.3 **Account screens in Portuguese** (`/play/login`, `/play/signup`, `/play/forgot-password`): compare
with "Entrar · português" and the CAPTCHA boards without the widget. Send empty forms, a short password,
two different passwords: Portuguese messages. Sign in with a wrong password: "E-mail ou senha
incorretos.".

4.4 **Confirmation link, same browser**. Temporarily set `enable_confirmations = true` under
`[auth.email]` in `supabase/config.toml`, then `yarn db:stop && yarn db:start` (keeps data). Sign up
with `quickstart-confirm@example.test` at `/play/signup`: the neutral Portuguese success alert. Open the
mail viewer `http://localhost:54424`: subject "Confirme sua conta no Redzone Boss", Portuguese body.
Click the button in the same browser: lands in the game signed in, on the username step.

4.5 **Confirmation link, another browser**. Sign up `quickstart-other@example.test`, copy the link from
the mail viewer, open it in a private window: lands on `/play/login` with "E-mail confirmado. Entre com
seu e-mail e senha para começar.". Sign in there: the game opens. Open the same link again: the
expired-link message in Portuguese.

4.6 **Forgot password end to end** (FR-019). At `/play/forgot-password` ask for
`quickstart-confirm@example.test`: the Portuguese "a caminho" alert. Mail viewer: subject "Redefina sua
senha do Redzone Boss". Open the link in the same browser, save a new password: lands in the game.
Sign out, sign in with the old password: "E-mail ou senha incorretos."; with the new one: in.

4.7 **Career limits**. With a non-admin account, pick a team, then switch team four more times from
the change screen (5 careers), then try a sixth: the franchise screen shows "You started 5 franchises
in the last 24 hours. Try again in about 24 hours." and stays. With the admin local account, switching
six times works.

4.8 **CAPTCHA on, locally** (US6, SC-001). Uncomment the `[auth.captcha]` block in
`supabase/config.toml` (Turnstile, test secret `1x0000000000000000000000000000000AA`),
`yarn db:stop && yarn db:start`; add `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` to this
worktree's `.env.development.local` and ask the owner to restart the dev server (never restart it
yourself). The widget shows after the last field and above the button on sign-up, sign-in and
forgot-password, as "Cadastro · CAPTCHA" draws, also at 390 px in light theme. Submitting before the
check finishes: "Confirme que você não é um robô.". After it finishes: the request passes. Then:

```bash
yarn auth:signup-burst --count 40 --expect-refusal
```

Expect 0 accepted, 40 `captcha_failed`, 0 accounts, exit 0.

4.9 **Provider buttons**. In `/admin/flags`, with every `auth_*` flag off: no provider button and no
"ou" on sign-in and sign-up. Switch `auth_google` on: still none unless Google is configured locally
(`readConnectedProviders`); if configured, "Continuar com Google" and "ou".

## 5. Restore the local stack

- `supabase/config.toml`: `enable_confirmations = false`, `[auth.captcha]` commented again;
  `yarn db:stop && yarn db:start`. Remove `NEXT_PUBLIC_TURNSTILE_SITE_KEY` from `.env.development.local`.
- `git diff supabase/config.toml` shows only the planned changes (subjects, `email_sent`, the commented
  CAPTCHA block).
- Leave the `game` flag as the owner had it.

Record pass or fail with a screenshot per step in `evidences/` (git-ignored).
