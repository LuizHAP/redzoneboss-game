# Contract: Live Game Requests

Changes to the Express routes the live screen calls (research D3, D6, D7). RED-82 turns these into
Server Actions with the same fields.

## The snap number

Every request that changes a game names `snap`, the number of the change it asks for. Every answer
carries `nextSnap`.

| The saved `live_games.snap` is | The request's `snap` is | Answer                                                                |
| ------------------------------ | ----------------------- | --------------------------------------------------------------------- |
| n                              | n                       | the change is made; `nextSnap` = n + 1                                |
| n                              | n − 1                   | the saved answer of change n − 1, nothing made (a retry)              |
| n                              | anything else           | 409 `{ error: { code: 'STALE_SNAP', currentSnap: n } }`, nothing made |

A game with no `live_games` row is at 0.

## `POST /api/simulation/game/:gameId/kickoff`

- Body: `{ receivingTeam: 'home' | 'away', snap: 0 }`.
- Also decides the week's other scheduled games (research D5).
- Answer: today's fields plus `nextSnap: 1` and `week` (the week's scoreboard at the kickoff).
- A second kickoff with `snap: 0` gets the first one's answer (today: 409 "already kicked off").

## `POST /api/simulation/game/:gameId/play`

- Body: `{ playType, tacticalDecision?, snap }`.
- Answer: today's `play`, `followUps`, `gameState`, `nextDown`, `week`, plus `nextSnap`.
- A 500 when the rosters cannot load (no unseeded fallback); the client's "Try again" re-sends the
  same `snap`.

## `POST /api/simulation/game/:gameId/finish`

- Body: `{ snap }`.
- Plays the rest one change at a time, each its own transaction; answers the final state with
  `nextSnap`.

## `GET /api/simulation/game/:gameId/state` (new)

- Answer:
  - `gameState`: the same shape as a play answer's `gameState`, from the saved situation;
  - `situation`: down, distance, spot and possession (today's `nextDown`);
  - `plays`: the game's saved plays in order;
  - `week`: the week's scoreboard at the game's clock;
  - `nextSnap`.
- A scheduled game answers `nextSnap: 0` and no plays. A completed game answers its final state.

## Removed

- `POST /api/schedule/game/:gameId/reset`
- `POST /api/schedule/week/:week/start-background-simulation`, `stop-…`, `pause-…`, `resume-…`,
  `accelerate-…`, `simulate-background`
- `GET /api/schedule/week/:week/live-status`, `live-status-enhanced`

## Changed

- `POST /api/schedule/advance-week`: reveals the week's decided games to their end before its
  checks (research D7). Body and errors unchanged.
