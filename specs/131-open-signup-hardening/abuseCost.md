# Abuse cost: accounts and careers

What one account and one career cost the database, what 1,000 of each cost, what the sign-up burst
showed, and a read-only cleanup plan. Nothing here deletes or changes data.

Measured with `yarn db:career-footprint` on 2026-11-28: an in-memory PGlite built from the 45
migrations in `supabase/migrations`, 20 accounts and one career per account (`startCareer`, the
function a team pick runs). Sizes are `pg_total_relation_size` (heap, TOAST and indexes) after
`VACUUM`, divided by 20. Postgres allocates 8 KB pages, so a table that grows by less than a page per
career reads as a fraction of a page per career, and a table may show a small change with 0 rows
(index or free-space pages).

## Rows and space per account

| Table (public schema) | Rows |   Bytes |
| --------------------- | ---: | ------: |
| users                 |    1 | 5,324.8 |
| players               |    0 | 1,228.8 |
| **Total**             |    1 | 6,553.6 |

6.6 MB per 1,000 accounts in the public schema.

Not measured here: `auth.users` and `auth.identities` are stubs on PGlite. Their size is read on the
local stack with `quickstart.md` 2.3 (read-only `pg_column_size`). **Not run: needs the owner (shared
local stack).** Supabase's own rows for an email account are one `auth.users` row and one
`auth.identities` row, each well under 2 KB, so the auth schema adds roughly 2 to 4 MB per 1,000
accounts (estimate, to be replaced by the 2.3 numbers).

An unconfirmed account cannot sign in, so it cannot create a career: the account rows above are
the whole cost of a sign-up that never confirms.

## Rows and space per career

| Table                  |  Rows |     Bytes |
| ---------------------- | ----: | --------: |
| career_players         | 2,536 | 724,582.4 |
| games                  |   256 |  90,931.2 |
| team_stats             |    32 |   9,011.2 |
| career_press_questions |     1 |   3,276.8 |
| careers                |     1 |   2,867.2 |
| seasons                |     1 |         0 |
| **Total**              | 2,827 | 830,668.8 |

About 0.83 MB and 2,827 rows per career; 830.7 MB per 1,000 careers. A career keeps its rows when the
player switches team (an ended career is archived, not deleted), so every switch costs the same as a
new career.

## Cost per 1,000

Prices from supabase.com/pricing as the plan recorded them; **not re-checked on 2026-11-28 in this
session** (no web access from the build). The founder confirms the plan and the price before relying
on these lines.

| Plan | Included database space                              | 1,000 accounts (~10 MB) | 1,000 careers (~0.83 GB)                                     |
| ---- | ---------------------------------------------------- | ----------------------- | ------------------------------------------------------------ |
| Free | 500 MB database                                      | fits                    | does not fit: the database fills at about 600 careers in all |
| Pro  | 8 GB disk included in US$25/month, then per GB-month | fits                    | fits; about 9,600 careers fill the included 8 GB             |

On Pro, past the included disk, 1,000 more careers add about 0.83 GB of disk, billed per GB-month at
Supabase's disk price (about US$0.125 per GB-month when last read: roughly US$0.10 a month per 1,000
careers).

With the limits of this issue, one account adds at most 5 careers a day (about 4.2 MB a day), and
the whole game at most 200 careers an hour (about 166 MB an hour, about 560,000 rows). The game-wide
limit is what keeps a scripted attack on the Free plan from filling the database in minutes: at 200
an hour it takes about 3 hours instead.

## Burst test

**Not run: needs the owner (shared local stack).** The script writes accounts into the local
Supabase the main checkout uses, so it was not run from the build.

Steps for the owner, from `.worktrees/red-131` with the local stack up:

1. As committed: `yarn auth:signup-burst --count 40`. Expected (research R2): 40 accepted, 0 refused,
   40 accounts, then removed; the script prints that the local auth server applies per-IP limits
   only behind a rate-limit header the CLI does not set. If the local invite check refuses the
   `example.test` emails, the tally shows them as `unexpected_failure`; record what it prints.
2. CAPTCHA on (quickstart 4.8): uncomment `[auth.captcha]` in `supabase/config.toml`,
   `yarn db:stop && yarn db:start`, then `yarn auth:signup-burst --count 40 --expect-refusal`.
   Expected: 0 accepted, 40 `captcha_failed`, 0 accounts, exit 0. Comment the block again and
   restart (quickstart 5).
3. Paste both tallies below.

| Run          | Accepted | Refused by code | First refusal | Accounts |
| ------------ | -------: | --------------- | ------------: | -------: |
| as committed |  not run | not run         |       not run |  not run |
| CAPTCHA on   |  not run | not run         |       not run |  not run |

Why the per-IP limit cannot be shown locally: research R2. In production the per-IP limit is
Supabase's (`sign_in_sign_ups`, 30 per 5 minutes per IP, a founder panel check), the career limits
are the game's (tested on PGlite, `careerStartLimits.test.ts`, `chooseCareerTeam.test.ts`,
`chooseTeam.test.ts`), and CAPTCHA is wired and off.

## Cleanup plan

Rule (FR-009), for the founder to decide on with the counts in hand:

1. Accounts never confirmed 30 days after sign-up.
2. Careers with no finished game whose owner has not signed in for 60 days.
3. Ended careers (archived by team switches).

Read-only counts, one per group:

```sql
-- 1. Accounts never confirmed after 30 days
select count(*) from auth.users
where email_confirmed_at is null and created_at < now() - interval '30 days';

-- 2. Careers with no finished game whose owner has not signed in for 60 days
select count(*) from careers c
join auth.users u on u.id = c.user_id
where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '60 days'
  and not exists (
    select 1 from seasons s join games g on g.season_id = s.id
    where s.career_id = c.id and g.status = 'completed'
  );

-- 3. Ended careers
select count(*) from careers where status = 'ended';
```

Counts on the local stack: **not run: needs the owner (shared local stack).** Run each with
`psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "<query>"` and record the three
numbers here (all near 0 locally).

| Group                       | Local count |
| --------------------------- | ----------: |
| 1. never confirmed, 30 days |     not run |
| 2. idle careers, 60 days    |     not run |
| 3. ended careers            |     not run |

Steps a later issue would take, only after the founder approves the rule and the numbers:

1. Export the candidate rows (ids and dates) for the record.
2. Delete careers child-first through `deleteCareers` (the same path the admin's delete uses), never
   by hand.
3. Never delete an account's own row (`auth.users`) without its own decision; unconfirmed accounts
   are a separate approval.
4. Schedule nothing until a run by hand has been checked.

Nothing is deleted by RED-131.
