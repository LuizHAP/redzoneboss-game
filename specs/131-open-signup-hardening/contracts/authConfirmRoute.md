# Contract: the confirmation link's landing

## Sign-up request

`AuthProvider.signUp` sends `options.emailRedirectTo = <window.location.origin>/play/auth/confirm`
(was `/play`). Supabase appends `?code=<auth code>` after its own `/verify` step confirmed the email,
or an error (`error`, `error_code`, `error_description`) in the query or the fragment.

## `GET /play/auth/confirm` (`packages/website/app/play/auth/confirm/route.ts`)

Opens while the game is closed (`opensWhileClosed`, as the other account paths). Calls
`completeEmailConfirmation(request.nextUrl.searchParams, code => supabase.auth.exchangeCodeForSession(code))`
with the server client (cookies), then `307` to the returned path.

| Query                        | Exchange                                                 | Redirect                                            |
| ---------------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `code`                       | succeeds                                                 | `/play` (the entry: username, franchise or Central) |
| `code`                       | fails (any error, e.g. no PKCE verifier in this browser) | `/play/login?emailConfirmed=1`                      |
| `error_code` (no `code`)     | not attempted                                            | `/play/login?linkError=<error_code>`                |
| `error` without `error_code` | not attempted                                            | `/play/login?linkError=unknown`                     |
| none                         | not attempted                                            | `/play/login`                                       |

`linkError` is passed through only when it matches `^[a-z_]{1,64}$`; otherwise `unknown`.

## Sign-in screen notes

- `?emailConfirmed=1` → success alert `login.emailConfirmed`.
- `?linkError=<code>` or `#…error_code=<code>…` in the fragment → destructive alert with
  `authErrorText({ code })` (`otp_expired` → its text; unknown → general), sent as
  `auth_error_shown { screen: 'login', code }`.
- `?oauthError=` keeps today's meaning, now in Portuguese.

## Unchanged

- `/play/auth/callback` (providers).
- The reset link: `resetPasswordForEmail(email, { redirectTo: <origin>/play/reset-password })`; the
  browser client exchanges the code on that page ("Abra o link neste navegador").
