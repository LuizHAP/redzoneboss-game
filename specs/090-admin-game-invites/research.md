# Research: /admin Invites (RED-90)

## R1. Who is an admin, and where the check runs

- **Decision**: a new table `admins` (`user_id` → `users.id`), RLS on with no policy, like
  `game_invites`. `verifyAdmin()` (React `cache`) reads the session's subject the same way
  `verifyPlayer` does and returns the admin row joined with `users` (id, email, display name), or
  null. `requireAdmin()` calls `notFound()` on null. Every `/admin` page and route calls it, and every
  admin Server Action goes through an `adminAction` wrapper that answers `not_found` before parsing
  the input.
- **Rationale**: the owner asked for a table so more admins can come later. The session read and the
  test doubles (`signInForTest`, the e2e stand-in) already exist for `verifyPlayer`.
- **Alternatives**: an env var with admin emails (no table, rejected by the owner's decision); a
  Supabase custom claim (needs an Auth hook the owner would configure).

## R2. /admin and the game's flag

- **Decision**: `/admin` lives at `app/admin/**`, outside the proxy's `/play` matcher, so the flag
  never closes it. The proxy gains `/admin` in its matcher only to answer a request **without a
  session cookie** with the real 404 status (same rewrite as the closed game), before any rendering.
  A signed-in non-admin gets `notFound()` from the page.
- **Rationale**: with `cacheComponents`, a page's dynamic part streams inside Suspense, so a
  `notFound()` thrown there renders the not-found page after the 200 status has gone out. The proxy
  gives the anonymous case, the one anyone on the internet can try, a true 404. The game screens
  have the same split since RED-83.
- **Alternatives**: checking the admin table in the proxy (a database query before every admin
  request, and the proxy runs on the edge of every match; rejected for the same reason RED-83 read
  only the cookie).

## R3. Revoking

- **Decision**: `game_invites.revoked_at timestamptz`. An invite counts only when `revoked_at is
null`: in `verifyPlayer`'s join (no extra query, so a snap keeps its query count) and in the
  `require_game_invite` sign-up trigger, replaced by a new migration. Inviting a revoked email
  clears `revoked_at`.
- **Rationale**: keeps the email history and the inviter; "next request" holds because
  `verifyPlayer` runs per request (React `cache` is per request).
- **Alternatives**: deleting the row (loses the history the panel shows).

## R4. Sending the welcome email

- **Decision**: Resend's REST API with `fetch`, no SDK: `POST https://api.resend.com/emails/batch`
  with `x-batch-validation: permissive`, one call per confirmed batch (≤ 100, Resend's batch limit),
  and an `Idempotency-Key` built from the batch's welcome-email row ids. Each email: from
  `Redzone Boss <no-reply@redzoneboss.com>` (the address `RESEND_EMAIL_DOMAIN` verifies), no
  `reply_to`, subject "Seu acesso ao Redzone Boss está liberado", tag `kind=welcome`. Reenviar sends
  one email through `POST /emails` with the same shape.
- **Order of work**: in one transaction, store the invites (`insert … on conflict (email) do
nothing returning email`, then `update … set revoked_at = null … where revoked_at is not null
returning email`) and a `welcome_emails` row in `sending` for each email returned; commit; send;
  then write each row's provider id and `sent`, or `failed` with the error. Only the confirmation
  whose insert returned an email sends to it, so two racing confirmations send once.
- **Without `RESEND_API_KEY`** (local, tests, previews without the variable) the sender writes
  `failed` with "email not configured" and sends nothing: a developer machine never emails a real
  address by accident.
- **Rationale**: no new dependency; the batch keeps a 100-email paste within one request and one
  rate-limit slot (Resend's default is 2 requests per second).
- **Checked on 2026-10-24** with the project's key (read-only): `GET /emails/{id}` returns
  `last_event` (`delivered` for the first wave), `GET /emails` lists, and `GET /webhooks` answers an
  empty list, so the account has the webhooks API.

## R5. Delivery state

- **Decision**: a Resend webhook to `https://redzoneboss.com/api/webhooks/resend` for
  `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.complained` and
  `email.failed`. The route verifies the Svix signature (`svix-id`, `svix-timestamp`,
  `svix-signature`; HMAC-SHA256 of `id.timestamp.body` with the base64 secret after `whsec_`; 5
  minutes of tolerance) with `node:crypto`, then updates the row whose `provider_id` is
  `data.email_id`. States only move forward (`sending < sent < delayed < delivered`; `bounced`,
  `complained` and `failed` are final), since events can arrive out of order. An unknown id answers
  200 (an account email or the first wave), a bad signature 401, a missing secret 503.
- **Setup (owner's go-ahead)**: create the webhook through Resend's API (`POST /webhooks`), which
  returns the signing secret, and store it as `RESEND_WEBHOOK_SECRET` in the Vercel project
  (production). Until then rows stay at `sent`.
- **Alternatives**: polling `GET /emails/{id}` when the panel opens (no secret, but Resend keeps an
  email only for its plan's retention, so a panel opened later never learns the result).

## R6. The first wave's state

- **Decision**: after the deploy, an SQL the owner pastes in the SQL Editor inserts one
  `welcome_emails` row per partner with the Resend id the script recorded and the `last_event` read
  from Resend then. The SQL is generated in the scratchpad, never committed.

## R7. The panel's numbers and columns

- **Decision**: one query (`listInvites`) returns every invite with: inviter's name or email,
  `revoked_at`, the latest welcome email (status, sent at), the account (`users` by lowercased
  email), the active career's team name, games played, last game, and the account's last sign-in.
  - **Games played**: `games` with `status = 'completed'` in a season of one of the account's careers
    (`seasons.career_id`) where the career's team is home or away (the week's other games are also
    completed and must not count).
  - **Last game**: the latest such game's `updated_at`, which `markCompleted` sets.
  - **Last access**: `greatest(auth.users.last_sign_in_at, last game)`. `users.last_login_at` is never
    written, so it is not used. The PGlite stub of `auth.users` gains `last_sign_in_at`.
  - **Totals** come from the same rows (`inviteTotals`), over invites not revoked: invited, with an
    account, with ≥ 1 game, with a game in the last 7 days.
- **Rationale**: invites are tens to hundreds, so one query and in-memory totals, search and filters
  are enough; the screen filters on the client without a round trip.

## R8. Where the code lives

- **Decision**: a top-level `packages/website/admin/` mirroring `game/`: `admin/server/` (session,
  data, actions, email sending, webhook), `admin/screens/`, `admin/components/`. A `@admin/*` alias
  in `tsconfig.json`, `vitest.config.ts` and ESLint's `import/internal-regex`. The `server` Vitest
  project (PGlite) also takes `admin/server/**`, the `game` (jsdom) project also takes the admin
  screens. Pages in `app/admin/**`. The welcome email sits in `lib/emails/welcomeEmail/` beside the
  account emails; `AuthEmail` gains optional `lang`, `fallbackText` and `footer` props with today's
  English as defaults, so the account emails render unchanged.
- **Dependency move**: `@react-email/components` and `@react-email/render` go from
  `devDependencies` to `dependencies`, since the site now renders an email at runtime.

## R9. Pasted text

- **Decision**: one pure function, `reviewPastedEmails(text, known)`, used by the Convidar screen
  (instantly, with the page's list of invite emails and their revoked state) and again by the
  action on the server (with the database's list, the one that decides). Split on whitespace,
  commas and semicolons; lowercase; distinct; valid when it matches
  `^[^\s@]+@[^\s@]+\.[^\s@]+$`; capped at 100 distinct entries.
