# Data Model: Launch Marketing, Partner Program and Privacy Policy

## Sign-up (`newsletter_signups`, exists)

Existing columns: `id`, `email` (unique), `name`, `language`, `created_at`, `updated_at`,
`ip_address`, `user_agent`, `source` (default `website`).

| New column     | Type           | Rule                          |
| -------------- | -------------- | ----------------------------- |
| `utm_medium`   | text, nullable | 1–100 characters when present |
| `utm_campaign` | text, nullable | 1–100 characters when present |
| `utm_content`  | text, nullable | 1–100 characters when present |

`source` = the visit's `ref`, else `utm_source`, else `website` (research D2). A repeat email keeps
its first row (D4).

## Partner application (`partner_applications`, new)

| Column         | Type                   | Rule                                                                |
| -------------- | ---------------------- | ------------------------------------------------------------------- |
| `id`           | uuid, PK               | `gen_random_uuid()`                                                 |
| `name`         | text, not null         | 2–100 characters                                                    |
| `email`        | text, not null, unique | valid email, up to 255                                              |
| `profile_url`  | text, not null         | an `http(s)` address, up to 300                                     |
| `platform`     | text, not null         | `x`, `instagram`, `youtube`, `tiktok`, `twitch`, `podcast`, `outra` |
| `audience`     | text, not null         | `ate-1k`, `1k-10k`, `10k-50k`, `50k-mais`                           |
| `message`      | text, nullable         | up to 1,000 characters                                              |
| `consented_at` | timestamptz, not null  | set by the server when the consent box is checked                   |
| `source`       | text, not null         | the visit's origin, as for a sign-up (default `website`)            |
| `ip_address`   | text, nullable         | from the request, as for a sign-up                                  |
| `user_agent`   | text, nullable         | from the request                                                    |
| `created_at`   | timestamptz, not null  | `now()`                                                             |

- RLS on; insert policies for `anon` and `service_role`; no select policy (the owner reads in
  Studio).
- A second application with the same email is answered as a success and not stored.

## Supporter (`lib/supporters/supporters.ts`, repository data)

| Field        | Rule                                                    |
| ------------ | ------------------------------------------------------- |
| `name`       | shown as written                                        |
| `platform`   | one of the partner platforms                            |
| `profileUrl` | an `https` address; opened in a new tab with `noopener` |

Empty at launch.

## Campaign of a visit (browser `sessionStorage`, key `rzb-campaign`)

`{ ref?, utmSource?, utmMedium?, utmCampaign?, utmContent? }`, written when a page is opened with
any valid value, replaced by the next one, sent with both forms. Not stored anywhere else.
