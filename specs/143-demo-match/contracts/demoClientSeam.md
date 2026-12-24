# Contract: the client's demo seam

`G/` is `packages/website/game/`. Only four client files reach the server for a live game
(`openingKickoff.ts`, `requestSnap.ts`, `finishLiveGame.ts`, `readLiveGame.ts`, all in
`G/lib/gamePlay/`). A demo game id switches each of them to an adapter in `G/lib/demoGame/`. Nothing
else in the live screen's logic changes for a demo except the one guard of `executePlayAsync.ts`
(R13).

## Registry (`G/lib/demoGame/demoGames.ts`)

```ts
function beginDemoGame(
  started: StartedDemo,
  teams: { homeTeamId: string; awayTeamId: string }
): () => void;
function isDemoGame(gameId: string): boolean;
function demoGameOf(gameId: string): DemoGameEntry | undefined; // data-model section 1
function recordDemoAnswer(
  gameId: string,
  answer: {
    situation: Situation;
    nextSnap: number;
    gameState: ServerGameState;
    nextDown: ServerNextDown;
    plays: SavedPlay[];
  }
): void;
function markDemoSimulated(gameId: string): void;
function markDemoFinishedSent(gameId: string): boolean; // true the first time
```

`beginDemoGame` returns the function that ends the game (the `watchGame` shape).

## Adapters

Each calls its action with the registry's `situation`, calls `recordDemoAnswer` on success, and
answers the type of the action it replaces, with `situation` removed.

| Adapter                                                     | Replaces        | Answers                                                                                      |
| ----------------------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------- |
| `askDemoKickoff(gameId, receivingTeam, snap)`               | `kickoff`       | `ActionResult<Kickoff>`                                                                      |
| `askDemoSnap({ gameId, playType, tacticalDecision, snap })` | `playSnap`      | `ActionResult<PlayedSnap>` (`SnapAnswer`)                                                    |
| `askDemoFinish(gameId)`                                     | `finishGame`    | `ActionResult<FinishedLiveGame>` with `boxScore: null`; calls `markDemoSimulated` on success |
| `readDemoGame(gameId)`                                      | `readLiveState` | `SavedLiveGame` built from the registry (R12), no call                                       |

`savedPlaysOf(play, followUps, teams)` maps a play and its follow-ups to `SavedPlay[]` (`quarter`,
`time`, `down`, `distance`, `yardLine`, `playType`, `result`, `yardsGained`, `description`, `teamId`
of the side that had the ball or kicked, `isScoring`).

## The four seam files

| File                | Demo branch                                                                      | Skipped for a demo                     |
| ------------------- | -------------------------------------------------------------------------------- | -------------------------------------- |
| `requestSnap.ts`    | `isDemoGame(gameId)` runs `askDemoSnap` under the same 15-second `too_slow` race | `notePlayActivity`, `noteGameFinished` |
| `openingKickoff.ts` | `askDemoKickoff` inside `callGameAction`                                         | `noteGameStarted`                      |
| `finishLiveGame.ts` | `askDemoFinish`                                                                  | `noteGameFinished`                     |
| `readLiveGame.ts`   | `readDemoGame`                                                                   |                                        |

A game that is not a demo takes exactly the path it takes today; each file's existing tests stay as
they are and gain a demo case and a "not a demo" case.

## Refusals

A step's failure is an `ActionFailure` with a Portuguese `message`. `executeBackendPlay` maps it as
it maps any: `game_over` ends the game, a failure pauses with the retry banner and the message.
`askDemoKickoff` answers `null` on a failure (as `executeBackendKickoff` does), and the engine's
existing local-kickoff fallback applies; the first snap then kicks off on the server (R5).

## What does not change

`useGameEngine.ts`, `executePlayAsync.ts` (but for the guard), `catchUpLiveGame.ts`,
`executeBackendPlay.ts`, the 4th-down prompt, highlights and replays, `callGameAction.ts` (a deploy
mid-demo reloads the page into a new demo).
