# Research: Game Reads That Never Answer Behind the Supabase Pooler

## D1. The cause: a parameterless query pipelined through Supavisor's transaction mode

postgres.js 3.4.9 (`node_modules/postgres/src/connection.js`, `execute` and `build`) decides after
writing a query whether the next one may go out before an answer:

```js
return write(toBuffer(q)) && !q.describeFirst && !q.cursorFn && sent.length < max_pipeline && ...
```

- A query with parameters and no prepared statement has `describeFirst` set (Parse, Describe,
  Flush), so the connection waits for its answer before the next one.
- A query without parameters (`listFranchises`: every team, ordered, no `where`) goes out as a
  simple `Query` or an unnamed Parse/Bind/Execute/Sync, and the next queued query is written right
  behind it on the same socket.

Supavisor 2.9.12 in transaction mode never answers that pipeline: the client waits forever, which
is the 300 s Vercel timeouts with no Postgres log. A local Supabase with `[db.pooler] enabled =
true` (ports 584xx, user `postgres.pooler-dev`) reproduced it with the franchise screen's reads:

| Connection options                    | Through the pooler                     |
| ------------------------------------- | -------------------------------------- |
| production (`prepare: false, max: 1`) | hangs on the first round of 3 reads    |
| same, direct to Postgres              | 20 rounds in 0–2 ms                    |
| `max: 3`, 6 reads at once             | hangs                                  |
| `max_pipeline: 1`                     | hangs (two queries still in flight)    |
| `max_pipeline: 0`                     | 30 rounds of 3, 10 and mixed reads, ok |

## D2. The fix: `max_pipeline: 0`

`sent.length < max_pipeline` is checked against the queries already waiting behind the active one,
so `max_pipeline: 1` still lets one query sit behind the active one: two in flight. `0` stops the
connection from writing a query until the previous one answered.

Rejected:

- **More connections (`max`)**: only helps while a page's reads at once stay under `max`; the
  pool of the free plan is small, and every Fluid instance would hold more of it.
- **Parameters on every query**: a rule the code cannot keep (Drizzle writes the SQL), and the next
  parameterless query would hang again.
- **Session pooler (5432 on the pooler host)**: one server connection held per client for the
  whole session; the free plan's pool would run out with a few instances.

Cost: each query waits for the previous one on the same connection, a few milliseconds per extra
read on a page with the database next to the functions (cle1 and us-east-2).

## D3. The test: a Postgres stand-in that stops answering

`yarn test` runs without Docker (constitution, Local Supabase), so the pooler itself cannot be in
the suite. The test runs a small TCP server that speaks enough of the Postgres protocol to let
postgres.js connect and run a first query (AuthenticationOk, ReadyForQuery, and empty answers to
Parse, Describe, Bind, Execute, Sync and Query). Then it stops answering, as Supavisor does, and
the test makes the franchise screen's three reads at once through the game's real connection
(`getDatabase()` with the real `createDatabase`). It counts the queries the server received
without having answered any:

- options before the fix: 2 (the failure condition);
- with `max_pipeline: 0`: 1.

Checked with a prototype before writing the plan. The test asserts the wire behavior that hung
production, not an option value, so a later change that brings pipelining back by another route
(a new library version, a new option) fails it too.

## D4. Checked once against a real pooler

The quickstart repeats D1's experiment with the game's options from `database.ts`, on the spare
Supabase stack with the pooler on (never the owner's 544xx stack), before the PR is opened (FR-005).

## D5. `max_pipeline: 0` broke every transaction (found in production, 2026-10-21)

With PR #48 deployed, the franchise screen answered, and every live snap failed:
`[playerAction] The change failed: TypeError: Cannot set properties of undefined (setting
'onclose')` in `begin`, then an unhandled `Cannot read properties of undefined (reading 'queue')`
that ended the function. postgres.js reserves a transaction's connection in the query's
`onexecute`, and `execute` only calls it at the end of the same `&&` chain that decides whether to
pipeline:

```js
return (
  write(toBuffer(q)) &&
  !q.describeFirst &&
  !q.cursorFn &&
  sent.length < max_pipeline &&
  (!q.options.onexecute || q.options.onexecute(connection))
);
```

With `max_pipeline: 0`, `sent.length < 0` is always false, so `begin` never gets its connection.
3.4.9 is the latest release, so the fix is a Yarn patch (`.yarn/patches/postgres-npm-3.4.9-*.patch`)
of the three builds (`src`, `cjs/src`, `cf/src`): decide whether to pipeline first, then always call
`onexecute`, and pipeline only when both allow it. With the default `max_pipeline` the behavior is
the same as before, since `onexecute` returns nothing and stops pipelining either way.

The suite's first test covered reads only; a second test now runs a transaction on the game's real
connection against the stand-in, then checks that one query is in flight. Without the patch it fails
with both production errors.

Checked through Supavisor 2.9.12 with the patch and the options from `database.ts`: a whole live
game (kickoff, 143 snaps, each in its own transaction) and, at the same time, three connections
making the franchise screen's reads (tasks.md, T011).

Found on the way, not part of this fix: four live games of the same week played at once end in
`deadlock detected`, through the pooler and directly alike. Every player shares one season and
week (RED-11), the kickoff decides every other game of the week and each snap reveals their plays,
so two players' transactions write the same rows. That belongs to the work on performance and
concurrency before the game opens to the public.
