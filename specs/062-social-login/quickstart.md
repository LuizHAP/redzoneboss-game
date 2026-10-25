# Quickstart: Sign In With Google, Apple or Discord

## Production, on the owner's side (after the merge and the deploy)

Each provider goes live on its own: set it up in Supabase, then switch on its flag in `/admin/flags`
("Entrar com Google", "Entrar com Apple", "Entrar com Discord"; all start off). The
callback every provider needs is `https://<project-ref>.supabase.co/auth/v1/callback` (Supabase →
Authentication → Providers shows it under each provider).

1. **Google** (free)
   - Google Cloud Console → a project → Google Auth Platform → Branding: app name "Redzone Boss",
     support email, logo, authorized domain `redzoneboss.com`, privacy policy
     `https://redzoneboss.com/privacy`. Audience: External, then **Publish app** (in Testing only
     the listed test users can sign in). Data access: `openid`, `email`, `profile`.
   - Clients → Create client → Web application → Authorized redirect URIs: the Supabase callback.
   - Supabase → Authentication → Providers → Google: enable, paste the Client ID and Client Secret.
2. **Discord** (free)
   - discord.com/developers/applications → New Application "Redzone Boss" → OAuth2 → Redirects: the
     Supabase callback. Copy the Client ID and reset/copy the Client Secret.
   - Supabase → Providers → Discord: enable, paste both.
3. **Apple** (needs the paid Apple Developer Program, US$ 99/year)
   - Certificates, Identifiers & Profiles → Identifiers: an App ID with "Sign in with Apple", then a
     Services ID (its identifier is the client id, e.g. `com.redzoneboss.signin`) with Sign in with
     Apple configured: domain `<project-ref>.supabase.co`, return URL the Supabase callback.
   - Keys → a key with Sign in with Apple; download the `.p8` once.
   - Supabase → Providers → Apple: enable, the Services ID as client id, and the secret generated from
     the `.p8`, Team ID and Key ID (Supabase's docs link a generator). **The secret expires within six
     months**: put a reminder to generate a new one.
   - Apple does not accept `localhost` return URLs, so Apple is checked in production.
4. **Supabase → Authentication → URL Configuration**: the redirect list keeps
   `https://redzoneboss.com/play/**` (set in RED-56; the callback is `/play/auth/callback`).
5. **`/admin/flags`**: the provider's flag now reads "Conectado na Supabase". Switch it on: the button
   shows on the next load of the login and sign-up screens, no deploy needed (within a minute, the
   time the game keeps Supabase's answer). A flag switched on while its provider is not connected
   shows no button and says so. Switching it off only hides the button.
6. Check: with an invited email, "Continue with Google" lands in "Choose your username", then the
   franchise choice. With an email that has no invite, the login screen says so and Supabase →
   Authentication → Users shows no new account.

## Local

1. A Google or Discord client with the redirect URI `http://127.0.0.1:54421/auth/v1/callback`.
2. In the shell (or `supabase/.env`, git-ignored): `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` (or the `DISCORD` pair). Set `enabled = true` under that
   provider in `supabase/config.toml` without committing it, then `yarn db:stop && yarn db:start`.
3. Switch on `auth_google` (or `auth_discord`) in `/admin/flags`, or with
   `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'auth_google'"`.
4. `supabase migration up --local` brings `users.username_chosen` and the new `handle_new_user`.
5. With the game flag off, invite the provider's email (`/admin`), sign in, choose a username, pick
   a franchise. Then sign in with an email that has no invite and read the refusal on the login
   screen.

## Scenarios (spec)

| Scenario                                 | How                                                                                                                    |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| US1-1 invited provider sign-up           | step 5 above                                                                                                           |
| US1-2 same email, password then provider | sign up with email and password, sign out, continue with the provider using that email: same account, no username step |
| US1-3 back to the game page              | open `/play/roster` signed out, continue with the provider                                                             |
| US2-1 no invite                          | provider email not invited, game closed                                                                                |
| US2-2 Apple Hide My Email                | production, Apple, choose Hide My Email                                                                                |
| US2-3 cancelled                          | cancel on the provider's page                                                                                          |
| US3 username step                        | first provider sign-in; taken name; leave and reopen `/play`                                                           |
