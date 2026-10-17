# Quickstart: checking RED-81

Run from `.worktrees/red-81`. Never start the dev servers; the running game is checked only with the
owner's ok, on the stack the owner runs from this worktree.

## 1. Tests

```bash
yarn workspace @endzone/backend run test src/services/backgroundGameSimulation
yarn workspace @endzone/website run test game/lib/gamePlay
yarn test
```

Expected: the suites of research D8 pass, each new one shown failing without its change in its task's
**Done** note; `yarn test` green in every workspace.

## 2. A game survives the server (SC-001, SC-005)

The replay test plays a whole game twice from the same seed and decisions, one with a new facade
every tenth snap, and compares the play-by-play; the two-instance test alternates two facades.
Expected: identical play-by-play; no second kickoff; no gap.

## 3. One snap, one play (SC-002)

The concurrency test sends 100 pairs of the same snap at once and 100 retries after an answer.
Expected: one play per number; a stale number answers 409 with the current number.

## 4. In the running game (owner's ok)

1. Kick off a game at FAST and play to the second quarter.
2. Restart the backend (the owner does it), snap: the game continues where it was; the week's
   scoreboard shows the same scores.
3. Close the tab, reopen the game from the Central: same situation and play-by-play; snap continues.
4. Finish with FAST SIM, advance the week: standings count each game once.

Expected: no reset, no second kickoff, no 409 the player did not cause.

## 5. Measurement (FR-014, SC-006)

The timing script plays a whole local game the way the client does and prints the median and 95th
percentile per request, plus the kickoff's week decision. Expected: 95th percentile under 1 s; the
numbers recorded in the spec.
