# Tasks: A Finished Game Stays Finished, and a Reset Game Starts Clean

**Input**: `specs/071-finished-game-reset/` (spec, plan, research D1–D6, contract, quickstart)

**Tests**: required; each fix ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-71`. Never start dev servers.

## Phase 1: Setup

- [x] T001 Record RED-64's merge on this branch in `specs/064-play-by-play-field-position/tasks.md`
      (T012: PR #27 and its CI; T013: merged as `96e3d49`, the `main` run, the finish).

  **Done**: RED-64's T012 and T013 recorded.

---

## Phase 2: User Story 1 - A finished game's result counts once (Priority: P1) 🎯 MVP

**Goal**: the server refuses to restart a finished game and changes nothing. **Independent Test**:
finish a live game, ask for the restart, and compare everything before and after.

- [x] T002 [US1] In `packages/backend/src/services/backgroundGameSimulation/__tests__/restartLiveGame.integration.test.ts`
      (PGlite, supertest on `scheduleRouter`, `backgroundGameSimulation`), play a live game to its
      end with `finishLiveGame`. Snapshot the game row, its play count, its `team_game_stats`, both
      teams' `team_stats` and their players' `player_stats`. Then `POST /api/schedule/game/:id/reset`
      and assert: 409, the row still completed with its score, everything else equal. Record that
      it fails on the untouched code (200, game back to scheduled).

  **Done**: fails on the untouched code: the restart answered 200 instead of 409.

- [x] T003 [US1] Create `packages/backend/src/services/gameReset/restartGame.ts` with its unit test
      `restartGame.test.ts`. It runs under `withGameLock`, does the conditional update
      (`status <> 'completed'`), deletes plays and `team_game_stats` only when it hit, calls the
      `forgetLiveGame` it receives, and answers `'restarted' | 'finished' | 'not_found'`.

  **Done**: `restartGame.test.ts`: 3 cases pass (a game in progress restarted and forgotten, a finished game refused untouched, a missing game).

- [x] T004 [US1] In `scheduleController.ts`, make `resetGame` call `restartGame`. A finished game
      throws `ConflictError('A finished game cannot be restarted')`; the other answers stay as the
      contract says. T002 passes.

  **Done**: T002 passes. `resetGame` passes a no-op `forgetLiveGame` until T016.

- [x] T005 [US1] In `packages/website/game/lib/gamePlay/engineActions.test.ts`, assert that
      `loadGameInitialization` with a completed game sends no `POST /reset`, and that it still sends
      one for a game in progress. Record that the first fails today.

  **Done**: fails on the untouched code: a completed game got `POST /reset`.

- [x] T006 [US1] In `engineActions.ts`, restart only a game in progress. T005 passes.

  **Done**: T005 passes; the in-progress case still resets.

---

## Phase 3: User Story 2 - A finished game's page shows its result (Priority: P1)

**Goal**: the page of a finished game opens on "Game Final" with the stored score and box score,
and its button goes to the Central. **Independent Test**: a finished CLE 17 x GB 7 opens on the
summary with 17 x 7 and both teams' stats, and its button leads to the Central without advancing.

- [x] T007 [US2] Write `packages/backend/src/services/gameBoxScore/loadGameBoxScore.test.ts`
      (PGlite). A game with stored `team_game_stats` and punt plays gives each team its numbers and
      its punts; a game without them gives `null`. In
      `controllers/gamesController/gamesController.test.ts` (or the closest existing test), assert
      that `GET /api/games/:id/details` carries `boxScore`. Record that they fail today.

  **Done**: fails on the untouched code: the reader didn't exist, and the details carried no `boxScore`.

- [x] T008 [US2] Create `loadGameBoxScore.ts` (`contracts/gameRestartAndDetails.md`) and add
      `boxScore` to `getGameDetails`. T007 passes.

  **Done**: T007 passes. `gamesController.test.ts` (mocked database) mocks the new reader.

- [x] T009 [US2] Write `packages/website/game/lib/gamePlay/finishedGame.test.ts` for a new pure
      module: a game_over state with the stored score and quarter, the clock at 0, no ceremony, and
      each team's stats from its box score (zeros only for numbers the box score lacks). Extend
      `engineActions.test.ts`: a completed game reads `/games/:id/details` and returns the finished
      game.

  **Done**: both fail on the untouched code: the module didn't exist, and `finishedGame` came back undefined.

- [x] T010 [US2] Create `game/lib/gamePlay/finishedGame.ts`, and return the finished game from
      `loadGameInitialization`. T009 passes.

  **Done**: T009 passes. The details request lives in `loadFinishedGame.ts`, so `engineActions.ts` (161 lines) only gains a call; a failed request keeps the score with `boxScore: null`.

- [x] T011 [US2] Write the engine test (in the existing `useGameEngine` tests or a new
      `useGameEngineFinishedGame.test.ts`): initialized with a finished game, the state is
      `game_over` with the stored score, `ceremonyPhase` is `'none'`, `openedFinished` is true, and
      no `start-background-simulation` request goes out. Record that it fails today (coin toss).

  **Done**: `useGameEngineFinishedGame.test.ts` fails on the untouched code: `gameState` was null, waiting for the coin toss.

- [x] T012 [US2] In `useGameEngine.ts`, add one branch to `initializeGame` for a finished game, and
      add `openedFinished` to the engine state and its types. T011 passes.

  **Done**: T011 passes. `openedFinished` lives in the static slice (`engineState.ts`, `gamePlayProvider.tsx`, two test fixtures). Found while building (research D4): the score by quarter isn't stored, so `scoreDisplay.tsx` leaves out a quarter row that doesn't add up; `scoreDisplay.test.tsx` fails without it (the row read 0 0 0 0).

- [x] T013 [US2] Extend `usePostGameAdvance.test.ts`: with `openedFinished`, the button goes to the
      Central and never calls the advance. Extend `gameFinalModal.test.tsx`: the button shows the
      label it is given. Record that they fail today.

  **Done**: the three fail on the untouched code: the button called the advance, the label was fixed, and the summary showed 0 yards with no stats. Found while building (research D5): the summary leaves its stats out when there are none; the old "falls back to zeros" test now says so.

- [x] T014 [US2] Pass `openedFinished` from the engine through `useLiveGameBroadcast` to
      `usePostGameAdvance` and `GameFinalModal` ("Back to Central" there, "Continue to Next Week"
      otherwise). T013 passes.

  **Done**: T013 passes. `liveGameBroadcast.test.tsx` covers the whole screen: "Back to Central" goes to `/play/dashboard` with no request. Website typecheck exits 0.

---

## Phase 4: User Story 3 - A restarted game in progress starts clean (Priority: P2)

**Goal**: after a restart, the kickoff is accepted and the game starts at 0 x 0, without
restarting the backend. **Independent Test**: play a few snaps, restart, kick off.

- [x] T015 [US3] In `restartLiveGame.integration.test.ts`, run a few live plays of another game,
      `POST /reset`, then `executeLiveOpeningKickoff`. Assert that it is accepted, the state is
      0 x 0 in the 1st quarter, and the saved plays all come after the restart. Record that it
      fails today (`Game has already kicked off`).

  **Done**: fails with the bug's own symptom: `Game has already kicked off`. The opening kickoff's return touchdown is turned off in the test, so the 0 x 0 doesn't depend on a roll.

- [x] T016 [US3] Add `forgetLiveGame(gameId)` to `BackgroundGameSimulationFacade`
      (`liveGameService.cleanup`) and to the proxy in `backgroundGameSimulation.ts`. Pass it from
      `resetGame` to `restartGame`. T015 passes.

  **Done**: T015 passes. Also, `useGameEngine.ts` no longer warns about a lost play log for a game that was over when it opened.

---

## Phase 5: Polish

- [x] T017 Revert each fix one at a time (T004, T006, T008, T010, T012, T014, T016), record which
      test fails, then restore.

  **Done**: each fix reverted alone fails its own test, then restored: the 409 (T002's test), the conditional update (`restartGame.test.ts`), `forgetLiveGame` (T015's test), `boxScore` in the details, no restart of a finished game, the finished game returned, the engine branch, the quarter row, the button back to the Central, the stats left out, and the label wired through the screen.

- [x] T018 Gates: `yarn build:shared` if shared changed, `yarn test`, `yarn typecheck`,
      `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-13) `yarn test`: backend 1,580 passed (3 skipped), shared 937, website 1,109. `yarn typecheck`, `yarn lint`, `yarn lint:arch` and `yarn build` exit 0. `yarn prettier --check .` flagged `engineActions.ts`; after formatting it and the self-review move, the website tests, typecheck, lint, lint:arch and prettier exit 0 again. Shared didn't change.

- [x] T019 Self-review `git diff origin/main -M` with a scope map (file → FR) and the file size
      limits.

  **Done**: 42 files, no tool folder. New logic is in new files of 25 to 72 lines. Oversized files only get a call or a branch: `scheduleController.ts` (-11 lines), the facade (+5), `useGameEngine.ts` (a branch and the warning skip), `scoreDisplay.tsx` (+1, the check moved to `game/lib/scoreByQuarterAddsUp.ts`). Scope map: FR-001 `restartGame.ts`, `resetGame`, the restart integration test; FR-002 `engineActions.ts`; FR-003 `loadGameBoxScore.ts`, `gamesController.ts`, `loadFinishedGame.ts`, `finishedGame.ts`, `useGameEngine.ts`, `engineState.ts`, `gamePlayProvider.tsx`, `types.ts`, `scoreDisplay.tsx`, `gameFinalModal.tsx`; FR-004 `usePostGameAdvance.ts`, `useLiveGameBroadcast.ts`, `broadcastOverlays.tsx`, `liveGameBroadcast.tsx`; FR-005 `forgetLiveGame` (facade and proxy); FR-006 every test. Records: `specs/071-finished-game-reset/`, RED-64's tasks.

- [x] T020 With the owner's ok, the check in the running game (quickstart step 3).

  **Done**: (2026-10-14, owner's stack on this branch, headless playwright-cli with the local account). CLE x GB, week 3: (1) Played to Q1 12:11 (15 plays), then went to the Central and pressed "Resume". The page sent `POST /reset` (200), the coin toss came back, and the kickoff answered 200 (409 before the fix). 14 plays followed, all answered 200. In the database: 0 x 0, Q1, 15 plays, all saved after the restart, the first a kickoff at 15:00. (2) "Sim to End" ended it at CLE 23 x 13 GB: 173 plays, 2 box score rows, CLE 3-1 and GB 1-3. (3) Reload: "Game Final" with 13 - 23 and the stored box score (393 x 295 yards, punts 4 - 5, field goals 3/3 - 2/2), with the button "Back to Central". The page sent no reset, kickoff or background game requests, only reads (with `/details`). Standings, player stats and plays were unchanged. (4) "Back to Central" landed on `/play/dashboard` with no write, and the season stayed in week 3; the card shows "Packers lost to the Browns 13–23" and the advance. (5) Opening the game's address again showed the same summary, again with no write. Seen, not changed here: the summary reads 0 possessions and 0 first downs because the stored box score keeps 0 there (`computeTeamGameStatsFromPlays`). Right after "Sim to End", the live summary shows only the stats of the plays run in the browser.

- [x] T021 Push and open the PR "RED-71: Reabrir um jogo ao vivo terminado conta o resultado duas
      vezes e trava a partida até o backend reiniciar"; watch CI until green.

  **Done**: (2026-10-14) The first push was blocked by the pre-push hook. An unrelated route test (`advanceWeekByNumber`, week 0) got 403, a status the backend never sends: supertest had hit another local process's port while `yarn dev` ran. The file passed alone 3 times in a row, and the second push passed the hook (backend 1,580 with 3 skipped, shared 937, website 1,109, lint:arch). PR #28: Build Workspaces, Lint & Format, Migrations and the three test jobs passed; Supabase Preview skipped (no migration).

- [x] T022 After the owner merges, record it on the next branch and `/finish-issue RED-71`.

  **Done**: merged as `476fef3`. The `main` run passed every job, Publish site included. Recorded on the RED-65 branch. `/finish-issue RED-71` removed the worktree and the local branch; the issue stays in Done in Linear (no `LINEAR_API_KEY`). The two leftovers seen during the check are RED-65 ("Sim to End" summary) and RED-72 (first downs and possessions in the box score).

## Dependencies

- T001 comes first.
- US1 (T002–T006) comes before US3 (T015–T016), which reuses its test file and its `restartGame`.
- US2 (T007–T014) is independent of the others on the server side. On the page, T010 and T012
  build on T006.
- T017–T022 come last.

## Implementation Strategy

US1 alone closes the double counting. US2 replaces the stuck screen with the summary. US3 makes a
restart usable without restarting the backend.
