# Contracts: /admin Invites (RED-90)

## Pages

| Address                        | Shows                             | Without admin                               |
| ------------------------------ | --------------------------------- | ------------------------------------------- |
| `/admin`                       | redirects to `/admin/invites`     | 404 (proxy without session, page otherwise) |
| `/admin/invites`               | the invites panel (totals, list)  | 404                                         |
| `/admin/invites/new`           | Convidar (paste, review, confirm) | 404                                         |
| `/admin/invites/welcome-email` | the welcome email's HTML, as sent | 404                                         |

All carry `robots: noindex, nofollow`. The sidebar (layout) shows Convites with the count of invites
not revoked, Abrir o jogo (`/play`), Sair (signs out, lands on `/`) and the admin's name and email.

## Server Actions

Every action answers `ActionResult<Data>`: `{ ok: true, data }` or `{ ok: false, error, message? }`.
For a caller who is not an admin: `{ ok: false, error: 'not_found' }`, with nothing read or written.
Invalid input: `{ ok: false, error: 'invalid_input', message }`.

### inviteEmails({ text: string })

- Reviews `text` against the database (R9). More than 100 distinct emails: `invalid_input`.
- Stores the new ones and restores the revoked ones (inviter = this admin), sends one welcome
  email to each of them, ignores the already invited and the invalid.
- `data`: `{ invited: string[]; restored: string[]; alreadyInvited: string[]; invalid: string[];
failed: string[] }` (`failed`: stored, but the email did not go out).

### resendWelcome({ email: string })

- The invite must exist and not be revoked, else `not_allowed`.
- Sends one welcome email and records it. `data`: `{ status: 'sent' | 'failed' }`.

### revokeInvite({ email: string })

- Sets `revoked_at` if not set. The invite must exist, else `not_allowed`. `data`: `{ revokedAt }`.

## Webhook: POST /api/webhooks/resend

- Headers `svix-id`, `svix-timestamp`, `svix-signature` (space-separated `v1,<base64>`); body is
  Resend's event JSON: `{ type, created_at, data: { email_id, … } }`.
- Answers:
  - `503` when `RESEND_WEBHOOK_SECRET` is not set;
  - `401` when the signature does not match or the timestamp is more than 5 minutes away;
  - `409` for a welcome email (tag `kind=welcome`) whose id is not stored yet: the send that made
    it is still recording it, and Resend retries;
  - `200` otherwise, including an event type it ignores or another email's `email_id`.
- Effect: the matching `welcome_emails` row moves to the event's status per the rank in
  `data-model.md`, with `status_at` = the event's `created_at`.

| Event                    | Status     |
| ------------------------ | ---------- |
| `email.sent`             | sent       |
| `email.delivery_delayed` | delayed    |
| `email.delivered`        | delivered  |
| `email.bounced`          | bounced    |
| `email.complained`       | complained |
| `email.failed`           | failed     |

## Welcome email

- Subject "Seu acesso ao Redzone Boss está liberado"; from `Redzone Boss <no-reply@redzoneboss.com>`;
  no reply-to; tag `kind=welcome`.
- Body: the text approved and sent on 2026-10-24 (heading "Bem-vindo ao Redzone Boss", button
  "Criar minha conta" to `https://redzoneboss.com/play/signup`, the note about using the same email,
  the pt-BR fallback-link line and footer), in the account emails' brand.
