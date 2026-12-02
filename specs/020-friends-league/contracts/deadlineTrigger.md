# Contract: the deadline trigger (FR-026)

Two triggers call one function, `closeDueLeagues` (`contracts/services.md`). This file is the
contract of the first, the scheduled one, and the setup that is not in the repository.

## What runs

Every minute, Supabase's `pg_cron` runs a job that calls the site's route through `pg_net`:

```sql
select cron.schedule(
  'league-close-due',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'league_close_url'),
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'league_cron_token')
    ),
    timeout_milliseconds := 55000
  );
  $$
);
```

`league_close_url` is `https://redzoneboss.com/api/internal/leagues/close-due`;
`league_cron_token` is the same value as the site's `LEAGUE_CRON_TOKEN` (Vercel environment
variable, server only, Production). Both are stored once with `vault.create_secret(...)` in the
Supabase SQL editor.

## Why it is not a migration

PGlite, which runs every migration in the tests, has no `pg_cron`, `pg_net` or `vault`; the address
and the token are secrets; and a migration applies to the local Supabase, which must not call the
real site. So the job is created by hand on the real project, once, and the check below proves it.
Nothing in the repository depends on it: without it, the self-healing close (R6) closes an overdue
week on the first read or action of any member.

## The route's contract

`POST /api/internal/leagues/close-due`, bearer `LEAGUE_CRON_TOKEN`, no body; `200 { closed, pending }`;
`401` wrong or missing token; `503` token not configured; `405` other methods; `maxDuration` 60.
Closes at most `LEAGUE_CLOSE_BATCH` leagues, oldest deadline first. Idempotent: a league another
trigger already closed answers `already_closed` inside the function and counts as nothing.

## Tolerance (the owner confirms, plan Q2)

- With the job: the next minute's call, plus the close: under 2 minutes for one league; with 3 due
  at once, the third at most 2 minutes later, still under the 5 of FR-026.
- Without the job (before the setup, or if `pg_net` is paused): the first read or action of a member
  after the deadline; if nobody opens the league, the week waits.
- If a call fails or times out, the claim's lease (120 seconds) lets the next minute's call finish
  the close.

## Check after the setup (also in `quickstart.md`)

1. `select * from cron.job where jobname = 'league-close-due';` shows the job active.
2. Create a league whose deadline is the next minute, leave a human not ready, wait; the week closes
   and `select * from cron.job_run_details order by start_time desc limit 5;` shows the call
   succeeded; `net._http_response` holds the `200`.
3. Call the route with a wrong token: `401`.

## Why not the alternatives

Vercel Cron: once a day on Hobby, an hour of drift. GitHub Actions `schedule`: does not run here.
An external pinger: a third party holding the token. An Edge Function: the close is TypeScript in
`packages/league`. A client timer: it is the polling the issue removes and needs a member online.
