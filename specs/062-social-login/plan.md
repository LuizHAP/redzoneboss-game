# Implementation Plan: Sign In With Google, Apple or Discord, Invites Still Required

**Branch**: `lpansarini/red-62-login-com-google-no-jogo-supabase-auth` | **Date**: 2026-10-24 |
**Spec**: [spec.md](spec.md)

## Summary

Supabase's OAuth with PKCE from the browser, a game route that turns the code into the cookie
session, the invite check already on `auth.users` for refusals, and a one-time username step for
accounts a provider created.

## Design

- **Which buttons show**: one feature flag per provider (`auth_google`, `auth_apple`,
  `auth_discord`), added off by a data migration and named in `/admin/flags` ("Entrar com …").
  The login and sign-up pages read them on every request (`readOAuthProviders`, after
  `connection()` so the build never freezes them) and pass the list to the screens. The owner
  switches a provider on once it is set up in Supabase, with no deploy; Apple can come last.
  A button also needs its provider connected: `readConnectedProviders` reads Supabase Auth's public
  `/auth/v1/settings` (`external.google`, …), which reflects the dashboard's Providers page in the
  real project and `config.toml` plus its env locally; kept 60 s, the last answer kept on a failed
  read, none before any answer. `/admin/flags` reads it fresh and shows "Conectado na Supabase" or
  "Sem conexão na Supabase" on each provider flag.
  (First built on a `NEXT_PUBLIC_AUTH_PROVIDERS` variable; the owner asked for flags, then for the
  connection check, on 2026-10-25.)
- **Start**: `signInWithProvider(provider, returnUrl)` calls `signInWithOAuth` with
  `redirectTo = <origin>/play/auth/callback?provider=<p>&returnUrl=<game path>`.
  `OAuthButtons` (with the providers' own marks, drawn inline) sits above the email form on login
  and sign-up, under an "or" divider.
- **Return**: `app/play/auth/callback/route.ts` hands the URL to `completeOAuthSignIn`, which
  answers where to go:
  - `error=access_denied` → `/play/login?oauthError=cancelled`;
  - an `error_description` of "Database error saving new user" (the invite check) →
    `oauthError=no_invite`, or `no_invite_apple` for Apple, whose Hide My Email gives a relay
    address no invite matches;
  - any other error, a missing code or a failed exchange → `oauthError=failed`;
  - success → `/play?returnUrl=<game path>` (the entry's rules decide the rest).
    The route is added to the paths the proxy lets through while the game is closed (no session yet).
- **Messages**: `oauthErrorText(code)` for the login screen; `no_invite` reuses the sign-up's
  `NO_INVITE_TEXT`.
- **Username step**:
  - `users.username_chosen boolean not null default true` (schema + generated migration); a custom
    migration makes `handle_new_user` write `false` when `raw_app_meta_data->>'provider'` is not
    `email`. Existing accounts stay `true`.
  - `verifyPlayer` reads it; the `/play` entry sends `usernameChosen === false` to
    `/play/username?returnUrl=…` before the franchise choice, and otherwise honours a game
    `returnUrl`.
  - `/play/username` (`UsernameScreen`): the generated name prefilled; `chooseUsername` checks it
    with the profile's rules (extracted from `updateProfile` into `usernameRules.ts`, which both
    use), saves it and sets `username_chosen`.
- **Local**: `[auth.external.google|apple|discord]` in `supabase/config.toml`, off, with client ids
  and secrets from `env(...)`; `.env.example` names them. `quickstart.md` has the local and the
  owner's production steps.
- **Privacy**: a section on what Google, Apple and Discord share.

## Constitution Check

- **I/II**: spec from Linear with the owner's answers; every behaviour above has a test.
- **III**: new units in their own folders (`oauthButtons/`, `usernameScreen/`, `lib/oauth/`); the
  login and sign-up screens stay under 200 lines by taking the buttons as a component.
- **V**: provider secrets only in environment variables; the migration is new, none edited.

## Out of scope

PostHog events for provider sign-ins; Supabase's manual identity linking screen.
