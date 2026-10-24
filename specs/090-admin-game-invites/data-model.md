# Data Model: /admin Invites (RED-90)

All tables have RLS on and no policy: only the server (database owner connection) reads and writes
them. Schema in `packages/database/src/schema/`, migrations generated into `supabase/migrations`.

## admins (new)

| Column     | Type        | Rules                                                |
| ---------- | ----------- | ---------------------------------------------------- |
| user_id    | uuid        | primary key, references `users.id` on delete cascade |
| created_at | timestamptz | not null, default now()                              |

Starts empty. The owner adds himself in the SQL Editor:
`insert into admins (user_id) select id from users where email = '<his email>';`
`yarn db:reset` adds the local account (FR-012).

## game_invites (changed)

| Column     | Type        | Rules                                                                             |
| ---------- | ----------- | --------------------------------------------------------------------------------- |
| email      | text        | primary key, lowercase (existing check)                                           |
| created_at | timestamptz | existing                                                                          |
| invited_by | uuid        | **new**, null, references `users.id` on delete set null; null = outside the panel |
| revoked_at | timestamptz | **new**, null; set = revoked                                                      |

- An invite **counts** when `revoked_at is null`: `verifyPlayer`'s join and the
  `require_game_invite` trigger (new migration replacing the function).
- Restoring sets `revoked_at = null` and `invited_by` to the restoring admin.

## welcome_emails (new)

| Column       | Type        | Rules                                                                             |
| ------------ | ----------- | --------------------------------------------------------------------------------- |
| id           | uuid        | primary key, default gen_random_uuid()                                            |
| invite_email | text        | not null, references `game_invites.email` on delete cascade                       |
| sent_by      | uuid        | null, references `users.id` on delete set null                                    |
| provider_id  | text        | null until sent, unique                                                           |
| status       | text        | not null, one of `sending, sent, delayed, delivered, bounced, complained, failed` |
| error        | text        | null; the provider's message for `failed`                                         |
| created_at   | timestamptz | not null, default now()                                                           |
| status_at    | timestamptz | not null, default now(); when the status last changed                             |

Index on `(invite_email, created_at desc)` for "latest email per invite".

### Status transitions

```text
sending ──send ok──▶ sent ──webhook──▶ delayed ──▶ delivered
   │                  │                  │
   └─send error─▶ failed                 └──▶ bounced / complained / failed (final)
```

Rank: sending 0 < sent 1 < delayed 2 < delivered 3; bounced, complained, failed are final. A webhook
event applies only when its rank is higher than the stored one or it is final and the stored one is
not.

## Read model: InviteRow (one query, not stored)

| Field        | Source                                                                    |
| ------------ | ------------------------------------------------------------------------- |
| email        | game_invites.email                                                        |
| invitedAt    | game_invites.created_at                                                   |
| invitedBy    | users.display_name or users.email of invited_by; null = outside the panel |
| revokedAt    | game_invites.revoked_at                                                   |
| welcome      | latest welcome_emails row: status, created_at; null = none                |
| account      | users row with email = invite email (lowercased); null = no account       |
| franchise    | team name of the account's active career; null = none                     |
| gamesPlayed  | completed games of the account's careers where the career's team played   |
| lastGameAt   | latest of those games' updated_at                                         |
| lastAccessAt | greatest(auth.users.last_sign_in_at, lastGameAt)                          |

Totals (over rows with `revokedAt` null): invited, accounts, played (`gamesPlayed > 0`), active in
the week (`lastGameAt` within 7 days).

Filters: all; no account (`account` null); account without games (`account` and `gamesPlayed = 0`);
playing (`gamesPlayed > 0`).
