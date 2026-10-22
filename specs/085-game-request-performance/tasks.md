# Tasks: The Live Game Keeps Pace for Many Players at Once

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/prefetch.md](./contracts/prefetch.md),
[quickstart.md](./quickstart.md)

**Tests**: required (constitution II). Every server change keeps the seeded plays of a whole game
equal to before (FR-009); every fix is shown failing without it.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 [P] Record RED-11's T035 in `specs/011-career-per-user/tasks.md`: OpenQodex review
      `20261022-025523-d1883d785f93` with no findings, PR #50 with `local-ci` green on 5545d4cb,
      merged as baa74b17 on 2026-10-22 11:46 UTC and deployed by the owner (website-qr9770vgx),
      `/finish-issue RED-11` done.
- [x] T002 The load test in `scripts/liveGameLoad/` (research D9): the delay hop (`delayHop.ts`),
      the run (`liveGameLoad.ts`: N careers, kickoff and every snap at once, each on its own
      connection with the site's options, Sim to End once; p50/p95/max per snap and kickoff, errors,
      deadlocks) and a root script `yarn load:live`. It refuses any database but the spare stack's
      ports.
- [x] T003 Run it before the changes with N = 1, 5, 20 at 5 ms each way and record the numbers here
      (SC-003, the "before").
  - 2026-10-22, before, the deployed connection (postgres.js, `prepare: false`, `max: 1`,
    `max_pipeline: 0`), each game on its own connection, 5 ms each way, 40 snaps per game, 0 errors
    and 0 deadlocks in every run:

    | Games | Snap p50 | Snap p95 | Snap max | Kickoff p50 |
    | ----- | -------- | -------- | -------- | ----------- |
    | 1     | 1.07 s   | 1.57 s   | 1.61 s   | 10.2 s      |
    | 5     | 1.28 s   | 3.47 s   | 4.99 s   | 10.8 s      |
    | 20    | 2.12 s   | 5.22 s   | 7.37 s   | 36.3 s      |

    Sim to End of one game: 229 s (Vercel stops a function at 300 s). The run was the scratchpad
    version of T002's script; the committed one comes with T005, since it opens connections the way
    the site does.

- [x] T004 [P] A seeded-game fixture test in `packages/league/src/services/backgroundGameSimulation/`
      that plays a whole live game (kickoff, every snap, the week's other games revealed) on PGlite
      and records its plays, scores and finals; it is the FR-009 baseline every later server task
      keeps green.

## Phase 2: Foundational - the connection (blocks everything)

- [x] T005 The site's pooler connection through node-postgres (research D2, D3, D7):
      `packages/website/game/server/db/poolerDatabase.ts` (a `pg.Pool` of up to 5, Drizzle
      `node-postgres`, `attachDatabasePool`, an `error` listener that logs and drops the client),
      used by `database.ts`; `pg` 8.23.1, `@types/pg` 8.23.1 and `@vercel/functions` 3.9.11 added to
      the website. `database.test.ts`: the options, and with the silent-Postgres stand-in one query
      in flight per connection, a transaction, and a dropped connection that fails one query while
      the next one works.
- [x] T006 Through the spare stack's pooler: a whole live game and the franchise reads on the new
      connection (RED-84's quickstart, with pg), and the load test again; record.
  - 2026-10-22: through the spare Supavisor, `yarn load:live 1 5` on the pg pool (pool of 5):
    kickoff, 40 snaps and a Sim to End with their transactions, 0 errors; snap p50 525 ms (before
    1.07 s), p95 2.0 s, kickoff 6.3 s (before 10.2 s), Sim to End 64.4 s (before 229 s). The
    machine's load average was about 40 from other work, which inflates the tail. Without the pool's
    `error` listener, `database.test.ts`'s dropped-connection test fails with an unhandled
    "Connection terminated unexpectedly", the class of error that ended the process.

## Phase 3: User Story 1 - The game at fast plays at fast (P1) MVP

- [x] T007 [US1] The other games' scores in one statement in
      `packages/league/src/services/backgroundGameSimulation/revealWeekGames/` (research D4); T004
      green; a test that a reveal of 15 games makes one score update.
- [x] T008 [US1] The rosters saved with the live game: `live_games.rosters` (schema in
      `packages/database/src/schema/liveGames.ts`, migration `<timestamp>_live_game_rosters.sql`),
      written at the opening kickoff, read with the situation, the worker rebuilt from them; a game
      without saved rosters still loads them (`liveGameStore/`, the facade's worker loading). T004
      green; tests: the snap's query count drops, a status changed mid-game applies from the next
      game.
- [x] T009 [US1] The action's checks: the user and the career in one query
      (`game/server/session/verifyPlayer.ts`), `currentWeekGame` asks for the first unfinished week
      (`game/server/actions/games/currentWeekGame.ts`). Tests as today's plus the query count.
- [x] T010 [US1] Sim to End in one transaction (`finishLiveGame`, research D5): the worker loaded
      once, the remaining plays run with their seeds, the plays and the final saved in batches, the
      week revealed to the end once. T004's plays equal; a test of the query count.
- [x] T011 [US1] The kickoff loads every team of the week's rosters at once
      (`decideWeekGames/`); T004 green.
- [x] T012 [US1] The screen asks for the next computer-called snap during the replay
      (`packages/website/game/lib/gamePlay/useGameEngine.ts`, [contracts/prefetch.md](./contracts/prefetch.md)):
      tests with fake timers for the order, the held answer, no request ahead of a 4th down, a
      pause or the end, and a failure shown after the replay.
- [x] T013 [US1] Load test after US1 with N = 1 (record); a whole game at fast in the running game
      (quickstart §4, SC-001).
  - 2026-10-22, the running game (the owner's dev server from this worktree, local database with
    `20261022142737_live_game_rosters` applied by `supabase migration up --local`), in the owner's
    Chrome so they could watch: a whole Bengals–Texans game at fast to a 21–15 final, 136 game
    requests in 308 s. Gap between snap requests: median 1,750 ms (fast's routine pause),
    90th percentile 4.5 s (highlights); server time in the dev server p50 227 ms, p95 1.3 s, 21 of
    136 over 500 ms, one at 7.0 s. Continue to Next Week then moved the career to week 2 and left no
    play or decided play of the week's other games.

## Phase 4: User Story 2 - Many players at once (P1)

- [x] T014 [US2] Load test with N = 5 and 20 (record), the pool size of 1, 5 and 10 compared;
      choose the size (research D3) after checking the free plan's pooler limits.
- [x] T015 [US2] The week's other games inside the snap vs read apart (FR-010, research D8): the
      reveal's share of a snap's time from the load test, recorded with the decision.
  - 2026-10-22, after T007–T012, `yarn load:live N 5 5` (pg pool of 5, 5 ms each way, 40 snaps
    per game, 0 errors and 0 deadlocks in every run):

    | Games | Snap p50 | Snap p95 | Snap max | Kickoff p50 | Sim to End |
    | ----- | -------- | -------- | -------- | ----------- | ---------- |
    | 1     | 212 ms   | 226 ms   | 241 ms   | 0.9 s       | 4.0 s      |
    | 5     | 196 ms   | 228 ms   | 243 ms   | 1.9 s       | 3.7 s      |
    | 20    | 240 ms   | 306 ms   | 354 ms   | 5.9 s       | 3.9 s      |

    Against before (1.57 s / 3.47 s / 5.22 s p95, kickoff 10–36 s, Sim to End 229 s): FR-002's
    300 ms (1) and 500 ms (20) and FR-004's 10 s hold. FR-003's 1.5 s holds for one kickoff; five or
    twenty kickoffs at the same second take 1.9 s and 5.9 s because each kickoff plays the week's
    15 other games on the CPU and the load test runs every "instance" in one Node process, so they
    queue for one core; in production each instance has its own. 20 games with a pool of 1: p95
    1.65 s; of 10: 857 ms; of 5: 306–377 ms over two runs. Pool of 5 kept (research D3).

  - T015: a snap is now 13 statements plus begin and commit (37 before); the week's other games
    take 6 of them (their decided plays read, their plays saved, marked revealed, their scores in
    one statement, the scoreboard's two reads). Reading them apart every few seconds would still
    need someone to reveal and save them, so they stay in the snap (FR-010). The locked read no
    longer brings back the saved rosters (about 60 KB per snap).

## Phase 5: User Story 3 - A dropped connection fails one request (P2)

- [x] T016 [US3] The connection drop in the running stack (quickstart §3): a socket cut mid-snap,
      the process alive, the next snap plays (SC-005).
  - 2026-10-22, through the spare Supavisor behind the delay hop, one career's live game: the hop
    cut 40 ms into a snap. The first run ended the process with an unhandled "Connection terminated
    unexpectedly" emitted by a pg client a transaction held: the pool's `error` event only covers
    idle clients. Each client now gets the listener when the pool connects it, with a
    `database.test.ts` case (a transaction whose connection drops between two queries) that fails
    with the same unhandled error without it. Run again: the snap failed with that error, the
    process stayed up, and the next snap was answered.

## Phase 6: Production timing and delivery

- [x] T017 FR-006: `playerAction` logs `[game-action]` lines (action, ms, queries, outcome) with a
      request query counter (`game/server/telemetry/`, a Drizzle logger over `AsyncLocalStorage`).
      Tests for the line and the count.
- [ ] T018 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier
--check .`; OpenQodex; push and PR `RED-85: ...`; `yarn ci:local`.
- [ ] T019 After the owner's deploy: the session with people (quickstart §5), read from the logs,
      recorded here (SC-004).

## Dependencies

T001 any time; T002 → T003; T004 before T007–T011; T005 → T006 → US1; T007–T011 in any order, each
keeping T004 green; T012 independent of the server tasks; T013 after T007–T012; T014–T015 after
T013; T016 after T005; T017 any time after T005; T018 last before the PR; T019 after the deploy.

## Implementation strategy

Measure (T002–T003), change the driver first and measure again (T005–T006): it halves every round
trip on its own. Then the snap's queries and the prefetch (US1), the load with 20 (US2), the drop
(US3), the timing lines, the PR, and the real session.
