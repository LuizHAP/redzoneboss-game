# Contract: Realtime (P2, not in this pull request)

Planned here so P1 leaves a clean seam (research R13). Nothing below is built until P2, and P2
stops and reports if Realtime Authorization cannot authorize by this membership on the project's
plan.

## Channel

A **private broadcast** channel per league: topic `league:<league id>`. The server is the only
sender; members only receive.

## Signal

```json
{ "type": "changed" }
```

Nothing else: no username, email, score, club or week (FR-029, US7 scenario 4). The screen reads
through the server on every message, plus once on reconnect and once when the tab regains focus.

## Sending

`announceLeagueChange(leagueId)` (`L/services/leagues/announceLeagueChange.ts`, with the HTTP
sender injected like the close's dependencies) posts to Realtime's broadcast REST endpoint with the
service key, **after** the change commits. Called after: a seat taken or released, a flag set or
cleared, a member joining or leaving, a week closing. A failed send is logged and never fails the
action (the screen still works by reload).

## Authorization

A migration (guarded with `if exists (select 1 from pg_namespace where nspname = 'realtime')`,
because PGlite has no `realtime` schema):

- a `security definer` function `public.is_league_member(topic text)` that returns true when the
  caller (`auth.uid()`) has a `group_members` row of the league named by the topic's uuid and the
  caller is not removed;
- a policy on `realtime.messages` for `authenticated`, `for select`, `using (public.is_league_member(realtime.topic()))`.

The league tables keep RLS on with no policy; Realtime's change feed is never used on them (FR-030).

## Tests

A test with two clients on one league (a Realtime local stack): one marks "Pronto", the other sees
it within 3 seconds with no request on a timer; a non-member, a removed member and `anon` subscribe
and receive nothing; a message holds only the signal; a reconnect reads once and the screen shows
"Conexão ao vivo perdida." while it is down.

## Client

`useLeagueChannel(leagueId)` (`G/hooks/useLeagueChannel/useLeagueChannel.ts`, at most 100 lines):
subscribes with the browser client of `lib/supabase/client.ts`, calls `router.refresh()` on a
message and on reconnect, exposes `{ connected }`. `SC-007`: 0 requests on a timer.
