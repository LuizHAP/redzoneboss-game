# Research: A Finished Game's Box Score Counts First Downs, Third Downs, Time of Possession and Possessions

Facts are from main at 2b8f19f and the local database on 2026-10-15. The owner took the proposed
answers on 2026-10-15 ("faz o recomendado para todos") and added that the local database may be reset
and that the official launch starts from a clean one, so stored box scores need no recompute.

## D1. Where the zeros come from

- `services/gameFinalization/gameFinalization.ts` closes every game played snap by snap (the live
  game's end, "Sim to End" through `finishLiveGame`, the background workers' `completeGame`, and the
  week's close in `scheduleController`). It builds `team_game_stats` with
  `computeTeamGameStatsFromPlays` (`services/stats/teamGameStatsCalculator.ts`), which left
  `firstDowns`, `thirdDownAttempts`, `thirdDownConversions`, `possessions` at 0 and
  `timeOfPossession` at `'00:00'`.
- The worker counts them in memory on each snap (`teamStatsTracker.ts`: `trackTeamStats`,
  `recordPossession`), but nothing reads that count: the live screen keeps its own count in the
  browser (`executePlayAsync.ts`), and the API's live views carry no team stats.
- The instant engine (`simulation/simulationService.ts`) writes its own box score, with these numbers,
  and saves only scoring plays. It stays as it is.

## D2. Derive the four numbers from the saved plays

- **Decision**: a new `services/stats/driveStatsFromPlays.ts` reads the game's plays in `sequence`
  order and returns, per team, first downs, third-down attempts and conversions, time of possession in
  seconds and possessions. `computeTeamGameStatsFromPlays` merges them into the totals it already
  builds, with time of possession as `MM:SS`.
- Each row the worker saves holds its down, distance, yard line, team with the ball (`teamId`) and
  clock (`time`) from before the snap (`savePlayToDatabase`, called right after `trackTeamStats` with
  the same state), so the worker's rules can be replayed exactly:
  - **First down**: a run (`run`, `draw`, `qb_sneak`) or pass (`pass`, `screen`, `play_action`) that is
    not a penalty, not a fumble, and gains at least the distance.
  - **Third down**: the same plays on 3rd down; converted when they gain the distance.
  - **Possession** (`recordPossession`'s call sites in the facade and `applySkillPlayTransition`):
    - a kickoff (opening, after a score, free kick after a safety, second half, overtime): the
      receiving team;
    - a punt, also one returned for a touchdown (a scoring row): the receiving team;
    - a missed field goal: the other team;
    - an interception or a fumble that the defense doesn't return for a score: the other team (a
      return touchdown is the shared engine's `touchdown` transition, which records none);
    - a 4th-down snap that is not a kick, a try, a penalty or a score and falls short: the other team
      (turnover on downs).
    - Tries (`extra_point`, `two_point_conversion`) and penalties never change it.
  - **Time of possession**: for each scrimmage snap (not a kickoff, a try or a penalty), the clock
    from its row to the next row's, or to 0:00 when the next row is in another quarter.
- **Rationale**: the owner's answer 1. The plays survive a backend restart and are what every closing
  path already reads, so the whole box score keeps one source. A pure function over rows is easy to
  test case by case.
- **Alternatives considered**: storing the worker's count at the end (lost on a restart and when the
  week closes without the worker; would need plumbing into `finalizeGame`); a new column with each
  play's runoff (a migration for what the clock already gives, except D4).

## D3. Time of possession is the clock that ran

- **Found**: comparing the derived clock with the worker's count snap by snap over four games, they
  matched on every snap except where the clock stops before the play's runoff ends:
  - at the end of a quarter (a snap at 0:05 counted 6 s; at 0:27, 44 s);
  - at the two-minute warning (a snap at 2:32 counted 42 s while the clock stopped at 2:00; at 2:04,
    33 s).
    The worker adds `playResult.timeElapsed` while the clock (`clockAfter`) stops at the limit.
- **Decision**: the box score keeps the clock that ran. A team's time of possession can't exceed the
  game's clock, and no screen shows the worker's count (D1). The worker is not changed.

## D4. The last snap of an overtime game

- **Found**: in one of four games the overtime ended on a touchdown at 5:25. With no next row, the
  rule "to 0:00" counted 325 s for a snap of a few seconds.
- The game's row in `games` doesn't help: `completeGame` runs before `updateGameInDatabase` writes
  that snap's clock (`playLivePlay`, steps 12.5 and 16).
- **Decision**: the last row of a game in overtime adds no time of possession; in regulation the last
  row runs to 0:00, as the game ends there. The loss is one overtime snap's few seconds.

## D5. Order of the rows

- `finalizeGame` selects the plays without an order. PGlite returned them out of order in a test (the
  time of possession check failed without the sort), so `driveStatsFromPlays` sorts by `sequence`.

## D6. Tests

- **Whole games** (`gameFinalization/boxScoreMatchesGame.integration.test.ts`): plays all 16 week-1
  games to the end with `finishLiveGame` in `beforeAll`, then for each game:
  - the stored first downs, third-down attempts and conversions and possessions equal the worker's
    count for both teams, and first downs aren't 0;
  - `loadGameBoxScore` (what the game's details send to the end-of-game screens) returns the same
    first downs and possessions;
  - each team's stored time of possession is above 0, at most the worker's, and the two add up to at
    most the game's length.
    On today's code all three fail (0 and "00:00"; first game: 23 and 17 first downs, 11 and 11
    possessions, 13 and 10 third downs counted by the worker). About 9 s.
- **Rules** (`stats/driveStatsFromPlays.test.ts`): first downs (a fumble and a penalty don't count),
  third downs, possessions on kickoffs and punts (with a punt returned for a score), on takeaways, a
  missed field goal and a turnover on downs, none on a made field goal, a converted 4th down, a try or
  a takeaway returned for a score; the clock between rows, kicks, tries and penalties left out; the
  two-minute warning and the end of a quarter; the last overtime snap; the rows' order.
- Each rule taken back on its own fails at least one test (T009 in `tasks.md`).

## D7. Out of scope

- The instant engine's box score; box scores already stored (no recompute: the launch starts from a
  clean database); the worker's in-memory time of possession; the live screen's own count; adding
  third-down or time of possession lines to the end-of-game screens; first downs by penalty.
