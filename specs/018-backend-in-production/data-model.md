# Data Model: Where the Game's Server Runs in Production

This issue changes no schema. These are the target shapes the deliveries build; each delivery's own
spec fixes the columns and writes the migration.

## Live game state (delivery 1)

One per game in progress, saved in the same transaction as each play (research D4). Today these
live in `BackgroundGameWorker` (`packages/backend/src/services/backgroundGameSimulation/types.ts`).

| Field                            | Today in the worker                                                                                     | Note                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| game id                          | `gameId`                                                                                                | key; one state per game                                                                                     |
| play count                       | `playCount`                                                                                             | the next play's number; with the seed, it gives the play's randomness (D5) and makes a snap idempotent (D4) |
| score, by quarter                | `homeScore`, `awayScore`, `homeByQuarter`, `awayByQuarter`                                              | the game row already keeps the score                                                                        |
| quarter, clock, clock running    | `quarter`, `timeRemaining`, `clockRunning`                                                              |                                                                                                             |
| down, distance, ball spot        | `down`, `distance`, `yardLine`                                                                          | offense-relative (principle IV)                                                                             |
| possession, second-half receiver | `possession`, `secondHalfReceiver`                                                                      |                                                                                                             |
| timeouts                         | `homeTimeouts`, `awayTimeouts`                                                                          |                                                                                                             |
| overtime                         | `isOvertime`, `overtimeNumber`, `homeTeamHasPossessedInOT`, `awayTeamHasPossessedInOT`, `overtimeState` |                                                                                                             |
| players with stats               | `playersWithStats`                                                                                      | or derived from the saved plays                                                                             |
| team stats                       | `homeStats`, `awayStats`                                                                                | derived from the saved plays since RED-72; saved only if deriving per snap is too slow                      |
| last highlight, last scorer      | `lastHighlight`, `lastScoringTeam`, `lastPlayDescription`                                               | for the week's scoreboard                                                                                   |
| completed                        | `isCompleted`                                                                                           | the game row's status already says it                                                                       |

Not saved, rebuilt per request (an instance may cache them, D4): rosters, play generator,
modifiers, player names and OVRs, team abbreviations, `overtimeConfig`.

**Rules**:

- A play is made only by the request that holds the game's row lock and names the current play
  count; any other request for that number gets the play already made.
- The state and the play are written in one transaction: never a play without its state, or the
  reverse.
- A finished game's state is never changed again; opening it shows it as finished (no reset).

## Week's other games (delivery 1)

Each game of the week other than the player's, played in full when the player's game starts
(research D6).

| Field                 | Note                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------- |
| game id, week, season | the existing `games` row                                                              |
| plays                 | each with its moment on the game clock (quarter and time left) and the score after it |
| final score           | written to the game row when the week ends, as today                                  |

**Rule**: what the screen shows for these games at a snap is a function of the saved plays and the
live game's clock only.

## Delivery issue (this issue)

A Linear issue per delivery (research D12): title, "done when" with the spec's targets it carries
(SC-005 to SC-008), the issues it covers, and its predecessor as "blocked by".
