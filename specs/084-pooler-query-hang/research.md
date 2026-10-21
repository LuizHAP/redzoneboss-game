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
