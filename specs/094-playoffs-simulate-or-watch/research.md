# Research: Playoffs without your team

Facts read from the code on 2026-10-26 (main at e18bc4b8), then the decisions they lead to.

## What the code does today

- **The week's other games during the player's own live game.** At the player's kickoff,
  `decideWeekGames` (`packages/league/src/services/backgroundGameSimulation/decideWeekGames/`)
  plays every other `scheduled` game of the week to its end in memory, through the facade's
  `weekGamePlayer` (`prepareWeekGame` + `playBackgroundSnap`). Every snap is seeded by
  `seedOf(gameId, snap)`, so a game decided twice from the same rosters gives the same plays.
  `saveDecidedPlays` stores the rows in `decided_plays` and moves those games to `in_progress`.
  Each live snap then calls `revealWeekGames(tx, week, elapsedSeconds(worker))`, which copies the
  decided plays that started before the live game's clock into `plays`, moves each game's score and
  clock, and finalizes a game whose final play was revealed. When the live game ends it reveals to
  `Infinity`.
- **The advance.** `advanceSeasonWeek` (`packages/league/src/services/season/advanceSeasonWeek.ts`)
  first runs `revealWeekToEnd` (reveals everything when no live game of the week is in progress),
  refuses while a game of the week is `in_progress`, then, in one transaction with the season row
  locked `for update`, finalizes the week, removes other games' plays (`removeOtherGamesPlays`) and
  runs `advanceSeasonStage` (seeding, next round, Super Bowl → completed). A repeated advance of
  the same week is refused, so it cannot close a round twice.
- **A week without the player's game, today.** The Central's flow (`advanceWeekFlow`) first calls
  `simulateRemainingGames`, which runs the `simulateGame` action (`simulateGameQuick`) on every
  `scheduled` game of the week, then the `advanceWeek` action. `simulateGameQuick` is called
  without a seed and the engine's `RandomGenerator(undefined)` is not seeded, so two runs of the same
  round give different results. This is the path every playoff round without the player's team
  takes today.
- **Out of the playoffs.** `buildWeekCard` names the off week `missedPlayoffs` (no seed) or
  `eliminated` (`team_stats.playoff_finish` set). The finish is written by `closePlayoffRound` when
  the round closes, so right after the player's playoff loss the card still shows that game as
  `weekDone`, with no off-week reason.
- **The bracket.** `getPlayoffBracket(seasonId)` (`packages/website/game/server/data/season/`) reads
  every round's games and the seeds; `BracketGrid` renders it on the Schedule screen. The Central
  (`app/play/dashboard/page.tsx` → `HqPage` → `HqContent`) shows `SeasonCompleteView` and
  `SeasonHonors` once the season is completed, and no bracket.

## Decisions

### R1. Every playoff game without the player's team is decided by the seeded week player

- **Decision**: a playoff round's `scheduled` games that do not involve the player's team are
  decided by the same `weekGamePlayer` the live game uses, stored as decided plays, and revealed:
  progressively while watched, all at once by the advance. `simulateGameQuick` no longer plays
  playoff games from the Central's flow.
- **Rationale**: FR-013 and FR-015 need one result per game whatever the path. The decided plays
  are that result, written once and only revealed afterwards: watching, skipping to the end,
  leaving and advancing all show the same rows. The week player is seeded per game and snap, so the
  result does not depend on when the round is decided.
- **Alternatives**: seed `simulateGameQuick` with `seedFromGameId` (rejected: it plays a different
  engine path from the decided plays, so a watched game and an advanced one could still differ);
  decide the whole playoffs at once when they start (rejected: the next round's matchups are only
  known when a round closes, and reseeding needs the results).

### R2. The advance decides the round's scheduled games before revealing it

- **Decision**: `advanceSeasonWeek` takes an optional week player. When given, and the week is a
  playoff week with no live game of the player in it, it decides the week's `scheduled` games and
  saves them (`saveDecidedPlays`) before `revealWeekToEnd`. The site's `advanceWeek` action passes
  `liveGameFacade().weekGamePlayer`. The Central's flow stops sending playoff games to
  `simulateRemainingGames`; regular-season weeks keep today's path (FR-016).
- **Rationale**: one place decides, so the round-by-round advance, the shortcut and watching all
  produce the same games (FR-015). Deciding happens outside the locked transaction, as at the live
  kickoff; `saveDecidedPlays` only moves games still `scheduled`, so a race with a watch start keeps
  the first decision.
- **Alternatives**: a separate "decide round" call from the client before each advance (rejected:
  two calls where one does, and a client that skips it would bring back the random path).
- **Express**: `scheduleController` calls `advanceSeasonWeek` without a week player and keeps
  today's behavior; it is local-only and leaving (`specs/018-backend-in-production`).

### R3. "Simulate the rest" is a client loop of advances, one round per call

- **Decision**: the shortcut calls the `advanceWeek` action once per remaining round, with
  `via: 'simulate_rest'`, naming each week it closes, until the transition is `season_completed`.
  The card shows "Playing the <round>..." between calls. On a refusal or error it stops and shows the
  failure with "Try again", which continues from the season's current week.
- **Rationale**: each call stays one round long, far from the function time limit (a round is at
  most 6 games decided in memory, less than the 15 a regular-season kickoff decides). The advance
  already refuses a closed week, so two tabs or a double press cannot close a round twice (FR-003,
  FR-007, edge cases). It matches the spec's assumption that the shortcut runs while the player stays
  on the Central.
- **Alternatives**: one server action looping over the rounds (rejected: four rounds in one request,
  and a failure half-way gives the client no progress to show).

### R4. Who is "out", and when the choices appear

- **Decision**: `buildWeekCard` gains `playoffChoices: { simulateRest: boolean; watch: boolean } |
null`, set only while the season is in the playoffs and the current week is `weekDone` for the
  team:
  - out (no seed, a recorded finish, or the team's game of the current round completed as a loss):
    both `true`;
  - its bye as the 1 seed: `watch` only;
  - otherwise `null`.
- **Rationale**: counting the just-lost game makes the issue's "eliminated in the Wild Card reaches
  the champion with one click" true from the card that shows the loss, without waiting for the
  advance to record the finish. The rule stays in the hub domain, next to `offWeekOf`.

### R5. The full bracket on the Central once the season is completed

- **Decision**: `app/play/dashboard/page.tsx` reads `getPlayoffBracket(season.id)` when the hub's
  season is `completed` and hands it down to `HqContent`, which renders a "Playoff bracket" block
  with the existing `BracketGrid` (it scrolls sideways inside its own block on a phone).
- **Rationale**: FR-006 (clarified: on the Central, for every player). It reuses the Schedule's read
  and grid, so the two screens cannot disagree.
- **Alternatives**: adding the bracket to the hub snapshot built in `@endzone/league` (rejected: the
  site already has the read; the snapshot would duplicate it).

### R6. Analytics

- **Decision**:
  - `week_advanced` gains `via: 'card' | 'simulate_rest' | 'watch'` (server).
  - New server event `playoff_watch_opened`: `view: 'round' | 'game'`, `playoff_round`, `game_id`
    (null for the round), `joined: 'kickoff' | 'in_progress' | 'final'`. Sent by `watchRound` and
    by the watch page.
  - New server event `playoff_watch_ended`: `view`, `playoff_round`, `game_id`, `ended_by: 'watched'
| 'skipped_to_end'`. Sent by the tick or snap that revealed the last final, or by the "to end"
    actions. A watch opened and never ended was left.
  - `feature_used` gains `central.simulate_rest` and `central.watch_games`.
  - Engagement dashboard: "Como quem está fora termina os playoffs" (`week_advanced` by `via`),
    "Jogos assistidos por rodada" (`playoff_watch_opened` by `playoff_round` and `view`), "Como as
    transmissões terminam" (`playoff_watch_ended` by `ended_by`).
- **Rationale**: principle VI and the spec's Measurement; the funnel and outcome events come from
  the server.

### R7. The round screen reveals the week on a client-paced round clock

- **Facts**: decided plays carry `elapsed_start`, game-clock seconds since kickoff (0 to 3,600 in
  regulation, more in overtime). `revealWeekGames(tx, week, until)` reveals every game of the week
  up to the same clock, and `readWeekScoreboard` already reads each game's score, clock, last
  scoring team and last highlight for the live game's ticker. The live screen is driven by
  `playSnap` / `kickoff` / `finishGame`, which change a live game and require the player's own team;
  `getGamePage` refuses any game without it.
- **Decision**: watching is a round clock, not a game. New actions in `game/server/actions/watch/`:
  - `watchRound({ week })`: the round to open. If the week has `scheduled` games, decide them (R2's
    decide step); if every game of the week is completed, advance it (`via: 'watch'`) and decide the
    next round. Answers the round's state, or `{ seasonComplete: true }`, or a refusal when the
    team plays in the new round.
  - `watchTick({ week, until })`: with the season row locked, reveal the week up to
    `min(until, the round's last play + 1)` and answer the round's state: every game's line (score,
    quarter, clock, possession, status), the scoring plays revealed since the clock the client sent
    last, and the round's clock (`revealedUntil`, the latest revealed `elapsed_start` + 1). A
    `until` at or behind `revealedUntil` reveals nothing and answers the state (a second tab, a
    retry): the round only moves forward.
  - `watchRoundToEnd({ week })`: the same up to every game's final.
- **Pace**: the client sends a tick every 500 ms. At the default speed a tick moves the clock 20
  game seconds, so regulation (3,600 s) takes 180 ticks, 90 s. Speeds ×0.5, ×1, ×2. A tick that
  answers a touchdown holds the next one for 1.2 s (a field goal, 0.6 s), so the feed can be read.
  Measured Wild Card rounds score in 20 to 26 ticks with a touchdown and 13 to 24 with a field goal,
  so a round with holds runs about 115 to 135 s, and the one-game Super Bowl about 95 s, within
  SC-002a's band.
- **Rationale**: one shared clock is exactly how the week already moves along the player's live game,
  so every game advances together as on Brasfoot. The decided rows are each game's result, written
  once, so watching only reveals them (FR-013). Locking the season row serializes two tabs and the
  advance (R9), so no play is copied into `plays` twice (FR-014).
- **Alternatives**: a timer on the server revealing on its own (rejected: nothing runs between
  requests in production; the client paces, as for the live game); polling the scoreboard while the
  server reveals per wall-clock time (rejected: the speed control and the touchdown hold need the
  client to choose the clock).

### R8. Opening one game reuses the broadcast with a spectator provider

- **Facts**: `GamePlayProvider` (173 lines) only slices `useGameEngine` (944 lines) into five
  contexts; the display (`BroadcastMain`, scoreboard, field, play-by-play, `WeekScoreboard`) reads
  those contexts, and the controls (`BroadcastControls`, `PauseModal` with `TacticalPrompts`,
  `TacticalDecisionToasts`, `GameFinalModal`) are props of `BroadcastMain` and `BroadcastOverlays`.
- **Decision**: `app/play/watch/[gameId]/page.tsx` opens one game. Its `watchSnap({ gameId, ordinal
})` takes the game's next unrevealed decided play and reveals the week up to its start
  (`elapsed_start + 1`), so the round moves with it; `watchToEnd({ gameId })` reveals up to the
  game's final. A stale `ordinal` answers the game as it stands. A separate `SpectatorPlayProvider`
  fills the five contexts from a small `useSpectatorEngine` (modules under the 100-line hook limit)
  paced with the live game's `getPlayDelay` and `replayLength`. `LiveGameBroadcast` gains a
  spectator mode: play/pause, speed, **Skip to end**, **Simulate the rest** and **Back to the
  round**; no pause-modal tactical prompts, coach toggle, decision toasts, FAST SIM or coin toss.
  `useGameEngine` is not touched.
- **Rationale**: the owner kept the broadcast as a way in from the round. Revealing by the opened
  game's next play keeps the round's clock shared, so going back to the round screen finds every
  game where it is (FR-010).

### R9. Revealing to the end locks the season row too

- **Decision**: `revealWeekToEnd` locks the season row (`for update`) inside its transaction before
  revealing, as the watch actions do.
- **Rationale**: the advance reveals the week outside its main transaction; without the lock, an
  advance and a `watchTick` or `watchSnap` in flight could both copy the same decided plays into `plays`. With it,
  the second waits and finds them revealed. The player's own live game is unaffected: watching is
  only offered in a week without it.

### R10. Ball paths of an opened game's plays come from the stored row

- **Facts**: `decided_plays` keeps the play row, scores, clock and the highlight, but not the ball's
  path the live screen animates. `playPathOf` builds it from play type, result, yard line, yards
  gained and scoring; the engine's air yards, run side and kick details are optional inputs.
- **Decision**: build each watched play's path with `playPathOf` from the row, without the optional
  details. No migration.
- **Rationale**: the field still shows every play's run, pass or kick and every highlight; the only
  loss is the exact depth of a pass's air yards and the side of a run, which the player cannot
  check against anything. Storing paths would need a column in `decided_plays` for a cosmetic gain.

### R11. Playoff game ids are derived from the season, the round and the matchup

- **Facts**: `insertRound` (`league/services/season/stages/insertRound.ts`) gives every playoff game
  a random `uuidv4` when its round is scheduled, and each decided snap is seeded by the game's id.
  So once a round is scheduled its games are fixed whatever the path, but the next round's ids,
  drawn at the advance, are new random numbers: two paths from the same state would play the
  Divisional round with different seeds.
- **Decision**: `insertRound` derives each id with `uuidv5` from `<seasonId>:<round>:<homeTeamId>:<awayTeamId>`
  under a fixed namespace. The id stays a UUID and unique (one season per id, one game per
  matchup and round).
- **Rationale**: FR-015 and the issue's "o mesmo resultado com a mesma seed" across the whole
  playoffs, not only the round already scheduled. The season-equality test (T057) restores one
  database dump three times, so the same season id gives the same playoff ids on every path.
- **Alternatives**: seeding by round and teams instead of the id (rejected: the week player seeds
  by game id everywhere, live game included; changing that touches the live engine).
