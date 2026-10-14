# Research: A Finished Game Stays Finished, and a Reset Game Starts Clean

## D1. The server refuses to restart a finished game

- **Decision**: the restart moves out of `scheduleController.ts` (1,794 lines) into a new service,
  `services/gameReset/restartGame.ts`, which works as follows:
  - It runs under `withGameLock(gameId)`, so it never interleaves with a play or a kickoff of the
    same game.
  - It resets the row with a conditional update (`id = ? and status <> 'completed'`).
  - It deletes the game's plays and `team_game_stats` only when that update hit.
  - It then calls a `forgetLiveGame(gameId)` it receives (D2).
  - It answers `'restarted'`, `'finished'` or `'not_found'`. The controller turns `'finished'` into
    a 409 and keeps today's 200 for a game that doesn't exist (spec edge case).
- **Rationale**: the conditional update is atomic, like `markCompleted`
  (`domains/season/recordGameResult/drizzleSeasonStores.ts`), so a game finished by a play in
  flight can't be reset by a restart read just before it. The lock keeps a play from writing to a
  game in the middle of its restart. Leaving everything as it is protects the standings and the
  player stats, which can't be undone today: `player_stats` keeps only season totals.
- **Alternatives considered**:
  - Undoing the result on restart (the record delta inverted, player stats rebuilt from plays):
    the owner ruled replays out, and the player stats rebuild doesn't exist (the
    `/api/player-stats/recalculate/:seasonId` route erases and rebuilds nothing).
  - A check in the controller only: no lock and not atomic.

## D2. A restart makes the server forget the live game

- **Decision**: `BackgroundGameSimulationFacade` gets `forgetLiveGame(gameId)`, which calls
  `liveGameService.cleanup(gameId)`. The method already exists, and nothing calls it today. The
  proxy in `backgroundGameSimulation.ts` exposes it, and the controller passes it to
  `restartGame`.
- **Rationale**: the next kickoff (`playLiveOpeningKickoff`) then finds no worker and builds one
  from the reset row: scheduled, 0 x 0, 1st quarter, 15:00, no kickoff yet. The kickoff is accepted
  instead of answering 409, and the plays that follow belong to the new game.
- **Alternatives considered**: resetting the worker's fields in place (it duplicates
  `createWorkerFromGame`); restarting the backend (the bug itself).

## D3. The summary's box score comes from what the server stored

- **Decision**: `GET /api/games/:gameId/details` adds `boxScore`, built by a new reader,
  `services/gameBoxScore/loadGameBoxScore.ts`:
  - each team's stored `team_game_stats` (total, passing and rushing yards, turnovers, first
    downs, field goals made and attempted, possessions);
  - the punts counted from the game's plays (`play_type = 'punt'` by `team_id`);
  - `null` when the game has no box score.
- **Rationale**:
  - The summary shows yards, possessions, turnovers, first downs, punts and field goals. Without
    stats it reads 0 everywhere, which looks like a real result.
  - The game's end already writes `team_game_stats` from the plays.
  - The table has no punts column, and counting punts from the plays needs no migration.
- **Alternatives considered**:
  - A new endpoint (details is already the game's read, and only this page needs it).
  - A punts column (a migration for one number).
  - Hiding the stats (the owner chose the summary with the teams' stats).

## D4. The page loads a finished game as finished

- **Decision**: `loadGameInitialization` (`engineActions.ts`) restarts only a game in progress.
  For a finished game it asks for no restart, reads `/games/:id/details` and returns the finished
  game: score, quarter and box score.
- **The engine**: `useGameEngine.initializeGame` gets one branch for it. A new pure module,
  `game/lib/gamePlay/finishedGame.ts`, builds:
  - a `game_over` state with the stored score and quarter, the clock at 0 and no ceremony;
  - each team's stats, from the box score laid over `buildInitialTeamStats`.
- **What the branch skips**: the coin toss, and the start of the background games. Today every
  load starts the season's current week of background games.
- **The flag**: an engine flag, `openedFinished`, tells the screen the game was already over when
  it opened.
- **Rationale**: the summary already opens by itself when the phase is `game_over`
  (`useBroadcastUiState`). Building the state from the stored game invents nothing, and skipping
  the background start keeps the season untouched.
- **Alternatives considered**: redirecting to the Central (the owner chose the summary); a
  separate summary page (duplicates the modal).
- **Found while building**: the score by quarter isn't stored, and the scoreboard behind the
  summary would read 0 0 0 0 next to a 17 x 7. The scoreboard now leaves out a quarter row that
  doesn't add up to the score; during a game the rows always add up, so nothing changes there.

## D5. The summary's button goes back to the Central

- **Decision**:
  - `usePostGameAdvance` gets the `openedFinished` flag. When it is set, the button marks the
    summary viewed and goes to the Central, without the week's advance.
  - `GameFinalModal` gets the button's label as a prop: "Back to Central" here, and "Continue to
    Next Week" after a game played to the end.
- **Rationale**: the owner's answer. Closing the week from a reload is a big change, and a past
  week would be closed again. The Central keeps the current week's advance.
- **Found while building**: a finished game with no stored box score (for example one the week's
  advance simulated without plays) showed 0 yards for both teams. The summary now leaves its stats
  out when neither team has any, as the spec's edge case says. During a game the stats always
  exist.

## D6. Tests that fail without each fix

Backend, on PGlite:

- **(a) A finished game asked to restart**: play a live game to its end, then `POST /reset`. The
  answer is 409. The game row stays completed with its score, and the play count, the box score,
  `team_stats` and `player_stats` are unchanged. Today the answer is 200 and the game goes back to
  scheduled with no plays.
- **(b) A game in progress restarted**: run a few live plays, then `POST /reset`. The next
  `executeLiveOpeningKickoff` is accepted at 0 x 0 in the 1st quarter, and the saved plays all
  come after the restart. Today it throws `Game has already kicked off`.
- **(c) The box score**: the details of a finished game carry each team's box score with its
  punts, and a game with no box score carries `null`. Today there is no `boxScore`.

Website:

- **(d)** `loadGameInitialization` with a completed game sends no reset request and returns the
  finished game. Today it sends `POST /reset`.
- **(e)** The engine initialized with a finished game is `game_over` with the stored score, with
  no coin toss and no request to start the background games. Today it is at the coin toss.
- **(f)** `usePostGameAdvance` for a game opened finished goes to the Central and never advances.
- **(g)** `GameFinalModal` shows the label it is given.

Plays in (a) and (b) come from the server engine. The asserts never depend on how a play turns
out: only on the game's status, its counts and its score staying the same.
