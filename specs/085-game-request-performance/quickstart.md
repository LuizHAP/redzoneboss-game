# Quickstart: Checking the Game's Pace

`yarn test` covers the seeded plays before and after, the batched writes, the saved rosters, the
connection drop and the prefetch's rules. These checks need the real pooler, the running game or
production.

## 1. The spare Supabase with the pooler

As in `specs/084-pooler-query-hang/quickstart.md` §1: project `endzone-pooler-test`, ports 584xx,
pooler `postgres.pooler-dev` on 58429. Never the owner's stack (544xx) or `yarn ci:local`'s.

## 2. The load test (FR-005, SC-002, SC-003)

`scripts/liveGameLoad` starts the delay hop in front of the pooler (5 ms each way unless told
otherwise), starts N careers, kicks off and plays their week-1 games at once, each on its own pool
with the site's options, and prints per snap and per kickoff p50, p95, maximum, errors and
deadlocks, then one Sim to End's time. Run with N = 1, 5, 20 before the changes and after; record
both in tasks.md. Expected after: snap p95 ≤ 300 ms (1) and ≤ 500 ms (20), kickoff ≤ 1.5 s, Sim to
End ≤ 10 s, 0 errors, 0 deadlocks.

## 3. A dropped connection (FR-008, SC-005)

With a game on the hop, cut its socket mid-snap: that snap fails, the process keeps running, the
next snap plays.

## 4. Fast in the running game (SC-001)

The owner's dev server from the worktree, local database, a whole game at fast: the gaps between
routine replays match the pause within 10%, recorded from the page's own timing.

## 5. Production with people (FR-006, SC-004)

After the deploy, the owner and invited people play at once; then
`vercel logs --environment production --json` filtered on `[game-action]` gives each action's time
and queries. Compare the time per query with the hop's 5 ms each way, and the snap p95 with the load
test's.

## Result

Recorded in tasks.md.
