# Contract: The Snap Number Between the Browser and the Server

The server side does not change. This file states the rule the browser must keep and the fake
server the tests use to check it.

## The server's rule (unchanged)

`runLiveChange` in
`packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`, behind the
Server Actions `playSnap`, `kickoff` (live game) and `watchSnap` (a watched game):

- `snap` equal to the game's current number: the change is decided, saved, and the answer carries
  `nextSnap` (current + 1).
- `snap` equal to current − 1: the saved answer of that change is sent again (a retry), with
  `nextSnap` equal to current.
- Any other number: refused, `{ ok: false, error: 'stale_snap', message, currentSnap }`.
- The first play of a game that has not kicked off kicks off on its own first.

## What the browser keeps (FR-003)

- One request per snap number, in order: the opening kickoff with the number the game was opened
  with (0 for a fresh game), then each play with the previous answer's `nextSnap`.
- A snap asked for ahead (`prefetchRef`) is that number's request; the shown play uses its answer
  and does not ask again.
- No play request before the opening kickoff's answer and `proceedToGamePlay` (FR-006).
- A failed play (server error, 15 s timeout) is retried with the same number (the server answers it
  as a retry if it had played it).
- A refused number is never sent again: the browser reads the game and takes the server's
  `nextSnap` (FR-007).
- A speed change, a pause or a resume never adds a request.

## The fake server for tests (`packages/website/game/__tests__/mocks/snapCheckingServer/`)

Test-only. It installs implementations on the action mocks of `__tests__/mocks/gameActions.ts`
(`kickoff`, `playSnap`, `readLiveState`) and keeps:

- `current`: the game's snap number, starting at 0 (or the number a reopened game starts from);
- the server's rule above for `kickoff` and `playSnap`, refusing with `stale_snap` and `current`;
- `requests`: every request in order (`action`, `snap`, `playType`, `tacticalDecision`, the fake
  clock's time) and `refusals`: every refused number;
- a script of answers by snap: routine play, highlight, score, kick, a play that leaves the user's
  team on 4th down, a failure (`{ ok: false, error: 'failed', message }`);
- `hold()`: every answer and read from then on waits until `release()`, to keep a play or a read
  in flight; `heldAnswers()` counts the held answers and `reads` counts every read;
- `holdReads()`: only reads wait; `releaseRead()` lets the oldest through. A read is answered with
  the game as it was when asked, so a late answer can be older than the game;
- `moveOn(n)`: plays `n` changes as another window would, so the browser's next number is refused;
- `readFails(times)`: `readLiveState` rejects that many times, then answers with the game at
  `current` and `nextSnap: current`.

Its own test (`snapCheckingServer/snapCheckingServer.test.ts`) checks the rule: the current number plays, the previous
one replays the same answer, an older or newer one is refused with the current number.
