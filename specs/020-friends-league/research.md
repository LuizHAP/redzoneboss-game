# Research: Friends League

Every fact below was read in the code on `origin/main` (`1d6cd021`) on 2026-11-30; the file is named
where it matters. Each decision has its rationale and the alternatives considered.

## R1. The smallest seam for a shared world

**Decision.** The league's world is a `careers` row that no user owns. `careers` gets a nullable
`league_id` (unique when set, foreign key to `leagues`), `user_id` becomes nullable, and a check
`careers_world_owner_check` forces exactly one of the two. `startLeagueWorld` creates the row, its
one season, the schedule, the team stats and the player copies through the same code `startCareer`
uses (extracted to `createWorldRows`). The world's `team_id` (not null, a foreign key) is the
owner's club at the start and is **never read as "the human's club"** for a league world: every
place that does is guarded (R4). The one place that decides which world a request plays is
`verifyPlayer`: it returns `VerifiedPlayer.career = { id: <world id>, teamId: <the member's seat
club>, seasonId: <the world's latest season>, league: { id, groupId } }`. `readActiveCareer`
stays "the solo career of a user".

**Evidence.**

- The world is already keyed by `career_id`: `seasons.career_id`, `career_players.career_id`,
  `injuries`, `drafts`, `career_press_*`, `career_trades`, `season_cards`, `career_game_points`,
  `players.career_id` all reference `careers.id` (`D/schema/*.ts`, `grep references(() => careers.id)`).
  A world with a `careers` row needs none of them to change.
- The 139 files that read `careerId` read it from `VerifiedPlayer.career.id` or from a season's
  `careerId`; they never ask "whose". Giving them the league world's id is enough for the Central
  (`loadHubSnapshot` is passed `teamId` and `seasonId`), Roster, Schedule, Standings, News
  (`rosterScopeOfSeason`) and the live game (`findCareerGame` joins `seasons.career_id =
player.career.id`; `teamGame` and `currentWeekGame` compare with `player.teamId`).
- Only 12 non-test places read `careers.user_id`
  (`grep "careers\.userId\|career\.userId"`): `verifyPlayer`, `readActiveCareer`, `readCareerScope`,
  `careerStartLimits`, `hasFinishedCareerGame`, `listCareers`, `rankingRows`, `recordWeekPoints`
  and their tests. Every one is `where user_id = <someone>` or an inner join on `users`, so a null
  never matches; the two that select the value (`rankingRows`, `recordWeekPoints`) are guarded.
- The previous release keeps working on the new schema: it never has a league world's id, because
  a request's season comes from its user's career; the admin list inner-joins `users`.

**Rationale.** It moves the question "which world" from 139 readers to one resolver, and keeps the
isolation the spec asks for in FR-011: a league world is reachable through no user's id, only
through a seat.

**Alternatives considered.**

1. _One copy of the world per member, kept in sync._ Rejected: the league is one championship;
   copies diverge the first time two members' games finish in a different order.
2. _The owner's career as the world (`user_id` = owner)._ Rejected: `careers_one_active_per_user`
   forbids it while the owner has a solo career (spec Clarifications: the solo career is kept), and
   `deleteCareers(owner)` would delete the league.
3. _A career with `status = 'ended'` owned by the owner_ (the active-only guards in `recordWeekJob`,
   `recordWeekPoints`, `runWeekMarket` and `runWeekTrades` would skip it for free). Rejected: it
   counts in the owner's career history and start limits, `deleteCareers(owner)` still deletes it,
   and "ended" would mean "shared".
4. _A synthetic system user owning every world._ Rejected: a fake `users` row, and every world
   would share one `careers_one_active_per_user` slot.
5. _A new `worlds` table and a `world_id` on every careerId table._ Rejected: a foreign key and a
   backfill on 13 tables, and all 139 reads change.
6. _Make `verifyPlayer` return the league club but leave `careers.user_id` not null_ by creating the
   world under the owner and a status. Same as 2 and 3.

**Cost.** `user_id` loses `NOT NULL` (the spec's FR-038 says "only add tables and columns", so this
is Q1 in the plan, with the reading that FR-038 is about the previous release, which stays safe).

## R2. Which world an account plays

**Decision.** `league_seats.playing boolean not null default true`. `verifyPlayer` joins the
account's seat with `playing = true`, then its league when that is `running` or `complete`, then
the world (`careers.league_id = leagues.id`), and coalesces the world over the solo career:
`careerId = coalesce(world.id, solo.id)`, `teamId = case when world.id is not null then seat.team_id
else solo.team_id end`, and the `seasons` join keys on the coalesced id. A lobby league has no
world, so the member plays the solo career until the start. Taking a club sets `playing = true`;
`switchWorld` flips it; leaving deletes the seat, so the solo career is active again with nothing
to undo.

**Evidence.** `verifyPlayer` already joins `users` to `careers` (active) to `seasons` in one query
and orders `seasons.year desc limit 1`; adding three left joins keeps one round trip. A
`fastForward` mark and a coach dismissal exist only on solo careers, so for a world they are
`null` and `false`.

**Rationale.** One boolean next to the seat is the whole state; nothing about the solo career is
written (FR-014, SC-005). With no seat or `playing = false` the query returns exactly what it
returns today, which keeps FR-043 provable by the existing tests.

**Alternatives considered.**

- _A `users.active_world` column_: a second place to keep consistent with the seat, and a write to
  a table every request reads.
- _A cookie_: not server state; two tabs and the cron would disagree; and `verifyPlayer` is
  `cache`d per request, not per session.
- _A row in a new table `account_worlds`_: same data as the seat's boolean, one more join.

## R3. The league and its seats

**Decision.** Three tables (`data-model.md`): `leagues` (1:1 with `groups`, `on delete cascade`),
`league_seats` (a human on a club; unique `(league_id, team_id)` and unique `user_id`), and
`league_week_closes`. All with RLS on and no policy. `createLeague` calls an extracted
`createGroupIn(tx, ...)` so the group is made by RED-132's own code in the same transaction as the
league and the owner's seat. A club is taken by an insert; a unique violation on
`(league_id, team_id)` is the "club taken" answer, so the concurrent case is decided by the
database (FR-004).

**Evidence.** `createGroup` runs `lockGroupAccount`, counts `group_members`, inserts the group and
the member in one transaction (`L/services/groups/createGroup.ts`); `lockGroupOfMember` returns
null for both an unknown group and a non-member (the "same not found" rule, FR-036).

**Rationale.** The group is not copied (FR-002); the league is the thing a group does not have.

**One friends league per account (FR-003).** `unique(user_id)` on `league_seats` stops two seats.
A member without a seat is still "in" a league through `group_members`, so `joinGroup` and
`createLeague` also check it under `lockGroupAccount` (the account's lock that RED-132 already
takes first): the account is in a league when any of its groups has a `leagues` row. The check
counts toward the 3 groups; it adds one refusal reason, `already_in_league`.

**Alternatives considered.** _A `kind` column on `groups`_: it puts league state on a table the
light league owns and needs a nullable column per league field. _Seats inside `group_members`_:
nullable team and readiness on every light-league member row, and the group's delete cascade would
need to know about worlds.

## R4. The close pipeline: the steps that assume one human

`advanceSeasonWeek` (`L/services/season/advanceSeasonWeek.ts`) is the pipeline FR-022 reuses. It
reads `seasonRow.careerId` and then calls steps that load `careers.team_id` as "the coach's club".
Each one, and what a league world does:

| Step                                                    | Reads the career's club | In a league world                                                                                  |
| ------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `readyForWeekOne`                                       | draft's career club     | no draft row exists for a league: returns at once (asserted)                                       |
| the playoff guard (`careerGameScheduled`)               | yes                     | skipped; the AI plays the humans' unplayed round games (`playRemaining`)                           |
| `decideRoundGames` (playoff weeks only today)           | no                      | also runs in a regular week when `playRemaining` is set, so the AI plays every scheduled game left |
| `recalculateSeasonStats`, `advanceWeek`, `finalizeGame` | no                      | unchanged                                                                                          |
| `generateWeekNews`                                      | `yourTeamId`            | `yourTeamId = null`: the news is the league's, not one club's                                      |
| `closeWeekInjuries(careerId)`                           | no (keyed by world)     | unchanged                                                                                          |
| `recordWeekJob`, `recordWeekPress`, `closeCoachingWeek` | yes                     | skipped: no trust, no dismissal, no press, no Black Monday (FR-017)                                |
| `recordWeekPoints`                                      | yes                     | skipped; `career_game_points.user_id` is not null, so a miss fails loudly (FR-018)                 |
| `runWeekMarket`, `runWeekTrades`                        | yes (coach club)        | skipped (Q4)                                                                                       |
| `removeOtherGamesPlays`                                 | yes                     | keeps the plays of every game that has a human club; drops the rest                                |
| `advanceSeasonStage` (playoffs start, round close)      | no                      | unchanged: it works on the season                                                                  |
| `completeEmployedOffer`                                 | `season.careerId`       | skipped                                                                                            |

**Decision.** `advanceSeasonWeek` reads the world's kind once (`readWorldKind(db, careerId)`:
`{ league: false } | { league: true, humanTeamIds }`) and delegates the per-career steps to two new
files, `closeWeekCareerSteps` (today's calls, moved as they are) and `closeWeekLeagueSteps`
(injuries and the kept plays). The request gains `playRemaining?: boolean`. The extraction also
brings `advanceSeasonWeek.ts` under the 150-line limit it exceeds today.

**Rationale.** A skip list in one place, covered by one test that counts every per-career table's
rows after a league close.

**Alternatives considered.**

- _A flag on each step_: ten guards in ten files instead of one switch.
- _`status = 'ended'` so the active-only guards skip it_ (R1, alternative 3): it would also skip
  `closeWeekInjuries`, which a league needs, and depends on a side effect.
- _A copy of the pipeline for leagues_: forbidden by FR-022 and would drift.

## R5. Closing exactly once (FR-023)

**What exists.** `advanceSeasonWeek` locks the season row `for update` inside its closing
transaction and refuses a request whose week is older than the one before the current (`currentWeek
< season.currentWeek - 1`). A repeated request for the week just closed passes that guard (`N < N` is false) and
reaches the steps again, so the guard's comment ("sending it twice cannot advance two weeks") holds for
the week number only; whether the news and the stage then repeat is not something the pipeline
prevents.

**Decision.** A claim before the pipeline. `closeLeagueWeek` first inserts `league_week_closes
(league_id, week, via, claimed_at)`; the unique `(league_id, week)` makes the second trigger's
insert conflict. The winner runs the close and writes `closed_at`, the counts and the AI teams. A
conflicting trigger does one of three things: the row is closed, so it answers `already_closed`;
it is claimed less than `LEAGUE_CLOSE_LEASE_SECONDS` (120) ago, so it answers `in_progress`; it is
older and unfinished, so it **re-claims** with `update ... set claimed_at = now() where id = ? and
closed_at is null and claimed_at = <the old value>` (one winner). The close is **resumable**: after
the claim it reads the season's week; if it is already past the claimed week (the pipeline ran,
the bookkeeping did not), it skips the pipeline and only writes the row and the league's next
deadline. So a crash between the two never closes a week twice or skips one.

**Rationale.** The spec's FR-023 names the season lock and "a check of the week it closes". The lock
is what the pipeline already has; the claim is the check, kept in a row that also feeds the recap
(Week close entity) and the events. A session-level advisory lock was rejected: the pooler can hand
a request another connection, and a function that dies leaves it held with no lease.

**Alternatives considered.** _Hold a `for update` on the `leagues` row in one transaction around the
whole close_: it keeps a connection open for the AI's seconds of simulation, and a timeout rolls the
claim back with no record. _Rely on `currentWeek` equality alone_: two triggers pass the equality
check before either commits.

**Test.** A race test starts the last "Pronto", the deadline close and a member's heal at once, 100
times (SC-003), and asserts one `league_week_closes` row, the season at `N + 1`, and the news
written once. PGlite is one connection, so the interleaving is by awaits; the real-connection case
is a manual check (`quickstart.md`).

## R6. The deadline trigger (FR-026)

**What exists.** `packages/website/vercel.json` has no `crons`. The site is on Vercel **Hobby**
(`specs/018-backend-in-production/research.md`, `specs/058-site-auto-deploy/spec.md`), whose cron
jobs run at most once a day with an hour of drift. GitHub Actions does not run for this repository.
`proxy.ts` matches only `/play`, `/admin` and `/card`, so `/api/*` is free of the maintenance gate;
`app/api/admin/prospects` is the repository's pattern for a bearer-token route.

**Decision.** Two triggers, one function (`closeDueLeagues`):

1. **A route** `POST /api/internal/leagues/close-due`, bearer `LEAGUE_CRON_TOKEN` (compared in
   constant time), `maxDuration = 60`, at most `LEAGUE_CLOSE_BATCH` (3) leagues per call; the rest
   wait for the next call. Called every minute by a **Supabase `pg_cron` job through `pg_net`**,
   set up once by the owner from `contracts/deadlineTrigger.md` (the secret and the site's address
   live in Supabase Vault). Tolerance: the job's minute plus the close, under 2 minutes for one
   league, under 4 for the batch's worst case.
2. **The self-healing close.** `verifyPlayer` returns the league's deadline; `requirePlayer` (pages)
   and `playerAction` (actions) call `healOverdueLeagueWeek` when a member's active league is past
   its deadline: an action awaits the close and then answers "A semana já fechou."; a page schedules
   it with `after()` and renders the card as closing (Q10). The league page heals for any member,
   whichever world is active.

**Rationale.** `pg_cron` runs on Supabase's free plan every minute, needs no new account and keeps the
trigger next to the data it reads. It cannot live in a migration: PGlite, which runs every migration
in the tests, has no `pg_cron`, and the site's address and the token are secrets. So the setup is
documented, one-time, and checked in the quickstart; the code works without it (the self-healing
close), only later.

**Alternatives considered.**

- _Vercel Cron_: once a day on Hobby; it cannot meet 5 minutes. Left out of `vercel.json` on
  purpose; if the project moves to Pro it is one line.
- _GitHub Actions `schedule`_: does not run here (billing).
- _An external pinger (cron-job.org, UptimeRobot)_: a third party holding the token, and one more
  account to keep.
- _A Supabase Edge Function on a schedule_: the close is TypeScript in `packages/league`; an Edge
  Function would need that code ported to Deno.
- _A client timer that polls_: the polling the issue asks to remove, and it needs a member online.

**Owner confirms** the tolerance and does the setup (plan Q2).

## R7. Can the instant and live paths play one human's side in a shared world?

**Yes, with two guards.**

- _The live game._ `playSnap`, `kickoff`, `finishGame` and the live-game actions go through
  `currentWeekGame` and `teamGame`, which accept a game only when it is in the player's world
  (`findCareerGame`: `seasons.career_id = player.career.id`) and has the player's club
  (`isTeamGame(game, player.teamId)`). Both read the verified player, so with R2 they work for a
  seat holder with no change. The state of a game lives in `live_games` between requests, so any
  server process plays the next snap; a snap number makes a repeat a replay.
- _The instant game._ `simulateGameQuick(db, gameId)` plays one game from its roster scope
  (`rosterScopeOfSeason` resolves the world), saves it and writes injuries when the season has a
  career. It plays a game between any two clubs, so the AI playing a human's game is the same call
  the "Simulate" action makes.

**Trap 1: the opening kickoff decides other humans' games.** `executeLiveOpeningKickoff` calls
`decideWeekGames(db, worker, weekGamePlayer)`, which plays **every other scheduled game of the week**
in memory (`decideWeekGames.ts`: `status = 'scheduled'`, `ne(games.id, live.gameId)`). In a league
the first human to kick off would have the AI decide every other human's game. **Decision:**
`decideWeekGames` takes `skipTeamIds`; the facade passes the world's human clubs (`readHumanTeams`,
empty for a solo career), so a human's scheduled game is left alone until that human plays it, the
AI plays it for them at "Pronto", or the close does.

**Trap 2: a game between two humans.** In P1 neither can play it live (P3 does): `teamGame` refuses a
live action on a league game whose two clubs both have a seat, with "Jogos entre dois técnicos ainda
não podem ser jogados ao vivo.". Whoever presses "Pronto" before it is played has the AI play it
(Q3). This is the spec's own P1 position (User Story 8: "can be played by the AI for both in P1 and
P2").

**The close.** `playHumanGames` finishes each human's game that is `in_progress` with
`finishLiveGame` (from where it stands, FR-024), then `advanceSeasonWeek` runs with `playRemaining`,
so `decideRoundGames` plays every scheduled game left, humans' included, with the seeded week
player; both are passed in by the website as dependencies because the live facade lives in
`G/server/liveGame`.

**Alternatives considered.** _Make the kickoff league-aware only for the first human_ (it would still
decide a second human's game when the first has none left). _Play each human's unplayed game with
`simulateGameQuick` at the close_: correct but two engines for one purpose; `decideRoundGames` is
already the close's way to play a round and keeps one seeded path for the playoffs.

## R8. The world's deletion path (FR-012)

**What exists.** `deleteCareers(db, userId)` reads the user's career rows into a `CareerScope
{ careerIds, seasonIds }` (`readCareerScope`) and calls seven helpers (`deleteLiveAndPlayRows`,
`deleteJobAndPressRows`, `deleteTradeAndDraftRows`, `deleteSeasonRows`, `deleteInjuryRows`,
`deleteGames`, `deletePlayerRows`), then deletes the seasons and the careers.

**Decision.** Extract everything after `readCareerScope` into `deleteCareerScope(tx, scope)`
(unchanged behavior; `deleteCareers.test.ts` stays green); `deleteLeagueWorld(tx, leagueId)` builds
the scope of the one world and calls it, then deletes the `leagues` row (cascades seats and
closes). It runs: when the last seated human leaves a running league (`releaseLeagueSeat`, Q5), and
inside `leaveGroup` when the last member leaves (before `deleteGroup`, because `careers.league_id`
references `leagues` with no cascade, on purpose, so a world is never deleted by a cascade). A
lobby league has no world and is deleted by the group's cascade.

**"Owner deleted the account".** There is no account-removal feature (RED-132's Q7); the `users`
foreign keys are `no action`, so a removal tool built later must hand over or delete leagues first.
Nothing else is built for it; the closing route skips a league with no seats, so an abandoned world
costs rows but runs nothing.

**Alternatives considered.** _A scheduled sweep of empty leagues_: more moving parts for a case the
leave path already covers. _`on delete cascade` from `leagues` to `careers`_: the cascade would not
reach `career_players`, `games` and the rest, which reference the world, not the league.

## R9. What of RED-132 is reused

Reused as it is: the three tables, the code and its alphabet, the 20-member and 3-group limits and
the lockout (`GROUP_MEMBER_LIMIT`, `GROUPS_PER_ACCOUNT_LIMIT`, `JOIN_ATTEMPT_LIMIT`), `joinGroup`,
`findGroupForJoin`, `previewInvite`, `rotateGroupCode`, `listPlayerGroups`, `loadGroupPage`'s
membership rule, the Server Actions for join, rotate, leave and remove, the screens `groupsScreen`,
`joinGroupScreen`, `groupNotFoundScreen`, the invite landing `app/group/[code]`, the components
`copyField`, `confirmPanel`, `inviteCard`, `joinCodeForm`, `ownerPill`, the events `group_created` (not
sent for a league), `group_joined` and `group_invite_opened`, the username-only privacy rule.

Four small hooks, each with a test, change existing RED-132 code:

1. `createGroup` is split into `createGroupIn(tx, ...)` so `createLeague` composes it in its own
   transaction (FR-002: the group is made by the group's code).
2. `joinGroup` refuses with `already_in_league` when the code's group has a league and the account is
   already in another group that has one (FR-003).
3. `leaveGroup` and `removeMember` call `releaseLeagueSeat` first (free the club, FR-007) and
   `deleteLeagueWorld` before the group's own deletion.
4. `getGroupPage`, `getInviteLanding` and `getGroupsPage` answer a league group with the league (the
   board is not read); the invite landing shows the league's copy.

Not reused: `buildGroupBoards` and `groupPointBuckets`, which compare solo careers' points.

## R10. Readiness and the humans waited for

**Decision.** `league_seats.ready_week` (null or the week the member marked). A seat is ready for
the open week when `ready_week = season.current_week`, so closing a week clears every flag by moving
the season on: no clearing write, no race with the close. "Desfazer" sets it to null. The pure
`humansWaiting(seats, season, finishes)` returns the seats the week waits for: a seat holder whose
club is not out of the playoffs and whose `ready_week` differs from the open week. A club is out of
the playoffs when the season is in `playoffs` and its `team_stats` row has `playoff_seed` null or a
`playoff_finish` that is not `champion` (the rule `outOfThePlayoffs` in
`G/server/analytics/outOfThePlayoffs.ts` uses, moved into the pure function; that file keeps its own
copy so its tests do not change). A bye in the playoffs still waits (the club is in). The week closes
when `humansWaiting` is empty and at least one seat exists. After a close the check runs again, up to
`LEAGUE_CHAINED_CLOSES` (4) times, so weeks that wait for nobody (every human out) close in a row
(Edge Cases) without one request running unbounded.

**Alternatives considered.** _A boolean `ready` cleared by the close_: a second write inside the
close, and a "Pronto" arriving during the close can be wiped. _A table of readiness rows_: one row
per member per week for what is one nullable integer.

## R11. The deadline's arithmetic (FR-025)

**Decision.** A pure `nextDeadline({ openedAt, minutesOfDay, timeZone })` returns the first instant
`>= openedAt + 6 hours` whose wall-clock time in `timeZone` is `minutesOfDay`. It finds the local
date of the earliest instant with `Intl.DateTimeFormat` and tries that date, the next two, using a
two-pass offset solve (guess the offset, format, correct). A wall time that does not exist (a spring
forward gap) takes the first instant after the gap; one that exists twice (fall back) takes the
first. Tests: 21:00 in `America/Sao_Paulo`, `Europe/Oslo` across both DST changes, `Asia/Kolkata`
(a half-hour offset), a week opened at 20:00 (the deadline is the next day, the 6-hour rule), at
14:59 and 15:00, and a time zone the runtime does not know (rejected at creation). The owner's zone
is read from `Intl.DateTimeFormat().resolvedOptions().timeZone` in the browser and validated on the
server.

**Alternatives considered.** _A date library (`date-fns-tz`, Luxon)_: a new dependency for 40 lines.
_The `Temporal` API_: not available in Node 24 without a flag.

## R12. Actions and pages that assume one human

**Decision.** `playerAction` gets `soloOnly: true`; when the verified player is in a league world it
answers `not_allowed` ("Não disponível em uma liga com amigos."). It is set on the actions that
change a world assuming one coach or advance the week (20 by name today; the task that sets them
opens each file and drops a name that is not a `playerAction`): `advanceWeek`, `resetSeason`,
`startNextSeason`, `createSeason`, `generatePlayoffs`, `acceptJobOffer`, `answerEmployedOffer`,
`answerPress`, `makeOffer`, `proposeTrade`, `answerTradeProposal`, `offerRenewal`, `makeDraftPick`,
`passPick`, `autoPick`, `simDraft`, `watchRound`, `watchRoundToEnd`, `revealWatchedRound`,
`watchTick`. `leagueActionPolicy.ts` lists **every** `playerAction` file as `solo`, `league` or
`account` (not about a world), and a scan test fails when a new one is in no list. Pages for Job,
Market, Renewals, Draft, Fired and Job offer use `requireSoloPlayer`, which sends a league member to
the Central. The career bar hides the four tabs.

**Why not default-deny.** An allow-list would touch about 50 files (profile, groups, ideas and the
live game's actions all need `league`); the manifest and its scan give the same safety against a new
action without touching them.

## R13. Realtime (P2): what is planned now

**Decision (not built in this pull request).** A private broadcast channel `league:<league id>`.
The server is the only sender, through Realtime's REST broadcast with the service key, after the
change commits (FR-029); the browser subscribes with the member's session. Authorization is an RLS
policy on `realtime.messages` for `authenticated` and `select`, whose check calls a `security
definer` function `is_league_member(topic text)` that reads `league_seats`, so the league tables
keep RLS on and no policy (FR-030). A message carries `{ "type": "changed" }` and nothing else.
The migration that holds the policy must test for the `realtime` schema (`do $$ ... if exists
(select 1 from pg_namespace where nspname = 'realtime')`), because PGlite has none.

**Why it fits P1.** Every P1 state change already goes through one function per change
(`setReady`, `takeClub`, `closeLeagueWeek`, `releaseLeagueSeat`), so P2 adds one `announceLeagueChange`
call after each commit and one client hook; no rule changes.

**Risk named by the spec.** If Realtime Authorization cannot authorize by this membership on the
project's plan, P2 stops and reports before building (no public channel). Not checkable from here
without the project's settings.

## R14. The human game (P3): what P1 leaves for it

P1 keeps `games`, `live_games` and the snap number unchanged. P3 adds a table for the pending call
of each side and changes `playSnap` to accept a call for the side with the ball only, with a
60-second `auto`. P1's two guards (R7) are exactly the places P3 replaces: `teamGame`'s refusal and
the kickoff's `skipTeamIds`.

## R15. Analytics

Five new events (`league_created`, `league_club_taken`, `league_started`, `league_ready_set`,
`league_week_closed`), one optional property on two existing ones (`league` on `group_created`,
`group_joined`), one feature (`friends_league`). Server-side only; the week's close event is sent by
the request that won the claim, with its player (`captureServerEvent(person)`); a close by the cron
has no player, so it uses the league owner's account, as the spec says. No property holds a name, an
email or the league's name. Details in `contracts/events.md`.

## R16. What is not planned

The offseason (story 9), trades between humans, chat, spectators, notifications and leagues over 20
humans are out of scope as in the spec. The AI's weekly market for the AI clubs in a league (Q4) is a
follow-up. A way to change club (Q6) is not offered.
