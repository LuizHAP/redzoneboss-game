# Research: The Live Game Keeps Pace for Many Players at Once

Measured on 2026-10-22 at baa74b17, through Supavisor 2.9.12 on a spare local Supabase (ports
584xx, user `postgres.pooler-dev`) with the production connection options read from
`game/server/db/database.ts`, and a TCP hop in front of the pooler that holds every packet for a set
time each way (`setNoDelay` on both sockets; without it Nagle's algorithm added its own stalls).

## D1. Where a snap's time goes

One snap through the live facade, as the site calls it (the action's own checks come on top):

| Part                             | Queries | Notes                                                                                                                                                                                                                                                               |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Worker rebuilt from the database | 10      | game, its season's career, both rosters twice (worker lists and engine rosters), both teams, abbreviations, the saved snap                                                                                                                                          |
| Transaction                      | 27      | begin, the game's row lock, the saved situation, the play, the game row, then the week's other games: decided plays read, their plays inserted, marked revealed, **one `update games` per other game (15)**, the situation saved, the week's scoreboard (2), commit |
| The action's checks              | ~5      | the flag (cached 15 s), the user and the career, `currentWeekGame` reading the season's 256 games                                                                                                                                                                   |

37 queries, 35 of them with parameters. Counting packets at the hop: 70 client sends and 140 turns
of direction per snap, two round trips per query.

| Delay each way | Snap p50 | Snap p95 | Kickoff (165 queries) |
| -------------- | -------- | -------- | --------------------- |
| 0 ms           | 25 ms    | 30 ms    | 0.4 s                 |
| 2 ms           | 381 ms   | 428 ms   | 2.2 s                 |
| 5 ms           | 891 ms   | 943 ms   | 4.5 s                 |
| 10 ms          | 1.6 s    | 1.7 s    | 8.1 s                 |

Sim to End plays the snap path once per play (up to 600): about 150 snaps of this cost, 2 minutes
at 5 ms.

## D2. Two round trips per query: the driver, not the pooler

postgres.js sends a query with parameters that is not a prepared statement of its connection as
Parse + Describe + Flush, waits for the parameter types, then Bind + Execute + Sync
(`connection.js`: `describeFirst = onlyDescribe || (parameters.length && !prepared)`). With
`prepare: false`, which the transaction pooler needs, every such query is two round trips.

Tried `prepare: true` through the same Supavisor: the same time (885 ms at 5 ms) and still two client
sends per query: a prepared statement does not follow the client across the pooler's server
connections, and postgres.js prepares again.

node-postgres (`pg` 8.23.1) sends Parse + Bind + Execute + Sync together for an unnamed statement,
with the parameters' types left to the server. Measured at the hop, 5 ms each way, the same query:

| Driver                             | Per query | Round trips |
| ---------------------------------- | --------- | ----------- |
| postgres.js, `prepare: false`      | 24.4 ms   | 2.0         |
| pg                                 | 13.6 ms   | 1.0         |
| pg, `begin` + 2 queries + `commit` | 49.8 ms   | 4.0         |

**Decision**: the site's database connection moves to node-postgres (`drizzle-orm/node-postgres`, a
`pg.Pool`), with Vercel's `attachDatabasePool` (`@vercel/functions`) so a suspended Fluid instance
closes its idle connections, and an `error` listener on the pool (D7). pg runs one query at a time
per client, so RED-84's one-query-in-flight rule holds without the postgres.js patch. The Express
(local only) and its scripts keep postgres.js and `createDatabase`; the site gets its own pooler
connection factory.

**Rationale**: half the round trips of every query, everywhere in the site, with no change to the
queries; Drizzle's API and the `Database` type are the same for both drivers (`PgDatabase`), and no
site or league code reads a raw `execute` result's shape.

**Alternatives considered**: patching postgres.js further to skip the description (it uses the
types to serialize values: a second patch on a library we already patch once); a direct
connection to Postgres (needs IPv6 or the paid IPv4 add-on, and every instance holds a real
connection); the session pooler (one server connection per client for its whole life, the free
plan's pool runs out).

## D3. Connections per instance

Today `max: 1`: every request that reaches the same Fluid instance waits for one connection, so 20
players sharing an instance or two queue behind each other. Supavisor multiplexes client connections
onto its server pool, so client connections are cheap for it.

**Decision**: a pool of up to 5 connections per instance, measured in the load test (D9) against 1
and 10. The free plan's Supavisor limits (client connections per pooler, server pool size) are
checked in the dashboard before choosing the number.

## D4. Fewer queries per snap

- **The week's other games' scores**: the 15 single-row `update games` become one statement over a
  list of values (`update ... from (values ...)`). −14.
- **The worker's rosters**: both teams' rosters, abbreviations and the engine's roster objects are
  saved once, at the opening kickoff, with the live game (a new nullable `rosters` column of
  `live_games`), and read with the situation. A game in progress from before the change (no saved
  rosters) still rebuilds them as today. −8. This also fixes the rosters for the game, as an NFL
  team's inactives are set before kickoff: a status changed on the roster screen mid-game applies
  from the next game (today it would change plays mid-game).
- **The saved snap read before the transaction** and the season's career lookup fold into the reads
  above. −2.
- **The action's checks**: the user and the career in one query; `currentWeekGame` asks the
  database for the season's first unfinished week instead of reading all 256 games. −2.

From ~42 queries (with the action) at two round trips each, to about 16 at one: about 16 round trips
per snap instead of ~84.

## D5. Sim to End and the kickoff

- **Sim to End** (`finishLiveGame`) rebuilds the worker and runs a transaction per play. It becomes
  one transaction: the worker loaded once, every remaining play run in memory with the same seeds
  (each snap's seed comes from the game and the snap number, RED-81), the plays and the final saved
  in batches, and the week's other games revealed to the end once.
- **The kickoff** decides the week's 15 other games with 7 queries each (165 in all). The rosters of
  every team of the week load in two queries and the decided plays insert in batches, as they do
  now. Target: within FR-003's 1.5 s at 5 ms.

## D6. The screen asks for the next snap during the replay

`useGameEngine.scheduleNextPlay` waits `getPlayDelay(speed) + replayPause(...)` after an answer
before sending the next snap, so the cadence is the pause plus the whole server time.

**Decision**: when an answer arrives and the next call is the computer's (not paused, not awaiting
a 4th-down decision, not game over, the same speed), the screen sends the next snap at once and
keeps its answer until the current replay and pause end, then shows it. The snap number (RED-81)
keeps one tab from playing twice; a pause or a decision while a request is out holds its answer
until play resumes. Nothing is ever shown that the server has not decided.

## D7. A dropped connection ends the process

A pg pool emits `error` when an idle client's connection drops; with no listener Node treats it as
an unhandled error and the function process ends, taking every request on that instance. The
ECONNRESET of the issue was the same class with postgres.js.

**Decision**: the pool's `error` event is handled (logged, the client discarded), and a query that
fails on a dropped connection rejects, so the action answers `failed` and the screen retries. A
test drops the connection under a pool (the hop of D9 can cut a socket) and checks the next query
works.

## D8. The week's other games: inside the snap, batched

The issue proposed reading the other games every ~5 s apart from the snaps. Their reveal is also
their write (plays saved, scores, finals), so a separate read still needs someone to reveal, and the
snap is already the one request each player makes. After D4 the reveal costs about 5 queries per
snap.

**Decision**: keep the reveal and the scoreboard inside the snap, batched; compare by the load
test's numbers (FR-010) and record them.

## D9. The load test

A script in the repository plays N live games at once (N = 1, 5, 20) through the pooler behind the
delay hop, each game on its own connection pool as a separate function instance would be, with the
site's connection options, and prints p50, p95 and maximum per snap and per kickoff, the Sim to End
time, errors and deadlocks. It runs against the spare Supabase only (never the owner's 544xx stack
or the real project) and is documented in quickstart.md. Runs before and after are recorded in
tasks.md (SC-003).

## D10. Timing in production

Each game action (`playerAction`) logs one line when it answers: the action's name, its time, its
query count and its outcome (`ok`, the refusal, or `failed`). The query count comes from a Drizzle
logger that counts into the request's own store (`AsyncLocalStorage`). Vercel keeps function logs,
and `vercel logs --environment production --json` reads them. The owner's session with invited
people is read from these lines (SC-004), and the time per query in production tells the real
network delay to compare with the hop's.
