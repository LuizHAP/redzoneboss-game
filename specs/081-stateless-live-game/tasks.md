# Tasks: The Game Without State in the Server's Memory

**Input**: `specs/081-stateless-live-game/` (spec, plan, research D1–D9, data-model, contract,
quickstart)

**Tests**: required (constitution II, spec FR-015). Write the test first, show it failing, then the
change; record the failure in the **Done** note.

Run everything from the worktree `.worktrees/red-81`. Never start the dev servers; the running game is
checked only with the owner's ok, on the stack the owner runs from this worktree. Paths are under
`packages/backend/src/` unless they start with `packages/`.

## Phase 1: Setup

- [x] T001 Record RED-18's PR #40, its CI run 38964785064, the merge 3ce3ac63 (20:52 UTC), main's run
      38965383791 (Publish site published) and the finish in
      `specs/018-backend-in-production/tasks.md` (T014), as RED-18 did for RED-78.

  **Done**: the T014 note in `specs/018-backend-in-production/tasks.md`.

---

## Phase 2: Foundational (blocks every story)

- [x] T002 The tables `live_games` and `decided_plays` (data-model) in `db/schema/liveGames.ts`,
      listed in `db/schema/schema.ts`; one migration from `yarn db:generate`; a test that the
      migrated database has both, with RLS on.

  **Done**: `db/schema/liveGames.ts` (`live_games`, `decided_plays` with the reveal index, both with RLS, cascading with their game), exported from `schema.ts`; migration `20261016211324_live_games.sql`. `db/schema/liveGames.test.ts` saves a situation and a decided play and sees both go with their game; without the migration it fails with `relation "live_games" does not exist`. The existing `rowLevelSecurity.test.ts` covers RLS on both.

- [x] T003 [P] `services/backgroundGameSimulation/snapSeed/snapSeed.ts`: `seedFromGameId` once (it is
      copied in `liveGameWorkerFactory.ts` and `workerUtils.ts` today) and `seedOf(gameId, n)`; tests:
      the same input gives the same seed, two snap numbers give different ones.

  **Done**: `snapSeed/snapSeed.ts` holds `seedFromGameId` (the two copies in `liveGameWorkerFactory.ts` and `workerUtils.ts` now import it) and `seedOf(gameId, snap)`. Its test failed on the missing module first.

- [x] T004 [P] The situation (data-model): `liveGameStore/situation.ts` with its Zod schema,
      `toSituation(worker)` and `applySituation(worker, situation)`; a test that every changing worker
      field survives the round trip, and that a row missing a field fails to parse.

  **Done**: `liveGameStore/situationSchema.ts` (Zod; nested overtime state, highlight and conditions checked as objects), `types.ts`, `situation.ts` (`toSituation`, `parseSituation`, `applySituation`). The round-trip test sets every changing worker field to a mid-overtime value and compares the rebuilt worker; a row without `playCount` fails to parse. Zod 4.3.5 added to the backend, the version shared already uses. The test failed on the missing module first.

- [x] T005 `liveGameStore/liveGameStore.ts`: `lockLiveGame(tx, gameId)` (`select … for update`, null
      when absent) and `saveLiveGame(tx, gameId, snap, situation, answer)`; tests on PGlite.

  **Done**: `liveGameStore/liveGameStore.ts`: `lockLiveGame(tx, gameId)` (`select … for update`, null without a row) and `saveLiveGame` (insert or update on the game id). Tests on PGlite: no row before kickoff; the last snap, situation and answer win. Failed on the missing module first.

- [x] T006 `snapSink/snapSink.ts`: records `plays` rows, the game row and completion, and
      `flush(tx)` writes them (finalizing through the transaction); the facade's
      `savePlayToDatabase`, kickoff insert, two-point insert, `updateGameInDatabase` and
      `completeGame` write to the worker's sink. Tests: a flush writes all of it, nothing is written
      without one.

  **Done**: `snapSink/` records an ordered list of writes (plays, the game row, completion) and `flushSnapSink(tx, sink)` writes them in that order (a finalized game is skipped by a later finalization, so the order matters); the facade's `insertPlay` (four play inserts), `updateGameInDatabase` and `completeGame(worker, score)` write to `worker.sink` when there is one. Tests: nothing is written before a flush; a flush writes plays in order, the row and the finalization; a failed transaction leaves nothing. Failed on the missing module first.

**Checkpoint**: the foundation compiles and its tests pass; the game still plays as before.

---

## Phase 3: User Story 1 - A game survives the server going away (Priority: P1)

**Goal**: every request starts from the saved situation (FR-001, FR-002, FR-005–FR-007, FR-009).

**Independent Test**: quickstart §2.

- [x] T007 [US1] Rebuild the worker per request from the game row, the situation and the rosters;
      the kickoff rolls the conditions with its seeded generator and saves them; a roster that fails
      to load fails the request instead of the `Math.random` rules (facade:1664-1666). Test: the
      failure case.

  **Done**: `loadLiveWorker` builds the worker from the game row and rosters with `loadPlayersForWorker(db, worker, { live: true })`, which no longer rolls the conditions (the first change rolls and saves them) and throws instead of falling back to the unseeded rules. `liveRosterFailure.integration.test.ts`: with the old swallow the play "resolved" instead of rejecting; now it rejects and saves nothing.

- [x] T008 [US1] The request pipeline in the facade (research D1): load, then one transaction that
      locks, rebuilds, decides with the sink and `RandomGenerator(seedOf(gameId, snap))`, flushes,
      saves the situation and the answer. Kickoff and play go through it. Tests: a whole game with a
      new facade every tenth snap equals the same game without (SC-001); no second kickoff.

  **Done**: `runLiveChange` in the facade: load, then one transaction that locks `live_games`, applies the saved situation, seeds the worker through `liveRandom(gameId, change)` (default `seedOf`; the play generator rebuilt from it), runs the change with a sink, flushes and saves the situation and the answer; a "Game is over" found at the start of a request is saved before it is thrown. `playLivePlay` and `playLiveOpeningKickoff` take the worker and return the answer; the week's sync runs after the commit (US4 moves it inside). `statelessLiveGame.integration.test.ts`: a whole game with a new facade every tenth snap equals the same game without (SC-001), and no unearned kickoff when every snap starts on a new facade; both fail when the saved situation is ignored.

- [x] T009 [US1] Sim to End plays the rest one change at a time through the pipeline; test after
      dropped memory.

  **Done**: Sim to End loops the pipeline and answers `nextSnap`; the test finishes with a new facade a game another facade started: completed, finalized (box score rows), no unearned kickoff; fails without the saved situation.

**Checkpoint**: US1 tests pass with the client still sending no snap number (the server derives it).

---

## Phase 4: User Story 2 - One snap, one play (Priority: P1)

**Goal**: FR-003, FR-004.

**Independent Test**: quickstart §3.

- [x] T010 [US2] Snap numbers under the lock (contract): equal makes it, one less returns the saved
      answer, else 409 `STALE_SNAP` with the current number; every answer carries `nextSnap`. Tests:
      100 concurrent pairs and 100 retries make one play each (SC-002); two facades alternating give
      one facade's play-by-play (SC-005).

  **Done**: the snap check in `runLiveChange` (`StaleSnapError` with the current number). `snapNumbers.integration.test.ts`: a pair at once makes one play and both answers match; a retry gets the same play; a past or future number is refused with the current one; 100 snaps asked in pairs and retried equal 100 single snaps (SC-002); two facades taking turns equal one (SC-005). With the check off, the first three fail (run one by one: the pair test leaves a request in its transaction and hangs the next test's database reset).

- [x] T011 [US2] `routes/simulation.ts`: kickoff, play and finish take `snap`, answer `nextSnap`, map
      `STALE_SNAP` to 409; route tests.

  **Done**: `routes/simulation.ts`: kickoff and play take `snap` (400 unless a whole number from 0), 409 `{ code: 'STALE_SNAP', currentSnap }`; finish answers `{ gameState, nextSnap }`; the proxy passes `snap` on. `liveSnapRoute.test.ts` (5 cases) failed before the routes took `snap`.

- [x] T012 [US2] Client (`packages/website/game/lib/gamePlay/`): `executeBackendPlay`,
      `openingKickoff` and `finishLiveGame` send the snap they expect and keep `nextSnap`; "Try again"
      re-sends the same number; a 409 reloads the game's state (T014). Tests.

  **Done**: the engine keeps the next snap in `snapRef` (a ref, not state: a snap scheduled before the next render would send the old number and get the previous play back as a retry); 0 for a game loaded for its coin toss, `null` after `resetGame`. `executeBackendPlay` sends it and returns `nextSnap` or `stale` on 409 `STALE_SNAP`; `executePlayAsync` advances the ref before the setState, keeps it after a failure ("Try again" re-sends it) and pauses on `stale` (reopening from the saved state comes with T015); the kickoff sends it and keeps `nextSnap`; Sim to End keeps `nextSnap`. New tests (`executeBackendPlay`, `executePlayAsync`, `openingKickoff`, `finishLiveGame.test.ts`, `useGameEngineSnap.test.ts`) each failed first; storing the number inside the setState updater made the before-render test send `[3, 3]`, the duplicated play. Website suite 1,401 tests green, typecheck clean.

- [x] T013 [US2] Remove the in-memory `LiveGameService` map, `gameLock.ts` and `inFlightPlays.ts`
      where nothing else needs them; move the suites that read in-memory workers to a store helper.

  **Done**: the ten suites that read or changed the in-memory live worker edit and read the saved situation (`tests/liveGameTestHelpers.ts`: `editLiveSituation`, `readLiveSituation`, `liveWorkerOf`, `useLiveRandom`, `recordLiveResolvePlay`), with no assertion loosened. Found on the way and fixed: the week's orphan replay took the player's game in progress for an orphan once the in-memory map stopped holding it (gone with the replay in T020); the reset also deleted the `live_games` row (gone with the reset in T016). With T020: `liveGameService.ts`, `gameLock/`, `inFlightPlays.ts` and their suites removed; `gameStateService.ts` too, which only fed the week's worker orchestration.

---

## Phase 5: User Story 3 - Opening a game continues it (Priority: P1)

**Goal**: FR-008.

**Independent Test**: quickstart §4 steps 3–4; the reopen tests.

- [x] T014 [US3] `GET /api/simulation/game/:gameId/state` (contract): the saved state, plays,
      `nextSnap` and the week's scoreboard; an in-progress game without a `live_games` row starts over
      once (plays and box score cleared). Tests.

  **Done**: `GET /api/simulation/game/:gameId/state` → facade `readLiveGame`: `gameState`, `nextDown`, the plays in order, the week's scoreboard and `nextSnap`; a game left `in_progress` without a `live_games` row starts over once (`liveGameStore/startOver.ts`). `routes/liveStateRoute.test.ts`: a game read after five snaps matches the fifth answer and `nextSnap` 5; a scheduled game is at 0 with no plays; a legacy in-progress game goes back to scheduled 0–0 with no plays. All three failed with 404 first.

- [x] T015 [US3] Client `loadGameInitialization` (`engineActions.ts:110-121`) reads the state for a
      game in progress instead of posting the reset, and rebuilds the play-by-play from its plays;
      tests (a reopened game shows the saved situation and continues; a finished one is unchanged).

  **Done**: `engineActions.loadGameInitialization` reads `GET /state` for a game in progress (`readLiveGame.ts`) and the engine opens it where it stands (`reopenedGameState`): situation, play-by-play rebuilt from the saved rows (`savedPlayLog.ts`, same shape as the live log), the week merged (`mergeWeek`), no ceremony, paused, `snapRef` = `nextSnap`; a game the server started over (`nextSnap` 0) takes the fresh path; a finished game is untouched. A `stale` answer now reloads the state the same way. `simulationStateOf` (`serverGameState.ts`) shared by the play and the reopening. Tests failing first: `engineActions.test.ts` (state read instead of reset), `useGameEngineReopen.test.ts` (saved situation, paused, next play sends snap 23), `executePlayAsync.test.ts` (stale reloads, snapRef 9), `savedPlayLog.test.ts`. Known gap for the owner: a reopened game's team stats on the broadcast start from zero (the page only counts the plays it ran).

- [x] T016 [US3] Remove `POST /api/schedule/game/:gameId/reset`, `services/gameReset/` and the
      client's call; their tests replaced by T014–T015's.

  **Done**: removed `POST /api/schedule/game/:gameId/reset`, its controller handler, `services/gameReset/`, `restartLiveGame.integration.test.ts`, the facade's and proxy's `forgetLiveGame`, and the facade's `LiveGameService` dependency; e2e specs no longer reset (`live-game.spec.ts`; `week-advance-guard.spec.ts` uses `/finish`); the API reminder doc line. `liveStateRoute.test.ts` gains: reading a finished game changes nothing (game, situation, plays, box score, standings, player stats); it catches a read that starts over any non-scheduled game. Backend 1,672 and website 1,407 tests green, both typechecks clean.

---

## Phase 6: User Story 4 - The week's other games without timers (Priority: P2)

**Goal**: FR-010–FR-013.

**Independent Test**: quickstart §4 steps 2 and 4; the week tests.

- [x] T017 [US4] `decideWeekGames/`: at the player's kickoff, every scheduled other game of the week
      is played to its end by the background play code with a sink and seeded per play, into
      `decided_plays` (elapsed start, score and clock after, highlight, last play); a game with
      decided plays is left alone. Tests: decided once; the same seeds give the same plays.

  **Done**: `decideWeekGames/decideWeekGames.ts` plays each scheduled other game of the week to its end in memory (`decideGame`: one sink per snap; every row a snap writes shares its elapsed start and the score, clock, highlight and last scoring team it left; the last row of the final snap is `is_final`). The facade's `weekGamePlayer` prepares a week game (`createWorker`, rosters, no unseeded fallback) and plays snap `n` seeded with `seedOf(gameId, n)`; `playBackgroundPlay` takes the worker instead of reading the orchestration map. `runLiveChange` decides when the game has no saved situation, before the transaction, and `saveDecidedPlays` writes them inside it, putting each still-scheduled game `in_progress` (data-model, refined: left `scheduled`, the Central's instant simulation would play it a second time). The branch migration was regenerated with `last_scoring_team` (`20261017021645_live_games.sql` replaces `20261016211324`). `decideWeekGames.integration.test.ts`: the kickoff decides the 15 other games once, ordinals in order with one final play each, and a retried kickoff and the next snap leave them as they were; a game no longer scheduled is left alone; the same game seed gives the same plays. They failed on the missing module first; then each with its piece reverted: no save (`expected Set{} to deeply equal Set{ …(15) }`), no `scheduled` filter (`expected [ …(155) ] to deeply equal []`), unseeded snaps (two runs of 170 and 161 plays). Measured on PGlite alone: the kickoff that decides 15 games takes about 300 ms.

- [x] T018 [US4] `revealWeekGames/`: inside each answer's transaction, reveal plays started before the
      live game's elapsed time (all at its end), update the game rows, finalize finished games once;
      the answer's `week` is read from the database. Tests: the scoreboard after a dropped memory is
      the same; never more than one play past the live clock; each game finalized once.

  **Done**: `revealWeekGames/revealWeekGames.ts` runs in `runLiveChange`'s transaction after the change: it moves the week's decided plays that started before the live game's elapsed time (`elapsedSeconds.ts`; everything once the live game is over) into `plays`, puts each game where its last revealed play left it and finalizes a game revealed to its end through the transaction. `weekScoreboard.readWeekScoreboard` reads the week's decided games from the database (score, quarter, clock, status, the last revealed highlight and scoring team); the play, kickoff (now with `week`, as the contract says), retry and `GET /state` answers use it. `revealWeekGames.integration.test.ts`: 40 snaps, each on a new facade, every other game revealed exactly up to the live clock (revealed plays started before it, hidden ones at or after it, `plays` rows equal to the revealed ones, the scoreboard on the last one) and `readLiveGame` from yet another facade answers the same week (SC-004); Sim to End completes all 15, standings count 32 decisions, two box score rows per game, no player with more than one game, nothing hidden. `weekEndsWithLiveGame`: a game whose last play starts past the live clock still ends with the live game. Each failed with its piece reverted: no reveal, a reveal 300 s ahead of the clock, the end not revealed whole (`expected 'in_progress' to be 'completed'`), no finalization. `liveClockSync` (the other games keep pace with the live clock) passes unchanged on the reveal. `liveKickoffRoute`: the kickoff answer carries the 15 games (failed first).

- [x] T019 [US4] `advance-week` reveals the week's decided games to their end before its checks;
      tests: each game counts once in standings, team and player stats; today's 409 rules hold.

  **Done**: `advanceWeek` runs `revealWeekToEnd` first: the decided games end, unless the player's game of that week is in progress (they keep following its clock, and the advance is refused as today). The worker scores it read from memory are gone. `revealWeekGames.integration.test.ts`: mid-game the advance is refused with 409 and the other games stay where they were; once the live game is over the advance ends them, counts each once (standings, box scores, player games) and moves to week 2. Failed with the reveal left out (`Cannot advance past week 1: 15 game(s) of that week are not completed.`) and with the live-game guard left out (the other games jumped to their end). `seasonIntegrity` now plays its week 1 through this path (the live game decides and reveals, the advance closes) and still checks standings, box scores and player stats.

- [x] T020 [US4] Remove the week's timers: the start, stop, pause, resume, accelerate,
      simulate-background and live-status routes, `WorkerOrchestrationService`,
      `syncBackgroundGames.ts`, `replayOrphanedGames.ts`, `TimeManagementService`,
      `simulationControl.ts` and the facade's timer methods; in the client the week start and pause
      in `useGameEngine.ts` and `finishBackgroundGames`; their suites moved or removed with reasons.

  **Done**: removed the eight routes (`start-`, `stop-`, `pause-`, `resume-`, `accelerate-background-simulation`, `simulate-background`, `live-status`, `live-status-enhanced`) and their handlers; `workerOrchestrationService.ts`, `inFlightPlays.ts`, `liveGameService.ts`, `gameStateService.ts`, `timeManagementService.ts`, `simulationControl.ts`, `syncBackgroundGames.ts`, `replayOrphanedGames.ts`, `services/gameLock/`; the facade's timer, status and instant methods (`simulateGameInstant` served only `simulate-background`) and `stopAll`; `getIntervalForSpeed`. The facade takes only the play execution service. Client: `useGameEngine` no longer starts and pauses the week (`useGameEngine.test.ts` failed first: `expected true to be false`); `finishBackgroundGames.ts` and the flow's step 4 gone (`advanceWeekFlow`, `useAdvanceToNextWeek` and `dashboardScreen` tests no longer expect the call). Suites moved to `tests/weekGameTestHelpers.ts` (`weekGameOf` plays a week game snap by snap, `playWeekGamesToEnd` decides and reveals a week, `oneGamePerWeek` picks live games from different weeks, since a kickoff decides its week's other games): scoreClock, playCalling, returnTouchdown, halfEndingScore, kickReturnTouchdown, gameWeather, openingKickoff, defensiveStats, specialTeamsStats, specialTeamsClock, twoMinuteWarning, backgroundPlayCalling, liveGameScoring, regularSeasonOvertime, playPath, boxScoreMatchesGame (8 live games over 8 weeks instead of 16 of week 1: every kickoff now plays its week's 15 other games and every snap reveals them, and 16 passed the 240 s hook under the full suite's load), resetSeasonBackgroundSimulation (the reset takes the decided plays and saved situations with its games), liveClockSync, weekEndsWithLiveGame, statelessLiveGame (the week asked to end while the player's game is in progress stays on its clock), seasonIntegrity; the rest only dropped `stopAll`. Removed with their modules: the orchestration, overlapping-ticks, stop-awaits-ticks, LiveGameService, simulationControl (twice), GameStateService and gameLock suites, `liveClockSync`'s resume test, `weekInProgress`'s accelerate and orphan-replay tests (covered by the advance test above), the controller suite's timer handler tests, and the three skipped timer tests of `services/backgroundGameSimulation.test.ts`. `docs/BACKGROUND_GAMES_SIMULATION.md` (the timer plan) removed; the docs index points to this spec.

---

## Phase 7: User Story 5 - The cost is known (Priority: P3)

- [x] T021 [US5] A timing script that plays a whole local game the way the client does and times the
      kickoff's week decision; the median and 95th percentile recorded in the spec (FR-014, SC-006).

  **Done**: `yarn workspace @endzone/backend run measure:live-game <gameId>` (`src/measurements/timeLiveGame/timeLiveGame.ts`) plays a whole game against the running backend the way the page does (the kickoff with snap 0, then `auto` snaps with their numbers) and prints the kickoff time (the week's decision), the snap count, median, 95th percentile, max and how many answered under 1 s. On the owner's stack, 2026-10-17, the Bengals' week 3 game: kickoff with the week's decision 489 ms; 141 snaps, median 21 ms, p95 27 ms, max 105 ms, all under 1 s (SC-006). Recorded in the spec's Clarifications.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T022 Gates and self-review: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn prettier --check .`; file sizes; every hunk maps to a task.

  **Done**: the push hook's `yarn test` (backend 1,608, shared 937, website 1,407), `yarn typecheck`, `yarn lint`, prettier on the tracked files. New services stay under 150 lines (`decideWeekGames` 71, `revealWeekGames` 66, `weekScoreboard` 81); the facade went from 1,677 lines at main to 1,581. Every hunk maps to a task, plus the FAST SIM modal the owner asked for during T023 and the OpenQodex config of T024.

- [x] T023 The running game with the owner's ok (quickstart §4).

  **Done**: 2026-10-17 on the owner's stack from this worktree, after `yarn db:reset`, driven in Chrome while the owner watched. Week 1 (HOU at CIN): the kickoff decided the 15 other games (2,481 decided plays) and put them in progress; the week's scoreboard moved with the live clock, highlights included; leaving for the Central and coming back with RESUME opened the game where it stood (Q1 7:48, 2nd & 2, play-by-play and the week the same) and the next snap continued it. The owner stopped the backend mid-game and started it again: the next snap (a 32-yard field goal on 4th & 10) continued from the saved situation, one opening kickoff, no repeated play. Sim to End finished it (HOU 16–15), all 16 games completed, nothing left hidden, 32 standings decisions, 32 box score rows, no player past one game; Continue to Next Week moved the season to week 2. Week 2 (CIN at DAL) played and finished the same way (CIN 27–19), and week 3 through T021's script: 48 games, 96 decisions, no player past three games.

  Found on the way, changed at the owner's request: FAST SIM asked with `window.confirm`, which froze the page (and the browser automation) until answered. It now asks in a modal of the game (`broadcastControls/components/fastSimButton/`): the game pauses while it asks, "Keep playing" or Escape resumes it (Escape no longer reaches the game's own pause screen), "Simulate" plays the rest. Tests in `broadcastFieldCard.test.tsx` failed first (`Not implemented: window.confirm`, no dialog found); checked in the running game. Unrelated and left as it was: the franchise screen's `teamDetailsModal` has no `DialogTitle` (Radix warning in the dev overlay).

- [ ] T024 OpenQodex review, push, PR `RED-81: <title>`, CI, main's run after the merge, and
      `/finish-issue RED-81`.

  **Merged**: (2026-10-17) PR #41's CI run 39046063709 passed tests, lint and migrations; GitHub did not start Build Workspaces (Actions billing). The owner squash-merged it as d5cd7220 at 15:58 UTC. Main's run 39047381260 did not start for the same billing reason; the owner says Vercel publishes the site on its own. Supabase's check on main passed (`live_games` and `decided_plays` in the real project). `/finish-issue RED-81` waits for the owner's yes, because it stops the `yarn dev` running from `.worktrees/red-81`. Recorded on RED-82's branch.

  **Progress**: the first OpenQodex review (`20261017-141350-a5cb292d13c7`, incomplete only for the deleted files it did not read) found that a game's first change locked nothing: before the kickoff there is no `live_games` row for `select … for update` to hold. Reproduced on the owner's stack: two kickoffs at once both answered 200 and the game got two kickoffs. `lockLiveGame` now locks the game's `games` row, which always exists. `liveGameStore.test.ts` checks the lock in `pg_locks` (tests share one PGlite connection, so no race can be run there; it failed first with `expected [] to include 'RowShareLock'`); on the owner's stack, three kickoffs at once now make one, the others answered with it. Backend 1,608 tests green. The last review (`20261017-152639`) passed with no findings, after `.openqodex/config.yaml` left drizzle's generated migration snapshots out (the 2,590-line snapshot filled the reviewer's last round and left the deleted files unread). Pushed and opened as PR #41; its first CI run (39045524857) failed Lint & Format on that config file's comment indentation, which prettier now formats.

---

## Dependencies & Execution Order

- T001 first. T002–T006 before every story (T003 and T004 in parallel; T005 after T002 and T004;
  T006 after T005).
- US1 (T007–T009) before US2 (T010–T013), which needs the pipeline; US3 (T014–T016) after T010
  (it reads the store and the snap number); US4 (T017–T020) after T008 (it runs inside the
  pipeline's transaction); T020 after T019.
- T021 after US4; T022–T024 last.

### Parallel opportunities

- T003 with T004; T014 with T017 once T010 is in.

## Implementation Strategy

US1 and US2 together make the server stateless for the player's own game; US3 makes reopening use
it; US4 removes the last in-memory piece. Each story leaves the game playable locally. Checkpoint with
the owner after US2 (the live game on the new pipeline) before the week's games change.
