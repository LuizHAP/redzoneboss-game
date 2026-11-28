# Research: Fast-Forward a Test Career to a Scenario

Code read on 2026-11-28 at `5464a418` (the spec's commit on top of `origin/main` `a3e76c27`). Paths
are under `packages/`. One measurement run was made on PGlite (D4); the trust figures in D7 and D8
come from the pure job functions run over loss patterns, not from the database.

## D1. Where the seed variation lives

- **Decision**: in the saved live situation, as an optional `seedVariation` field of
  `live_games.situation` (jsonb). No migration.
  - `seedOf(gameId, snap, variation = 0)` in
    `league/src/services/backgroundGameSimulation/snapSeed/snapSeed.ts` keeps today's string
    `` `${gameId}#${snap}` `` for variation 0 and hashes `` `${gameId}#${snap}~${variation}` ``
    otherwise.
  - `BackgroundGameWorker` gains `seedVariation?: number`. `seedForChange` in
    `backgroundGameSimulationFacade.ts` reads it: `seedOf(worker.gameId, change, worker.seedVariation ?? 0)`.
  - `toSituation` writes `seedVariation` only when it is above 0, and `applySituation` restores it,
    so every path that continues a game (Sim to End, snap by snap, a reopened page) plays it with
    the variation it was kept with.
  - The variation applies from the first snap after the opening kickoff. The kickoff (snap 0) and
    the game's modifiers (`sharedModifiers`, drawn at the kickoff and kept in the situation) stay
    on today's seed, so the kickoff, and the week's other games decided with it, are played once.
- **Rationale**:
  - A game's seed is `(gameId, snap)` today and `live_games` already keeps `snap` next to the
    situation. The variation is the third input, kept with the other two. The row stays after the
    game; it is only deleted with the career (`careerDeletion/deleteLiveAndPlayRows.ts`).
  - Variation 0 hashes exactly the string hashed today, and the field is absent from the situation
    when it is 0. Normal play is byte-identical, so the seeded snapshot
    (`seededLiveGame.test.ts`, `__snapshots__/seededLiveGame.week.json`) and the seeded suites do not
    change (FR-006, SC-003).
  - `situationSchema` is a plain `z.object`, which strips unknown keys. The release still running
    during a deploy reads a steered game's situation without error (it drops the field, and a
    steered game is completed, so it is never continued by that release).
  - The other seed users are not touched: `seedFromGameId(game.id)` in `workerUtils.ts` and
    `liveGameWorkerFactory.ts` seeds a new worker that `seedForChange` reseeds before any play, and
    `liveSketch.ts` salts `seedOf(gameId, playCount)` only to draw the field.
- **Alternatives considered**:
  - A `games.seed_variation` column: a migration and a schema change for a value only the admin
    tool writes, and the worker would read it from a second place. Rejected for the cost; it would
    only make steered games queryable, which the run's counters (D6) already cover.
  - A variation that also changes the kickoff: each attempt would redo the kickoff transaction,
    which decides and saves the week's other games (`decideWeekGames`, `saveDecidedPlays`). Undoing
    it would undo them too and replay them for nothing.

## D2. How a wrong attempt leaves no trace

- **Decision**: an attempt is `finishLiveGame(gameId, { seedVariation, keep })`. Its
  `finishInOneChange` transaction plays the rest of the game, flushes the plays, finalizes the game
  and reveals the week's other games as today, then calls `keep(tx, finalScore)` inside the same
  transaction. When `keep` answers false it throws a private `RejectedAttemptError`, the transaction
  rolls back, and `finishLiveGame` answers `{ kept: false, finalScore }`. The next attempt reloads
  the game from its locked `live_games` row, at the snap the kickoff left.
- **Rationale**:
  - Every write of the finish goes through the transaction: plays and game rows through the snap
    sink (`snapSink.ts`), the score, team records, player stats and team game stats through
    `finalizeGame(…, tx)`, the week's other games through `revealWeekGames(tx, …)`, the situation
    through `saveLiveGame(tx, …)`. Trust, news, press, market and trades are written only when the
    week closes (`advanceSeasonWeek`), after the kept attempt. A rollback leaves nothing (FR-005,
    SC-006).
  - The predicate runs after the week's other games are final in the transaction, so "seed 2 to 7
    after this game" (D7) can be checked against the real standings.
  - Measured: the rollback leaves the game `in_progress` at the kickoff's score, and the same
    variation replays the same final score every time (D4).
- **Alternatives considered**:
  - Deleting the attempt's rows afterwards: many tables, and easy to miss one.
  - Playing an attempt on a throwaway worker in memory and saving only the right one: the sink's
    finalization reads the plays from the database, so it would need a second path through
    `finalizeGame`.

## D3. Attempts per game, per call, and spreading a week over several calls

- **Decision** (`league/src/services/fastForward/scenario/scenarioAttempts.ts`):
  - `MAX_ATTEMPTS_PER_GAME = 40`;
  - `ATTEMPTS_PER_CALL = 10`;
  - `ATTEMPT_TIME_BUDGET_MS = 60_000`: no new attempt starts in a call once this much time has gone.
  - Attempt `n` (1-based) of a game uses variation `n - 1`, so the first attempt is the game a
    calendar run would have played. A kept game with variation 0 is not counted as steered.
  - When a call ends without the needed result, the week is not closed: the step answers
    `closed: { kind: 'pending', week }`, the mark keeps `steering: { gameId, tried }` and is
    touched, and the next call goes on from variation `tried`. After 40 attempts the run fails
    (FR-009). The game is then played out once on today's seed (`finishTeamGame`, as RED-96 does
    for a failed week), so no game is left in progress.
- **Rationale**:
  - SC-004: a call must stay under 100 s. Production figures (RED-96 research D5, spec 085): kickoff
    0.9 s, Sim to End 4.0 s. Ten attempts are about 40 s, plus the kickoff and the week's close,
    well under 100 s; the 60 s guard keeps a slow day under it too.
  - The mark lapses after 3 minutes without a touch (`FAST_FORWARD_LAPSE_MS`). Each call touches it,
    pending calls included, and a call lasts under a minute.
  - 40 attempts: a game with a 10% chance of the needed result is still missed in
    0.9^40 = 1.5% of games; at 20% it is 0.013%. The boards proposed 20 (0.9^20 = 12% at 10%).
    The event's `attempts` property records the real counts to size this later.
- **Alternatives considered**: 20 attempts in one call (too tight for a weak team that must win, and
  80 s of attempts on a slow day); a pure time budget without a count (not testable); closing the
  week with the wrong result and moving on (the scenario would be silently missed).

## D4. Measured cost per attempt (PGlite)

- **Setup**: a temporary league test (deleted after the run): a new career on `team-kc`, week 1,
  `executeLiveOpeningKickoff`, then five attempts, each `finishLiveGame` inside an outer transaction
  that throws at the end, then one kept `finishLiveGame`.
- **Result** (one run, 2026-11-28, this machine):

  | Part                                     | Time                          |
  | ---------------------------------------- | ----------------------------- |
  | Kickoff (with the week's other games)    | 231 ms                        |
  | Attempt rolled back (×5)                 | 388, 377, 352, 351, 358 ms    |
  | Attempt kept                             | 361 ms                        |
  | Final score of every attempt (same seed) | 17–20, five times out of five |
  | Game after the five rollbacks            | `in_progress`, 0–0            |

- **Reading**: an attempt costs about 0.36 s on PGlite, the same kept or rolled back. Production's
  4.0 s per Sim to End is about 11 times that (network round trips). A rolled-back attempt costs the
  same as a kept one, so D3's budget holds.
- **Not measured here**: the week's close (`advanceSeasonWeek`) and a whole scenario season. The
  scenario tests print their step times as RED-96's tests do (T020, T031).
- **Measured after the build** (2026-11-28, PGlite, the six run tests in parallel with the seeded
  suites): wild card 64.8 s, champion 63.9 s, eliminated divisional 70.3 s, conference 60.9 s,
  Super Bowl 47.9 s, fired 30.0 s. A season run is 17 to 21 calls with 28 to 40 attempts and 7 to
  12 steered games; fired stopped at week 8 (8 calls, 14 attempts). The slowest call was 7.9 s
  under that parallel load (5.2 s with the run tests alone, 24 to 32 s per file). At the production
  ratio of about 11, the slowest call is about 87 s, under SC-004's 100 s; alone it is about 57 s.

## D5. Stopping on a dismissal

- **Decision**: `fastForwardWeek` returns `dismissal` from `advanceSeasonWeek`'s answer (already
  there: `dismissal: job.dismissal`) in its step. Only the scenario step reads it: "fired" is reached
  at the first dismissal, and any other scenario fails with "o técnico foi demitido na semana N".
  Calendar runs ignore it, as today (FR-012).
- **Rationale**: `recordWeekJob` runs inside the week's close transaction and returns the dismissal;
  nothing new is read.

## D6. The scenario in the mark

- **Decision**: `FastForwardTarget` gains `{ kind: 'scenario', scenario }`, and `FastForwardMark`
  gains three optional fields: `steering` (`{ gameId, tried }` for a game still being attempted),
  `steeredGames` and `attempts` (totals for the run). All in `careers.fast_forward` (jsonb). No
  migration (spec Key Entities).
- **Rationale**: the mark already carries the target and is rewritten every step. Optional fields
  keep a mark written before the release readable.

## D7. Which result each regular-season game needs

- **Decision** (`scenarioNeed`, pure):
  - "fired": `loss`.
  - Playoff week of round `r`: `loss` when the scenario is "eliminated in r"; otherwise `win`
    ("alive in R" stops before round R's game is kicked off, D9).
  - Regular season, any scenario but the Wild Card ones: `win`.
  - Regular season, "alive in" or "eliminated in" the Wild Card:
    1. the team's game is the conference's last regular-season week (no game of a conference team
       is scheduled in a later regular week): `wildCardSeed`, met by any result after which the
       standings, computed in the attempt's transaction with `StandingsCalculatorService`
       (`calculateConferenceDivisions`, `calculatePlayoffSeeds`, the code `startPlayoffs` runs), give
       the team a seed from 2 to 7;
    2. the team lost its previous game: `win`;
    3. the team's win points (wins + ties / 2) are at least the best of another team of its
       conference: `loss`;
    4. otherwise `win`.
  - A tie meets neither `win` nor `loss`; it is one more attempt (spec Edge Cases). It can meet
    `wildCardSeed`.
- **Rationale**:
  - Winning every game seeds the team (spec Assumptions) and costs nothing to reason about.
  - A fixed loss pattern (every third game) leaves the team at about 11–5. In a conference whose
    best other record is lower, it would still be the 1 seed. Following the conference's leader keeps
    the team level with it or one game behind, and the last game is judged against the exact seeding.
  - Never two losses in a row keeps the losing-streak rule away: the job functions over 16 games
    (start trust 60, ranks 1 to 32, margins 1 to 21) give a lowest job score of 56 or more for one
    loss in three, against the rule's 3 scores under 20.
  - Known limit: in a conference whose leader stays near .500, a strong team ("contend" or
    "playoffs" goal) loses about every other game. The same functions show Black Monday then
    dismisses the coach (owner trust reaches 0 for ranks 1 and 8 at one loss in two). The run then
    fails with "o técnico foi demitido na semana 17" (FR-009); it is not silent.
- **Alternatives considered**: losing every third game (fails in a weak conference, above); losing
  until the team is out of its division's lead (seeds 5 to 7 only, more losses, more trust risk);
  writing trust values (excluded by the spec's Assumptions).

## D8. "Fired": when it is guaranteed

- **Decision**: lose every game of the team until `advanceSeasonWeek` writes a dismissal; the
  regular season closing without one fails the run ("a temporada regular terminou sem demissão").
- **Rationale**, from `gameTrust`, `dismissalRule` and `jobThresholds` over the 2026 schedule (16
  games, the empty week 17 closing the season), start trust 60, home and away in turn:
  - against an average opponent (rank 16) the streak rule dismisses at week 8 (rank 1, losses by 10
    or more) to week 15 (rank 32, losses by 1);
  - against the strongest opponents, a rank 32 team losing by 1 to 3 points is not dismissed by the
    streak rule but by Black Monday at week 17 (job score 21–25, under 30);
  - every combination tried ends dismissed by week 17. A loss never raises a meter (`bySign`), and
    each loss lowers the fans' meter by at least 1 and the owner's by at least 1.
  - It is not guaranteed when the coach starts with more trust than 60 (a later season, answered
    press effects that raised it), or when the 17 losses are all by 1 point against the strongest
    teams from a high start. Those cases end in the failure above, saying so.
- **The test** (`firedRun.test.ts`) uses `team-kc`: the job functions put a strong team's dismissal
  at week 8 to 11, so the run is about 9 to 12 weeks.

## D9. Stop points, refusals and failures

- **Decision**: three pure functions over a `ScenarioStanding` read once per step
  (`readScenarioStanding`: position, team seed and `playoffFinish`, whether the team's game of the
  current week is scheduled, the open dismissal, the records D7 needs):
  - `scenarioReached`:
    - "alive in R": season in the playoffs, current week is round R's, the team seeded with no
      `playoffFinish`, and its game of that week scheduled;
    - "eliminated in R": `playoffFinish` is R;
    - "champion": `playoffFinish` is `champion`;
    - "fired": the step wrote a dismissal.
  - `scenarioFailure` (after a step that closed a week):
    - a dismissal in any scenario but "fired";
    - "fired" and the season left the regular stage;
    - a playoff scenario and the team unseeded once the playoffs started;
    - a Wild Card scenario and the team the 1 seed;
    - a playoff scenario and the team eliminated in another round than R.
  - `scenarioRefusal` (at start, before the mark is taken):
    - an open dismissal;
    - the season completed;
    - "fired" outside the regular season;
    - a playoff scenario with the team eliminated or unseeded once the playoffs started;
    - round R already played (the current round is after R, or is R with the team's game completed);
    - a Wild Card scenario with the team the 1 seed in the playoffs;
    - "alive in R" already reached.
- **Rationale**: the same shape as `targetReached` / `targetRefusal`; pure functions are cheap to
  test case by case (SC-005).

## D10. The admin-only gate (FR-002)

- **Decision**: `startFastForward` refuses a scenario target with `not_allowed` when
  `career.ownerIsAdmin` is false, before the owner confirmation is read: "Cenários só rodam em
  carreiras de teste, de contas admin." `fastForwardStep` checks it again from the mark's target, so
  a career whose owner stopped being an admin mid-run fails its next step instead of steering. The
  screen hides the scenario choices on such a career and shows the line drawn on the board
  "…, carreira de jogador".
- **Rationale**: the server decides; the screen only reflects it. `ownerIsAdmin` is what RED-96's
  list already reads (`listCareers.ts`).

## D11. The event

- **Decision**: `admin_career_fast_forwarded` keeps its properties and gains:
  - `target: 'scenario'`;
  - `scenario`: `alive_wild_card` … `alive_super_bowl`, `eliminated_wild_card` …
    `eliminated_super_bowl`, `champion`, `fired`, or null for a calendar target;
  - `steered_games` and `attempts`: from the mark's totals, null for a calendar target.
  - `outcome` keeps its four values; an unreachable scenario is `failed`. Still `offDashboard`, so no
    dashboard change and no `/sync-dashboards`.
- **Rationale**: the spec's Measurement. Null for a calendar target, like `scenario`, so a 0 means a
  scenario run that steered nothing.

## D12. Test cost (FR-013, SC-001)

- **Decision**: six league runs from week 1, one per test file so Vitest runs them in parallel:
  - `wildCardRun.test.ts`: alive in the Wild Card, then eliminated in the Wild Card;
  - `championRun.test.ts`: alive in the Divisional, the Conference and the Super Bowl, then champion;
  - `eliminatedDivisionalRun.test.ts`, `eliminatedConferenceRun.test.ts`,
    `eliminatedSuperBowlRun.test.ts`: one each;
  - `firedRun.test.ts`: fired.
  - Each run is driven by `scenarioRunForTest` (the action's loop without the website), on
    `team-kc`, and checks what the scenario's screens read: seed, round results and
    `playoffFinish`, champion, or the open dismissal and its offers (`loadDismissal`).
  - Rollback, determinism and the attempt limits are tested on one game with small injected limits.
  - The website tests cover the gate, the refusals, the pending and failed steps and the event,
    without a full season.
- **Rationale**: an eliminated scenario ends the team's playoffs, so the three eliminations cannot
  share a run. Branching a PGlite database mid-season is not available in the test helpers.
- **Estimated cost**: a regular week is a kickoff (0.23 s), about 1.7 attempts for `team-kc` (0.36 s
  each) and the week's close (not measured, about 0.5–1 s). That is about 20–40 s per season run, so
  about 2–4 minutes of CPU over six files that run in parallel. The run tests print their step
  times; if the suite grows past that, the eliminated runs can start at the Wild Card from
  `recordsForTest` + `startPlayoffs`, which would need a spec change to SC-001 ("from week 1").

## D13. Cancel and lapse in the middle of a game's attempts

- **Decision**: `cancelFastForward` plays out a team game the run left in progress
  (`finishTeamGame`, today's seed) when the mark has `steering`, then clears the mark as today. A
  lapsed run (tab closed) leaves the game `in_progress` at the kickoff; the owner, an admin, continues
  it in the game like any live game, and a new run is refused until then (RED-96's "jogo em
  andamento" refusal).
- **Rationale**: RED-96 never left a game in progress between calls; pending steps can, and cancel
  is the one place an admin ends a run on purpose.
