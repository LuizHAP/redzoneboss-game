# Contract: CAPTCHA (Turnstile), wired and off

Boards: "Cadastro · CAPTCHA" (dark; sign-up, sign-in, forgot-password, error) and "Cadastro · CAPTCHA,
celular, tema claro".

## Switch

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` (site build environment; empty in `.env.example`). Read once in
`game/lib/env.ts` as `env.turnstileSiteKey`. No key in any committed file.

## `CaptchaCheck` and `useCaptchaToken`

- No site key: `CaptchaCheck` renders nothing; `required = false`; the forms behave exactly as before
  (SC-010): same fields, same requests, no `captchaToken` option.
- Site key: `<Turnstile siteKey options={{ language: 'pt-br', size: 'normal', theme: 'auto' }}
onSuccess onExpire onError />` from `@marsidev/react-turnstile`, in a centred block after the last
  field and before the submit button, in the sign-up, sign-in and forgot-password forms.
- Submit with `required && token === null` → no request, destructive alert
  `errors.local.captchaIncomplete` ("Confirme que você não é um robô."), event code `local_validation`.
- After every answer from Supabase (success or error) the form calls `reset()`: tokens work once.

## Requests

| Form            | Call                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| sign-up         | `supabase.auth.signUp({ email, password, options: { emailRedirectTo, captchaToken } })` |
| sign-in         | `supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })`      |
| forgot password | `supabase.auth.resetPasswordForEmail(email, { redirectTo, captchaToken })`              |

`captchaToken` is present only when a token exists. Supabase refuses a missing or bad token with
`captcha_failed` when CAPTCHA is on in its settings, and ignores it when off.

## Founder order (in `founderHandoff.md`, in bold)

1. Create the Turnstile widget in Cloudflare for `redzoneboss.com`.
2. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in the site's Vercel project and publish.
3. Only then, in Supabase: Authentication → Attack Protection → CAPTCHA, provider Turnstile, the secret.
4. Approve and publish the privacy-policy line (draft in the spec's Assumptions).

Reversed, step 3 before step 2 makes every sign-up, sign-in and reset fail.

## Local test keys (quickstart only, never committed as active)

Site key `1x00000000000000000000AA` (always passes), secret `1x0000000000000000000000000000000AA`
(always passes). With the secret on locally, a request without a token fails with `captcha_failed`.
