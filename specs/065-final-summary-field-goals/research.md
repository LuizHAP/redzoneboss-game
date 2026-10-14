# Research: The Final Summary Counts Every Field Goal of the Game

## D0. Where the reported numbers came from

- **Finding**: in GB x IND (week 2, `9aca6e9a`), GB's missed 47-yarder (seq 3281) and IND's 87-yarder
  (seq 3286) were saved 19 ms apart. Two play requests left the same screen state (RED-63's double
  snap).
  - The screen counted both from that state, with GB on offense.
  - The 87-yarder's update gave GB a made field goal and overwrote the update for GB's miss, so GB
    showed 1/1.
  - IND's 21-yarder (seq 4144) was a normal snap, 4,042 ms after the play before it, so IND showed
    1/1.
- **Consequence**: RED-63 (465bc84) sends one play at a time, and its tests fail without that. The
  count of a game played in the browser has nothing left to fix. D2 pins it.

## D1. After "Sim to End", the summary takes the stored box score

- **Decision**: `simulateInstantly` (`useGameEngine.ts`) reads the game's box score once the server
  has finished it, using `loadBoxScore` (split out of `loadFinishedGame.ts`). It then puts each
  team's stats from it (`teamStatsFromBoxScore`, exported from `finishedGame.ts`) into the summary.
  When the box score can't be read, the browser's stats stay (FR-004).
- **Rationale**:
  - `/finish` returns only the score and the clock, and the summary kept the browser's partial
    stats.
  - The game's end (`finalizeGame`) stores the box score, built from every play, before `/finish`
    answers.
  - Reading the same box score a reopened game shows (RED-71) makes the two summaries the same
    (SC-002).
  - The owner chose this answer. First downs and possessions read 0, as the box score keeps them
    (RED-72).
- **Alternatives considered**:
  - The worker's in-memory count, returned by `/finish`. It has first downs and possessions but no
    punts, and it would disagree with the reopened summary.
  - Adding the server's numbers to the browser's (double counting).

## D2. The issue's case, pinned where the counts are made

- `executePlayAsync.test.ts`: a home team's missed field goal and two made by the away team, each
  its own snap with its own offense, give 0/1 and 2/2. This passes on main since RED-63: it pins the
  count rather than proving a fix here. The fix for the reported numbers is RED-63's, and its tests
  failed without it.
- `teamGameStatsCalculator.test.ts`: the same three plays give the stored box score 0/1 and 2/2.
  That is the count the summary shows after "Sim to End". It also passes on main and pins it.
- `useGameEngine.test.ts`: the home team misses a field goal in the browser, then "Sim to End"
  finishes the game, and the server's box score has the away team's two made. The summary reads 0/1
  and 2/2. On the untouched code it reads 0/1 and 0/0, so this is the test that fails without D1.
