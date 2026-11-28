# Contract: The Live Game Engine's Actions

`useGameEngine()` in `packages/website/game/lib/gamePlay/useGameEngine.ts` returns
`{ state, actions }`; `actions` is `GameActionsValue` (`lib/gamePlay/types.ts`). No signature
changes: every action keeps its name, parameters and return type, and the screen keeps calling them
from the same places (`liveGameBroadcast.tsx`, `gameKeyDownHandler.ts`, `useBroadcastUiState.ts`,
`useCoinTossCeremony.ts`, `fastSimButton.tsx`). What changes is the behaviour below.

## The next-snap wait (internal: `scheduleNextPlay`)

A wait is scheduled only when all hold, read from `stateRef.current`:

- the plays have started: `isPlaying` is true and `ceremonyPhase` is `'none'` (new);
- the game is not paused (`isPaused` false) and no decision waits (`isAwaitingDecision` false);
- the game is not over.

Its length is `getPlayDelay(speed) + replayPause(speed, highlights)`, where `highlights` are the
play just run, or `fieldHighlights` when no play was just run. There is one timer
(`playIntervalRef`); scheduling replaces the previous wait. When it fires it waits on for the
coach's Replay (`replayHoldRef`), then runs `snap()`, which does nothing while a play is in flight.

## `setSimulationSpeed(speed)`

- Tracks `live_speed_changed` with the speed (unchanged).
- Sets `speed` in the state and in `stateRef.current` at once (new), then replaces the wait.
- In a running game the next snap comes after the new speed's delay plus the last play's replay,
  counted from when the current wait began; when that time has already passed it goes at once. A play in flight or a snap asked for ahead is not touched or asked
  again.
- In a paused game, a game waiting for a decision, or a game whose plays have not started (coin
  toss, kickoff result), it only sets the speed: no wait, no request.

## `proceedToGamePlay()`

- Sets `ceremonyPhase: 'none'`, `isPlaying: true`, `isPaused: false` and the clock running, in the
  state and in `stateRef.current` (new), then schedules the first wait at the speed in force, plus
  the opening kickoff's replay.

## `resumeGame()`

- While a 4th-down decision waits (`isAwaitingDecision` and a `tacticalPrompt`) and no banner
  shows: does nothing. The game stays paused, PLAY keeps reading PLAY, the decision stays on screen
  (new). With a banner over the decision (a failed Sim to End), Try again clears both and resumes;
  the 4th down then asks again.
- Otherwise (unchanged): clears `isPaused`, `isAwaitingDecision`, `tacticalPrompt` and `playError`,
  and schedules the wait. After a failed play this is Try again: the same snap number is sent
  again. After a refused snap whose read failed, the next run reads the game first (below).

## `submitDecision(optionId)`, `toggleAiDecisionMaker()`, `pauseGame()`, `holdForReplay(ms)`

Unchanged. A decision or turning on "coach decides" resumes the game from a 4th down; `pauseGame`
tracks `live_paused` and clears the wait.

## `executePlayAsync(ctx)` (`lib/gamePlay/executePlayAsync.ts`)

`EnginePlayContext` gains one optional ref, as `prefetchRef` is optional:

```ts
resyncRef?: MutableRefObject<boolean>;
```

- On a `stale` answer it calls `catchUpLiveGame` with `after: 'paused'` (today's behaviour moved)
  and writes the pause into `stateRef` at once.
- `EnginePlayContext` and `PrefetchedSnap` live in `lib/gamePlay/enginePlayContext.ts`.

When `resyncRef.current` is true, `scheduleNextPlay` (in a game that is not paused) reads the game
through `catchUpLiveGame` with `after: 'playing'` before it sets the wait: on success it schedules the
one wait, unless the coach paused during the read; on failure the banner shows again and nothing is
sent. One read at a time: a call during the read (a speed change, PAUSE then PLAY) joins it instead
of reading again, so an older answer can never arrive last and rewind the game. Sim to End waits for
that read before it asks the server to finish the game.

## `catchUpLiveGame` (`lib/gamePlay/catchUpLiveGame.ts`, new)

```ts
export async function catchUpLiveGame(
  ctx: Pick<EnginePlayContext, 'setState' | 'snapRef' | 'prefetchRef' | 'resyncRef'>,
  game: { gameId: string; homeTeam: TeamInfo; awayTeam: TeamInfo },
  after: 'paused' | 'playing'
): Promise<boolean>;
```

- Reads the game where the server has it (`readLiveGame`, which picks `readLiveState` or
  `readWatchState`).
- Read works: `snapRef.current` takes the server's `nextSnap`, `prefetchRef.current` is cleared,
  `resyncRef.current` is cleared, and the state takes `reopenedGameState(...)`; with
  `after: 'playing'` the game keeps the pause state it has (`isPaused: prev.isPaused`), so a pause
  made during the read stands. Resolves `true`.
- With `after: 'playing'`, an answer that arrives after `resyncRef` was cleared (a new game started)
  is ignored: nothing changes and it resolves `false`.
- Read fails: the state takes `isPaused: true` and `playError` "This game moved on in another
  window. Reload the page to continue.", `resyncRef.current` is set, `snapRef` is left as it was and
  nothing is sent. Resolves `false`.

## What the screen shows (unchanged components)

| Engine state                                | PLAY / PAUSE button | Other                                                                    |
| ------------------------------------------- | ------------------- | ------------------------------------------------------------------------ |
| Running                                     | PAUSE               | —                                                                        |
| Paused by the coach or after a refused snap | PLAY                | —                                                                        |
| Failed play, or failed read after a refusal | PLAY                | Red banner with Try again (`playErrorBanner.tsx`, wired to `resumeGame`) |
| 4th-down decision                           | PLAY                | Pause screen on the decision, or the decision toast once it is closed    |
| Coin toss, kickoff result                   | PLAY, disabled      | Speed button usable; it only sets the speed                              |
