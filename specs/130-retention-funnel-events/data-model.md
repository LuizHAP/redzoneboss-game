# Data Model: Retention Funnel: Usage Events and First-Visit Origin on the Account

## Account origin (table `users`, four new columns)

| Column                   | Type   | Null | Written                                              | Meaning                                                      |
| ------------------------ | ------ | ---- | ---------------------------------------------------- | ------------------------------------------------------------ |
| `signup_utm_source`      | `text` | yes  | once, with `signup_counted_at`, by `countNewAccount` | the partner's `ref` when the link had one, else `utm_source` |
| `signup_utm_medium`      | `text` | yes  | same                                                 | `utm_medium`                                                 |
| `signup_utm_campaign`    | `text` | yes  | same                                                 | `utm_campaign`                                               |
| `signup_referrer_domain` | `text` | yes  | same                                                 | host of the referring site, only when it is another site     |

- Values were cleaned twice, in the browser and again on the server (`research.md` R10): each is 1
  to 100 characters (`ref` 2 to 40, `[a-z0-9-]`), holds no `@`, and the domain is a host name of
  at most 253 characters.
- All four stay null while `ACCOUNT_ORIGIN_ENABLED` is false, when the request sends `Sec-GPC: 1`,
  or when the browser kept no origin. Accounts that exist before the change keep nulls; nothing
  is filled in afterwards.
- The update that writes them is the existing one (`where account.signup_counted_at is null`), so
  a second request, a second tab or a later visit never overwrites them.
- Lifecycle: the row is deleted with the account (`users_id_fkey ... ON DELETE CASCADE` on
  `auth.users`).
- No index: nothing reads them by value. The dashboards read the event, not the table.

Drizzle (`packages/database/src/schema/users.ts`), after `signupCountedAt`:

```ts
signupUtmSource: text('signup_utm_source'),
signupUtmMedium: text('signup_utm_medium'),
signupUtmCampaign: text('signup_utm_campaign'),
signupReferrerDomain: text('signup_referrer_domain'),
```

### Migration

Generated, never written by hand (`docs/DATABASE_MIGRATIONS.md`):
`yarn workspace @endzone/tools run db:generate --name account_signup_origin`, which writes
`supabase/migrations/<timestamp>_account_signup_origin.sql` and updates `supabase/migrations/meta/`
(the journal and a new snapshot). Expected content:

```sql
ALTER TABLE "users" ADD COLUMN "signup_utm_source" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "signup_utm_medium" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "signup_utm_campaign" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "signup_referrer_domain" text;
```

- Additive and nullable, so it is safe with the previous release's code (rule 2). It has no
  statement that cannot run in a transaction (rule 3), and no applied migration is touched (rule 1).
- Its timestamp must be newer than main's newest (`20261126205650` at planning time); if main
  gains a migration before the merge, generate again after updating the branch.
- `yarn db:reset` applies it locally; the PGlite test database picks it up from the folder.

## First-visit origin (browser cookie `rzb_origin`)

| Field            | Type             | Source                                                     |
| ---------------- | ---------------- | ---------------------------------------------------------- |
| `utmSource`      | `string \| null` | `readCampaign`: `ref ?? utmSource`                         |
| `utmMedium`      | `string \| null` | `readCampaign`                                             |
| `utmCampaign`    | `string \| null` | `readCampaign`                                             |
| `referrerDomain` | `string \| null` | `externalReferrerDomain(document.referrer, location.host)` |

- Kept only when at least one field is non-null. Attributes: `Path=/; Max-Age=2592000;
SameSite=Lax`, plus `Secure` on https. The value is the URI-encoded JSON of the four fields.
- States: absent; set by the first visit that carries an origin, and never replaced while present;
  read by the server when the account is counted; dropped by the browser on the first `/play`
  render with an account, or by expiry after 30 days.
- Never written while the switch is off or the browser sends GPC.

Type (`packages/website/lib/campaign/types.ts`, beside `Campaign`):

```ts
export interface AccountOrigin {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  referrerDomain: string | null;
}
```

## Play session (browser memory, one per tab)

| Field            | Type          | Meaning                                                                                                                  |
| ---------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `startedAt`      | `number`      | ms, the first activity of the session                                                                                    |
| `lastActivityAt` | `number`      | ms, the latest activity                                                                                                  |
| `gamesStarted`   | `Set<string>` | ids of the games kicked off in this session, a retried kickoff included; counted once each (corrected after review)      |
| `gamesFinished`  | `Set<string>` | ids of the own games that reached their end in this session, a finishing snap answered again included; counted once each |

Plus `currentScreen` (kept outside the session, so it is known before the first activity).

Transitions (`playSessionStore.ts`):

```text
none --activity--> active
active --activity, now - lastActivityAt < 30 min--> active (lastActivityAt = now)
active --activity, now - lastActivityAt >= 30 min--> send idle end, then active (new session)
active --idle check, now - lastActivityAt >= 30 min--> send idle end --> none
active --pagehide or unmount--> send leave end (at once) --> none
none --pagehide, unmount, idle check--> none (nothing sent)
```

`duration_seconds = Math.round((end - startedAt) / 1000)`, where `end` is the time of the leave
or, on an idle end, `lastActivityAt`.

## Events (PostHog)

Shapes in `contracts/events.md`. Nothing in them is stored by the game.

## Dashboard (declared in code)

`lib/analytics/dashboards/retentionFunnelDashboard.ts`, key `retention_funnel`, five charts.
Queries in `contracts/dashboard.md`.
