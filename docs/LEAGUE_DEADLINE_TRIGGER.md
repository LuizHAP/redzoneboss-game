# League deadline trigger

A friends league closes its week when every human is ready or when the week's deadline passes. The
deadline is closed by a route the site exposes and a Supabase `pg_cron` job that calls it every
minute. The job is set up by the owner, once, on the real project. It is not a migration and nothing
in this repository creates it.

Without the job nothing breaks: the first read or action of any member after the deadline closes
the week. The job makes the week close when nobody opens the league.

## The route

`POST /api/internal/leagues/close-due`, with `Authorization: Bearer <LEAGUE_CRON_TOKEN>` and no body.

| Answer                    | When                           |
| ------------------------- | ------------------------------ |
| `200 { closed, pending }` | the sweep ran                  |
| `401`, empty body         | the token is wrong or missing  |
| `503`                     | `LEAGUE_CRON_TOKEN` is not set |
| `405`                     | any method but `POST`          |

It closes at most 3 leagues per call, oldest deadline first, and `pending` counts the due leagues
left for the next call. A league another trigger already closed counts as nothing. A call that
fails leaves its claim to expire after 120 seconds, and the next minute's call finishes the close.

`LEAGUE_CRON_TOKEN` is a server-only Vercel variable (Production). It is never sent to the browser.

## The job (Supabase SQL editor, real project only)

Store the address and the token once:

```sql
select vault.create_secret('https://redzoneboss.com/api/internal/leagues/close-due', 'league_close_url');
select vault.create_secret('<the value of LEAGUE_CRON_TOKEN>', 'league_cron_token');
```

Then schedule the call:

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

Never run this from a developer machine or against the local Supabase: it would call the real site.

## Checks after the setup

1. `select * from cron.job where jobname = 'league-close-due';` shows the job active.
2. Create a league whose deadline is the next minute and leave a human not ready. The week closes,
   `select * from cron.job_run_details order by start_time desc limit 5;` shows the call
   succeeded and `net._http_response` holds the `200`.
3. Call the route with a wrong token: it answers `401`.

## Tolerance

With the job, a due league closes within 2 minutes of its deadline (three due at once, the third at
most 2 minutes later). The spec asks for 5. Without it, the week closes on the first read or
action after the deadline.
