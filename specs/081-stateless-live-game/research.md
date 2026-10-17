# Research: The Game Without State in the Server's Memory

Facts read at main `3ce3ac63` on 2026-10-16 (the two surveys in the spec's Clarifications). Each
decision says what was chosen, why, and what was set aside. Paths are under
`packages/backend/src/` unless stated; "the facade" is
`services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`.

## D1. Decide in memory, persist once per snap

- **Decision**: a snap runs in three steps:
  1. **load**, outside any transaction: the game row, the two rosters, names and ratings (what
     `loadPlayersForWorker` reads today, facade:1585-1667);
  2. **decide**, inside one transaction that first locks the game's saved situation
     (`select … for update` on its `live_games` row): rebuild the worker from the saved situation,
     check the snap number (D3), run today's play code with every database write redirected into a
     write sink instead of the database;
  3. **persist**, in the same transaction through `tx`: the sink's `plays` rows, the game row, the
     new situation and the snap's answer; `finalizeInTransaction` when the game ended.
- **Rationale**: the play code (`playLivePlay`, facade:458-626, and what it calls) interleaves its
  writes with the play logic in four places: `savePlayToDatabase` (1353), the kickoff insert (667),
  the two-point insert (1256) and `updateGameInDatabase` (1396), plus `completeGame` (1421). A sink
  that records those calls changes them in one place each and leaves the football logic untouched.
  Writing everything through `tx` at the end makes the snap all or nothing (spec FR-001), and keeps
  PGlite's single connection from deadlocking inside the transaction (memory: postgres test traps).
- **Alternatives considered**: rewriting the play code as a pure state machine (the right end state,
  but a rewrite of about 1,600 lines of football rules for no player-visible change); passing `tx`
  into every write site (still leaves writes interleaved with logic and the reads outside).

## D2. Where the situation lives: a `live_games` row per game

- **Decision**: a new table `live_games` (one row per game that kicked off): `game_id` (primary key,
  references `games`), `snap` (the number of game-changing requests made: the kickoff and every
  snap), `situation` (jsonb: every worker field that changes during a game, data-model), `answer`
  (jsonb: the last request's answer, for the retry of D3), `updated_at`. RLS on, no policies (only
  the server writes it), like the other game tables.
- **Rationale**: `games` keeps what other screens read (score, quarter, clock, status); the
  situation's shape follows the engine and changes with it, which a jsonb column absorbs without a
  migration per field. The game conditions (weather, `sharedModifiers`) drawn at kickoff are saved in
  the situation, so they never depend on a generator's position again.
- **Alternatives considered**: columns on `games` (a migration per engine field, and a row every
  screen reads grows with engine internals); rebuilding from `plays` (they hold the situation before
  each snap, not after it, and miss timeouts, overtime and the second-half receiver).

## D3. One request, one number

- **Decision**: every request that changes a game (kickoff, play, each step of Sim to End) names
  `snap`, the number of the change it asks for, which is the saved `live_games.snap`. Under the
  lock: equal → make it, save `snap + 1` and the answer; one less → return the saved answer (a
  retry); anything else → 409 with the current number and nothing played. Every answer carries
  `nextSnap`. A game with no `live_games` row is at snap 0, which only the kickoff (or a play that
  kicks off first, as today) may take.
- **Rationale**: replaces `gameLock.ts` and `inFlightPlays.ts` with the database lock every process
  shares, makes the client's 15-second retry safe, and stops two tabs or a double tap from playing
  twice (RED-63). Keeping only the last answer is enough: the client never retries further back.
- **Alternatives considered**: an idempotency key per request (the snap number already is one, and
  it also orders requests); advisory locks (`pg_advisory_xact_lock` works with the transaction
  pooler too, but the row lock sits on the row the snap reads and writes anyway).

## D4. Randomness from the seed and the snap number

- **Decision**: a request numbered `n` draws from `RandomGenerator(seedOf(gameId, n))`, where
  `seedOf` hashes the game id and `n` with the FNV hash used today (`seedFromGameId`, kept once
  instead of twice: `liveGameWorkerFactory.ts:12` and `workerUtils.ts:9`). The play generator is
  built per request from that generator, so its four salted sub-streams (`playGenerator.ts:200-246`)
  restart with it. The kickoff's conditions roll is saved (D2), not redrawn.
- **Rationale**: no generator position to save; a game replays from its seed and its decisions,
  across restarts and processes (constitution IV, spec FR-005, SC-001).
- **Consequence**: plays differ from today's sequences once. No test pins a live sequence (survey);
  tests that spy on `worker.rng` keep working because the worker still owns `rng` during a request.
- **No fallback to `Math.random`**: when the shared rosters cannot load, the request fails (500,
  the client pauses with "Try again") instead of playing the legacy unseeded rules
  (facade:1664-1666 catches and logs today).

## D5. The week's other games are decided once, at the player's kickoff

- **Decision**: the player's opening kickoff (or the first play, when it kicks off) also decides the
  week's other scheduled games: each is played to its end, in memory, by the same background play
  code (`playBackgroundPlay`, facade:313-409) with a sink, seeded by `seedOf(gameId, n)` per play, and
  its plays are saved to a new table `decided_plays` (game id, order, the `plays` row it will become,
  its start on the game clock in elapsed seconds, the score after it and its highlight). Each
  decided game goes `in_progress` in the kickoff's transaction (refined in T017: left `scheduled`,
  the Central's instant simulation would play it a second time), and its row follows its reveal.
- **Reveal**: every answer of the player's game reveals, for each decided game, the plays that
  started before the live game's elapsed time (at most one play past it, as today's sync does,
  `syncBackgroundGames.ts:25-31`): their rows go into `plays`, the game row takes the score, quarter,
  clock and status of the last revealed play, and a game revealed to its end is finalized
  (`finalizeInTransaction`). At the live game's end everything is revealed. The week's scoreboard in
  the answer is read from those rows (score, quarter, clock, status, last description and highlight).
- **Rationale**: decided once and never replayed (FR-011); nothing in memory; a snap does no engine
  work and loads no rosters for the other 15 games; the standings still see a game only when it ends
  on the screen's clock (FR-013). Using the background play code, not the instant path, keeps one
  drive and clock machine (the instant path seeds from `Date.now()`, saves only scoring plays and
  runs another state machine, survey).
- **To measure** (FR-014): the time to decide 15 games at kickoff. If it does not fit comfortably in
  a request (well under 10 s on the local stack), each game is decided on the first reveal that needs
  it instead.
- **Alternatives considered**: keeping today's lazy sync with each background game's situation saved
  like the live game's (works, but each snap runs 15 games and, on a cold server, loads 30 rosters);
  revealing from a jsonb array per game (each snap would read every game's whole play list).

## D6. Opening a game reads it; the reset goes

- **Decision**: a new read, `GET /api/simulation/game/:gameId/state`, answers the saved situation,
  the plays so far, `nextSnap` and the week's scoreboard at the live clock (the same shape as a play
  answer's `gameState` and `week`). The client's `loadGameInitialization`
  (`website/game/lib/gamePlay/engineActions.ts:110-121`) uses it for an in-progress game instead of
  posting the reset. `POST /api/schedule/game/:gameId/reset`, `restartGame.ts` and the client call
  are removed (RED-71's cause, RED-36).
- **A game in progress without a `live_games` row** (left from before this change): its plays and
  box score are cleared and it starts from kickoff, once, as today's reset does (spec edge case).

## D7. Advancing the week reveals first

- **Decision**: `POST /api/schedule/advance-week` reveals every decided game of the week to its end
  before its checks (they finish and are finalized once). `accelerate-background-simulation` and the
  client's `finishBackgroundGames` step go; the Central's flow keeps instant-simulating the games
  nobody opened, then advances (`advanceWeekFlow.ts:40-80`).
- **Removed with their callers**: `start-`, `stop-`, `pause-`, `resume-background-simulation`,
  `simulate-background`, `live-status*`, `WorkerOrchestrationService`, `InFlightPlays`, the in-memory
  `LiveGameService` map, `TimeManagementService`, `replayOrphanedGames.ts`,
  `syncBackgroundGames.ts`. The client stops starting and pausing the week on page load
  (`useGameEngine.ts:226-255`).
- **Rationale**: those exist only to drive timers or to recover from losing them.

## D8. Tests

- **Decision**: the suites that reach into the in-memory workers (at least 13, survey) read the saved
  situation and rows instead, through a test helper. New tests, each shown failing without its
  change: the snap made once under two concurrent requests and under a retry; the stale number
  refused; a whole game replayed with the memory dropped every tenth snap equal to one without
  drops (SC-001); two facade instances alternating snaps (SC-005); a reopened game continuing; the
  week's scoreboard the same after a drop; each decided game counted once after the advance.
- **Dropping the memory in a test** is building a new facade: with nothing kept between requests,
  a new instance is what a restart or another process is.

## D9. Measuring (FR-014)

- **Decision**: a timing script plays a whole game against the local stack the way the client does
  and records each request's time; another times the week's decision at kickoff. Results go into the
  spec's Clarifications and the tasks' **Done** notes, with SC-006's 1-second 95th percentile as the
  bar.
