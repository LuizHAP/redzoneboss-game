# Data Model: Changing the Live Game's Speed Never Stops the Game

Nothing is stored: no table, column, migration or saved setting changes. The model below is the
browser engine's state (`GameEngineState` in `packages/website/game/lib/gamePlay/engineState.ts`)
and the refs of `useGameEngine.ts` that the fix reads or writes.

## Engine state fields involved

| Field                                   | Type                                                             | Meaning here                                                                                                                                       |
| --------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `speed`                                 | `SimulationSpeed` (`fast` or `detailed` from the button)         | Sets the wait before the next snap: `getPlayDelay` (fast 500 ms, detailed 4000 ms) plus `replayPause` of the last play's highlights                |
| `isPlaying`                             | `boolean`                                                        | The plays have started (`proceedToGamePlay`, or a reopened game). The wait only runs when true (new rule, FR-006)                                  |
| `ceremonyPhase`                         | `'none' \| 'coin_toss' \| 'kickoff_pending' \| 'kickoff_result'` | The wait only runs at `'none'` (new rule, FR-006)                                                                                                  |
| `isPaused`                              | `boolean`                                                        | Set by the coach (PAUSE, Space, Escape, FAST SIM) or by the game (4th-down decision, failed play, refused snap, reopened game). No wait while true |
| `isAwaitingDecision` / `tacticalPrompt` | `boolean` / `TacticalPrompt \| null`                             | A 4th-down decision on screen. `resumeGame` leaves the game paused while both are set (new rule, FR-005)                                           |
| `pendingTacticalDecision`               | `'punt' \| 'field_goal' \| 'go_for_it' \| undefined`             | The coach's call, sent with the next snap                                                                                                          |
| `playError`                             | `string \| null`                                                 | The banner's message: a failed play, or "This game moved on in another window. Reload the page to continue."                                       |
| `fieldHighlights`                       | `FieldHighlight[]`                                               | The last play's highlights; their replay lengths are part of the wait                                                                              |

## Refs (not state, read synchronously)

| Ref                   | Holds                                                                                           | Change                                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `stateRef`            | The state the scheduler and `executePlayAsync` read before the next render                      | Written ahead of the render by `setSimulationSpeed` (speed) and `proceedToGamePlay` (started flags), as `resumeGame` already does  |
| `playIntervalRef`     | The one timer for every wait                                                                    | Unchanged                                                                                                                          |
| `playRunningRef`      | A play is in flight; a second `snap` returns `null`                                             | Unchanged                                                                                                                          |
| `snapRef`             | The snap number to send next                                                                    | Unchanged rule; after a re-read it takes the server's `nextSnap`                                                                   |
| `prefetchRef`         | The next snap asked for during the replay, with its number                                      | Dropped when the game is re-read                                                                                                   |
| `replayHoldRef`       | Until when the coach's Replay holds the next snap                                               | Unchanged                                                                                                                          |
| `resyncRef` (new)     | `true` after a refused snap whose read failed: the next continue reads the game before its wait | Set by the refusal path, cleared by a successful read and `initializeGame` (a new game always passes through it after `resetGame`) |
| `resyncReadRef` (new) | The read of a refused game in flight, if any                                                    | Set by `scheduleNextPlay`, cleared when the read settles; joined by any other call during it and awaited by Sim to End             |
| `waitRef` (new)       | When the wait for the next snap began and the highlights it covers                              | Set by every scheduled wait; a speed change re-arms the timer from it                                                              |

## Transitions

| From                                   | Event                              | To                                                            | Next snap                                                                                                 |
| -------------------------------------- | ---------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Running, waiting                       | Speed change                       | Running, new speed                                            | After the new speed's delay plus the last replay, counted from the wait's start (at once if already past) |
| Running, play in flight or asked ahead | Speed change                       | Running, new speed                                            | The play in flight ends and schedules the wait at the new speed; each snap number asked once              |
| Paused (any reason)                    | Speed change                       | Paused, new speed                                             | None until the coach continues                                                                            |
| Coin toss or kickoff result            | Speed change                       | Same phase, new speed                                         | None until `proceedToGamePlay`; then the new speed's delay plus the opening replay                        |
| Paused by the coach                    | PLAY / Space                       | Running                                                       | Speed's delay plus the last replay                                                                        |
| Paused on a failed play                | Try again                          | Running                                                       | Same snap number again, after the speed's delay plus the replay                                           |
| 4th-down decision                      | A decision (or coach decides)      | Running                                                       | The call, after the speed's delay plus the replay                                                         |
| 4th-down decision                      | PLAY / Space / pause screen resume | Unchanged: paused, decision on screen                         | None                                                                                                      |
| Running                                | Snap refused, read works           | Paused, brought up to date                                    | After PLAY, with the server's `nextSnap`                                                                  |
| Running                                | Snap refused, read fails           | Paused, "Reload the page to continue" banner, `resyncRef` set | None                                                                                                      |
| Banner after a failed read             | Try again, read works              | Running, brought up to date, `resyncRef` cleared              | The server's `nextSnap` after the speed's delay                                                           |
| Banner after a failed read             | Try again, read fails              | Banner again, `resyncRef` still set                           | None; nothing sent                                                                                        |
