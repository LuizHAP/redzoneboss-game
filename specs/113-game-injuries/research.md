# Research: Injuries in Games

Code read on 2026-11-29 in the worktree `.worktrees/red-113` (branch
`lpansarini/red-113-lesoes-nos-jogos`, `main` with RED-114's `market` news type, HEAD `e8d65b9f`).
Paths are under `packages/`. One measurement run was made on the engine's own seeded games (D1);
its script was a throwaway test and is not in the tree.

**Measurement run.** 200 seeded games of `MatchEngine` (`seed` 1 to 200, league-average mock
rosters of 75, the engine's realism fixture). For every collision play (below) the run counted the 22
players on the field by position group, then drew injuries over those plays with a separate
generator, as the build will. It measures the rule only: the plays themselves were not changed by
the draws. It stands for the real game's exposure, minus the bench.

The spec left five points to the plan (the per-play chance and weights, how a hurt player leaves in
each path, storage, the Central's input and the news cap). D1 to D6 settle the engine side, D7 to
D9 storage and the weeks, D10 to D14 the rest. D15 lists what the owner should look at.

---

## D1. The chance of an injury, the weights, the weeks and the names

**Decision**: one pure rule in the engine package, `injuries/`, with these constants:

- **Exposure**: a collision play exposes the players of the 22 on the field. Each one carries a
  weight by position group; the play's chance is `INJURY_RATE_PER_WEIGHT` times the sum of the 22
  weights, and the player hurt is picked among the 22 by the same weights.
- `INJURY_RATE_PER_WEIGHT = 0.0006`.
- **Weights per player on the field**: WR 1.3, TE 1.3, DB (CB, FS, SS) 1.3, RB and FB 1.3, LB
  (OLB, MLB, ILB) 1.2, DL (DE, DT, NT) 1.0, OL 0.75, QB 0.6, K 0.3. P has the weight of K but is
  never on the field of a collision play (D3).
- **Weeks out**: one draw on `[0, 1)`: below 0.45 is 1 week, below 0.60 is 2, below 0.75 is 3, below
  0.90 is a number from 4 to 8 (a second draw, uniform), the rest is "season" (`weeks: null`).
  That is the spec's 45% / 30% (15% + 15%) / 15% / 10%.
- **Names**: ankle, hamstring, concussion, shoulder, knee, torn ACL. A short and a long list
  decide: weeks 1 to 3 draw from ankle, hamstring, concussion, shoulder, knee; 4 to 8 from
  hamstring, shoulder, knee; season is torn ACL or knee. Age and ratings, the `injury` rating
  included, are not read.

**Evidence** (the measurement run, 200 games, `INJURY_RATE_PER_WEIGHT = 0.00063`):

| Quantity                                    | Measured                                                               | Success criterion  |
| ------------------------------------------- | ---------------------------------------------------------------------- | ------------------ |
| Collision plays per game                    | 146.75 (138.8 scrimmage, 7.9 kick returns)                             | n/a                |
| Weighted exposure per game                  | 3,470.6, so 2.2 injuries per game at 0.00063                           | n/a                |
| Injuries per team per game                  | 1.22                                                                   | SC-001: 0.8 to 1.5 |
| Mean weeks out (season counted as 9)        | 2.89                                                                   | SC-002: 2.5 to 4.5 |
| Season-ending share                         | 9.6%                                                                   | SC-002: 5% to 15%  |
| Injuries per 1,000 slot exposures, by group | WR 1.02, RB 0.92, DB 0.88, LB 0.86, TE 0.85, DL 0.72, QB 0.51, OL 0.46 | SC-003 order       |

The build uses 0.0006 (about 1.04 per team game expected; 1.22 was the run's sample, whose own
spread is about 0.05). The seasons count a season-ending injury as the weeks left of the season in
SC-002's mean; the test draws the week of the injury uniformly over 1 to 17, which gives about 9.

**Rationale**:

- A per-play chance by weight means one number (`INJURY_RATE_PER_WEIGHT`) moves the league's rate
  and the weights only move who is hurt. SC-001 and SC-003 are then two knobs, not one.
- 146.75 collision plays and about 3,500 weighted exposures per game make the arithmetic plain:
  2.2 injuries a game (1.1 per team, SC-001's basis) is 0.015 a play, and the per-weight rate is
  that figure divided by the exposure, so it moves only with the plays' mix.
- The weeks split is the spec's own (FR-002) and its mean is inside SC-002 with room.

**SC-003 is read per slot.** The spec says "injuries by position group follow the NFL ranking per
team game". Read as group totals, a TE (one slot) would have to out-rank the OL (five slots), which
no source supports; the NFL ranking the spec lists is by rate per player. The test therefore
compares injuries per slot exposure, and the table above is in that unit. See D15.

**Alternatives considered**:

- _The `injury` (durability) rating or age as a weight_: rejected, FR-002 says they do not change the
  chance, and the rating stays at its 2% to 7% share of the overall.
- _A flat chance per play for every player_: simpler, but loses SC-003's position order.
- _Group totals as the position rule_ (a weight per group, split among its slots): rejected, see
  above; it would also make one TE as hurt-prone as five OL together.
- _Drawing the weeks from a table of NFL durations by injury_: no public source gives the full
  distribution (spec Assumptions), so a table would claim a precision it has not got.

---

## D2. Seeding: a separately salted generator in every path

**Decision**: the injury draw never reads the game's own generator.

- **Worker path** (the live game and the week's other games): per draw, `createRandomGenerator`
  from `(seedOf(gameId, worker.playCount, worker.seedVariation ?? 0) ^ INJURY_SALT) >>> 0`, as
  `liveSketch.ts` does with `SKETCH_SALT`. A kickoff return uses `INJURY_KICKOFF_SALT` instead, since
  a kickoff after a score runs before `playCount` moves and would repeat the scoring play's draw.
- **Instant engine path**: one generator for the game, created at the start from
  `(rng.getSeed() ^ INJURY_SALT) >>> 0` and drawn in play order.

The salts are two constants next to the rule (`injuries/injurySalts.ts`).

**Evidence**:

- `seedOf` (`services/backgroundGameSimulation/snapSeed/snapSeed.ts`) is FNV-1a of
  `gameId#snap[~variation]`, and `seedForChange` (facade, line 749) rebuilds the play generator and
  `worker.rng` from it for every change. Any extra `rng.next()` inside a snap shifts every later
  roll of it, which is the spec's finding. With its own generator a draw consumes nothing.
- `playCount` is the same number whether the game is played snap by snap (`playLivePlay`) or by
  `finishInOneChange`, which sets `seedForChange(worker, snap)` before each play. A draw seeded by
  `playCount` and not by `snap` therefore gives the same injuries in both (SC-005).
- The instant engine's generator advances with the plays, so its seed at creation is the game's
  seed whatever `options.seed` was (`createRandomGenerator(undefined)` takes `Date.now()`, and
  `getSeed()` reads it back).

**Rationale**: the plays before a game's first injury, and every game with no injury, play exactly
as today. The base-roster seeded suites keep their snapshots (D13).

**Alternatives considered**: drawing from `worker.rng` after the play (shifts every later roll of the
snap, rejected); seeding by `snap` (the `finishInOneChange` loop and the snap-by-snap path agree on
`snap`, but a restarted live game that re-runs a snap would also agree, so both work; `playCount` was
chosen because the week's other games, which have no snap number outside `decideGame`'s loop, also
have it).

---

## D3. Which plays draw, and who is exposed

**Decision**:

- **Draw on**: `run`, `pass`, `screen`, `draw`, `play_action`, `qb_sneak`, and a kickoff that is
  returned (not a touchback, not a touchdown-less onside). Never on `kneel`, `spike`, `field_goal`,
  `extra_point`, `two_point`, or a `punt` (spec Edge Cases).
- **Exposed**: the 22 on the field of a scrimmage play: the offense's QB, RB1, WR1 to WR3, TE and the
  five OL, and the defense's two DE, two DT, two OLB, MLB, two CB, FS, SS (the ids of
  `starters.offense` and `starters.defense`, de-duplicated, `rb2` left out because he is not on the
  field of a play the model draws). For a kickoff return: the receiving team's offense starters,
  the kicking team's defense starters and its K.

**Evidence**:

- `SKILL_PLAYS` in `playExecution/sharedEnginePlay.ts` is `run, pass, screen, draw, play_action,
qb_sneak, kneel, spike`; `isSkillPlay` is the funnel both worker paths use. The collision set is
  that minus `kneel` and `spike`.
- The engine resolves kickoffs in one place per path: `simulateKickoff` in `matchEngine.ts`
  (both the factory and the deprecated class) and `applyKickoff` in the facade, "every kickoff path
  funnels through here" (its own comment). A returned kickoff reads `kickoff.isTouchback` and
  `returnYards`.
- Starters are the only players the play generator reads (`offense.players.find(id)` by starter id,
  `playGenerator/runPlay/ratings.ts`, `passPlay/helpers.ts`), so a bench player can only be hurt after
  he has replaced a starter.

**Consequence**: P is never hurt in this release (no punt, no return unit), K only on kickoffs. SC-003's
"K and P the lowest" holds with K and P together at the bottom. A kickoff's exposure is
11 + 11 + 1 and uses the same weights.

**Alternatives considered**: drawing on punts (the spec forbids it); drawing on every snap including
kneels (forbidden); drawing on the whole roster per play (bench players do not play, so they cannot
be hurt, spec Assumptions).

---

## D4. Instant engine: how the hurt player leaves (`createMatchEngineInstance`, `MatchEngine`)

**Decision**: the engine uses its already declared hooks.

- `SimulationConfig.enableInjuries` stays `false` by default in both constructors; it gates the
  draw. `simulateGame` sets it to `true` when the game's season has a career (D6).
- After a collision play the engine calls `drawPlayInjury` (the pure rule). When it returns an
  injury: the hurt player's `SimulationPlayer.injury` is set (`type` the name, `severity`: `minor`
  for 1 week, `moderate` for 2 to 3, `severe` for more or the season, `gamesOut` the weeks or 99), an
  event of type `'injury'` is logged (`details`: the `GameInjury`), and the team's
  `roster.starters` is chosen again with `determineStarters` over `roster.players` that have no
  `injury`. The roster object is the one the play generator reads on the next play, so the change
  needs no other wiring.
- The `GameInjury` list is returned on `SimulationResult.injuries`.
- The deprecated `MatchEngine` class gets the same call. It is not used in production but the
  realism suites use it (`scoringRealism.integration.test.ts`), and a second copy of the rule is not
  allowed, so both call the one function.

**Evidence**: `enableInjuries: false` is in both constructors (`matchEngine.ts` lines 154 and 833)
and nothing reads it; `SimulationEventType` already has `'injury'` and `'substitution'`;
`SimulationPlayer.injury` is declared, never set. `engine/src/roster/starterSelector.ts` is the
engine's own copy of `determineStarters`, with the same result as the league's
(`league/src/services/instantGame/determineStarters.ts`; the diff is only form), so the engine can
choose again without importing the league.

**Rationale**: the draft's idea of "the hurt player leaves and the backup enters" needs the starters
chosen again, and only the engine knows when. Reusing `injury`, `'injury'` and `enableInjuries`
means no new type for the instant path and the base-roster games stay untouched by default.

**Alternatives considered**: a new `injuries` option instead of `enableInjuries` (a second switch for
one behavior); removing the hurt from `roster.players` (the play log and box score look players up
by id after the game, so they must stay).

---

## D5. Worker path: the live game, the week's other games, the fast forward

**Decision**: one funnel, `drawWorkerInjury(worker, playType, playResult)`, called right after
`executePlay` in `playLivePlay` and in `playBackgroundPlay`, and one for returns inside
`applyKickoff`. It builds the 22 from `worker.sharedHomeRoster` / `sharedAwayRoster`, draws with the
worker's seed (D2) and, on an injury:

1. appends a `GameInjury` to `worker.injuries` (kept in the game's situation, below);
2. sets `injury` on the hurt `SimulationPlayer` in the worker's shared roster;
3. chooses the starters again (`determineStarters` of the engine, over the players with no
   `injury`) and the worker's `homeQB`/`awayQB` and the top RBs and WRs lists
   (`homeRBs`, `homeWRs`, ...) the same way `assignRosters` does, from a function both now call
   (`skillGroupsOf`, extracted from `assignRosters`);
4. marks `worker.rostersChanged`.

The draw is only made when `worker.drawInjuries` is true, set by `loadPlayersForWorker` when the
season has a career (D6). It also saves the hurt game's injuries once.

- **The live game keeps new starters with its situation.** `saveLiveGame` writes `rosters` only on
  the insert (`runLiveChange`: `record === null ? rostersOf(worker) : undefined`; the `onConflict`
  set leaves it out). It gets a `rosters` argument that is written on the conflict too, and
  `runLiveChange` and `finishInOneChange` pass `rostersOf(worker)` when `worker.rostersChanged`. The
  hurt players are inside those rosters (`injury` on the `SimulationPlayer`), so a later snap, a
  restart of the process or a reopened page reads who is out. `Situation` gets an optional
  `injuries` list (zod `injuries: z.array(...).optional()`) so the game's injuries survive the same
  way and a game saved before this release parses with none (FR-015).
- **The week's other games** are decided in memory by `decideGame` with the same worker. After the
  last snap the injuries of the game ride on the `isFinal` row of `decided_plays` (a new nullable
  `injuries` jsonb column, D7) and `revealWeekGames` writes them when it finalizes the game. Nothing
  shows before the reveal because nothing is written before it (FR-010).
- **The fast forward and `advanceSeasonWeek`** only reach the worker through the facade
  (`fastForwardWeek` calls `executeLiveOpeningKickoff`, `finishLiveGame`, `decideWeekGames`;
  `advanceSeasonWeek` calls `decideRoundGames` and `revealWeekToEnd`), so they draw with no change.
- **The instant `simulateGame`** is D4; it is used by the Central's "simulate" actions
  (`simulateRemainingGames`, `simulateGame` action).

**Evidence**: `playLivePlay` and `playBackgroundPlay` both call
`this.playExecutionService.executePlay(worker, ..., call)` and then `trackTeamStats`,
`savePlayToDatabase`. The worker state machine, `chooseBackgroundPlay`, the pass and run logic all
read `worker.homeQB`, `homeRBs`, `homeWRs` and the shared rosters, so those, and only those, must
change when a starter leaves (`nflPassLogic.ts` line 61, `nflRunLogic.ts` line 61,
`nflScreenDrawLogic.ts`). `fieldStarters.ts`/`placePlayers` already fills an empty slot for the
picture; with the starters chosen again the slot is never empty.

**Rationale**: the injury changes `rosters` (what the worker plays with) and `injuries` (what is
saved), which is the split `live_games` already has: rosters once, situation each change.

**Alternatives considered**: keeping the hurt ids only in the situation and filtering at each snap
(every reader of `sharedHomeRoster.starters` would filter, and the sketch would draw the hurt
player); re-reading the roster rows each snap (a read per snap that the design avoids on purpose,
see the comment in `lockLiveGame`).

---

## D6. A game with no career draws no injury

**Decision**: injuries are drawn only when `rosterScopeOfSeason(db, seasonId).careerId !== null`:
`loadPlayersForWorker` sets `worker.drawInjuries`, `simulateGame` sets `enableInjuries`. The base
league (the Express's base roster, the migration's 2026 season) is untouched.

**Evidence**: `rosterOf` is the one reader of players, with `careerPlayers` for a career and
`players` for the base; a game with no career has nowhere to keep an injury (FR-004; spec Edge
Cases). `seededLiveGame.test.ts` plays `GAME = 99a970b3-...` of the base season: its snapshot
`__snapshots__/seededLiveGame.week.json` has no career, so it does not change (D13).

---

## D7. Storage: a new `injuries` table and one column

**Decision**: one migration, written by `yarn db:generate` from the schema (a new file, never an
edit of an applied one; the newest today is `20261128185104_season_cards.sql`):

1. a new table `injuries` (`packages/database/src/schema/injuries.ts`), career-scoped, with the
   columns in `data-model.md`;
2. `decided_plays.injuries` jsonb, nullable.

Both are additive, so the release still running during the deploy reads the same tables and
writes nothing to them (`docs/DATABASE_MIGRATIONS.md` rule 2 is not triggered). The table has
`enableRLS()` like every table and an index on `(career_id, team_id)` and on `(career_id, player_id)`
for the Roster, the loads and IR, and `career_id` is a foreign key to `careers`, so
`deleteCareers` gets a step (`deleteInjuryRows`) in `deleteLiveAndPlayRows` or next to it, as
the earlier migration `career_delete_foreign_key_indexes` shows is needed.

**Rationale**:

- An injury belongs to the career (FR-004), which has its own copy of each player
  (`careerPlayers`); a column on `career_players` would carry only the open one and lose the history
  the news and the analytics read ("hurt in week 3 with 5 weeks out", the game, the name).
- A table keeps one row per injury, written once at the game's final, so its `unique(game_id,
player_id)` makes a retried finalization a no-op.

**Alternatives considered**:

- _Columns on `career_players`_ (`injuryWeeksLeft`, ...): no history, no game id, no news source,
  and the row is rewritten by trades and aging.
- _An `injured` status on the player_: the status is the roster's (active, IR...); a hurt active
  player is still active and counts toward the 53 (spec Edge Cases).
- _A "pending" row written at the injury for the week's other games_: every reader would have to
  skip it. The jsonb on the final decided row is read by one function.

---

## D8. Weeks: closing a week, once, and healing at the new season

**Decision**:

- `closeWeekInjuries(tx, careerId, seasonId, week)` runs in `advanceSeasonWeek` after
  `generateWeekNews` (the news reads the injuries as they were drawn) and before
  `removeOtherGamesPlays`. One statement: for the career's open injuries with `week < closingWeek`
  and `counted_week < closingWeek` it sets `weeks_left = weeks_left - 1` and
  `counted_week = closingWeek`; a row that reaches 0 is `healed`. Season-ending rows do not move.
- An injury of week W with N weeks out has `weeks_left = N` from the game to the close of week W + 1.
  It misses weeks W + 1 to W + N and is back in W + N + 1, so the stored `return_week` is
  `week + weeks_out + 1` and never moves (the modal's "Expected back: Week 9" for week 3 and 5 weeks).
- `healCareerInjuries(tx, careerId)` runs in `runOffseason` right after `openNextSeason`: every open
  row of the career becomes `healed` (FR-007).

**Evidence**: `advanceSeasonWeek` runs `generateWeekNews`, `recordWeekJob`, `recordWeekPress`,
`recordWeekPoints`, `runWeekMarket`, `runWeekTrades`, then `removeOtherGamesPlays` in one
transaction; it holds `FOR UPDATE` on the season, and a second request for the same week is refused
or a no-op (`currentWeek < season.currentWeek - 1`). `counted_week` makes the decrement idempotent
even if two closes reach it (FR-005, spec Edge Cases "two closes").

**Rationale**: the playoffs and the bye weeks are weeks like the others, so a decrement per closed
week gives "a bye still counts" (spec) with no special case, and an injury of the last regular week
carries into the playoffs as the NFL has it.

**Alternatives considered**: computing `weeks_left` at read time from the injury's week and the
season's current week (no write, but the playoffs' week numbers and the offseason make the arithmetic
wrong, and "stop at zero" needs a rule anyway); decrementing in `finalizeGame` (a team's game is
not every week: bye).

---

## D9. Who plays: loads leave the hurt out, IR players stay out

**Decision**: the hurt are left out where players are chosen for a game.

- `loadWeekRosters` (`weekRosters/weekRosters.ts`) and `prepareTeamRoster` (`instantGame/`) add the
  players with an open injury of the career to the `where` as an exclusion
  (`notInArray(roster.id, openInjuredIds)`), read once per call by `openInjuredPlayerIds(db,
careerId)`. The scope's `careerId` null reads nothing.
- Because both read only `status = 'active'` today, a player on IR never plays (unchanged).
- A hurt active player keeps `status = 'active'` and counts toward the 53 until he is moved
  (spec Edge Cases).
- A player traded or released while hurt keeps the row (it is keyed by `player_id`).

**Evidence**: `loadWeekRosters` filters `roster.status = 'active'`; `prepareTeamRoster` the same
with `eq(roster.status, 'active')`; the live game loads its rosters once at the opening kickoff.

**Alternatives considered**: filtering in `buildTeamRoster` (the player list would still hold the
hurt, and `players` is what the play log looks up); an `injured` column on the roster view
(`rosterOf`), which would put it in every query in the league.

---

## D10. The Central's lineup strength

**Decision**: `LineupPlayer` gets `injured?: boolean`. `lineupStrength` first drops the injured. If
any player marked `isStarter` was dropped, the lineup is chosen with `determineStarters` among the
healthy (as the games choose); otherwise the existing rules apply. `hubSnapshotService.loadPlayers`
adds `injured` from `openInjuredPlayerIds`.

`loadTeamRatings` (`services/job/loadTeamStrength.ts`), which ranks teams for the coach's
expectations, is not changed: the spec asks only for the Central's matchup (US5).

**Evidence**: `startingPlayers` prefers `isStarter` marks and only then `determineStarters`; with
a hurt marked QB and no change, his backup would be absent from the average, not replace him, so
US5's "computed with the backup QB" needs the second rule.

---

## D11. Injured reserve

**Decision**: the rules sit in the league's roster service, so the action and the modal share them.

- **Place on IR** (`status` to `injured_reserve`): refused when the player has no open injury and his
  current status is not already `injured_reserve`. Accepted with one: `injuries.ir_week` is set to the
  season's current week.
- **Activate** (from `injured_reserve` to `active`; to `inactive` and `practice_squad` too): for a
  player whose injury row of the current season has an `ir_week`, refused while the row is open
  (`weeks_left > 0`, or season-ending) and while `currentWeek - ir_week < 4`; the message names what
  is left, "3 weeks left on the injury" or "2 more weeks on IR". A row of an earlier season is
  ignored (`runOffseason` healed it). A player on IR with no injury row (the ones already there) is
  unchanged, as is a healed player past his 4 weeks.
- The other teams never place anyone on IR (nothing in the league's AI does).

**Evidence**: `RosterService.updatePlayerStatus` validates through
`RosterValidationService.validateRosterEligibility`, which today only checks limits; it is the one
function `setPlayerStatus` reaches (`game/server/actions/roster/setPlayerStatus.ts`), and it takes
the roster scope (`createRosterService(db, scope)`), so it knows the career.

`currentWeek - ir_week >= 4` counts the closes of `ir_week` to `ir_week + 3`, four of them, the
NFL's minimum, from the week the player was placed.

**Rationale**: the modal's "Place on IR is available" and "Can't activate yet" are then the same
messages the server returns.

---

## D12. Injury news

**Decision**: a new pure rule `injuryNews` in `domains/news/rules/injury/`, one more entry in
`RULES` of `buildWeekNews`, reading `WeekNewsInput.injuries` (the week's rows) and
`WeekNewsInput.yourTeamId`. The type is `injury`, added to `NEWS_TYPES` (after `market`) and to
`NEWS_TYPE_LABELS` ("Injury") and `NEWS_FILTER_LABELS` ("Injuries"). A story is written when the injured
player started his game and (a) is out 4 weeks or more or for the season, or (b) is a QB, or (c) is on
the coach's team. Importance 2 for a QB or a season-ending injury, 1 for the rest. `subject` is the
injury's id, so the dedupe key `<season>:<week>:injury:<injuryId>` makes a second close add
nothing, and `factKey` is `injury:<injuryId>`. The title names the player and the injury
("Chris Godwin Jr. out for the season with a torn ACL"), the body the team and the weeks.

It competes inside the existing cap: `buildWeekNews` sorts by importance, then by type, then by
subject and cuts at 12. The `injury` type name sorts before `performance`, `record`, `result`, so
at an equal importance injuries would win every tie. The sort gets one line so that `injury` sorts
last among equals (a constant rank), leaving the other types' order as it is.

**Evidence**: `generateWeekNews` is the only writer of game news, in `advanceSeasonWeek`, and its
input has the week's games, lines, players and teams but no injuries and no career team. The
`player_ids` of the row link the player's page through the existing `NewsTitle`. `league_news.type`
is text, so no migration.

**Volume**: about 35 injuries a week league-wide; the injured always started the game or came
on for a starter; the share costing 4 weeks or more (25%) and QBs (about 5%) give about 8 to 10 stories
a week before the cap. They all have importance 1 or 2 and lose ties, so results and performances
of the same importance keep their places and the cap holds. A simulation test measures the count (D15).

**Cap (decided unattended; owner to confirm)**: at most 4 injury stories per week, most important
first (importance, then subject), applied before the overall cut at 12, so injuries never crowd the feed.

**Alternatives considered**: no sub-cap (the first draft, replaced by the cap above); injury stories outside the cap like RED-114's `market` (the spec says they compete for the 12).

---

## D13. The live play-by-play line and the reopened game

**Decision**:

- The `LivePlayView` (`backgroundGameSimulation/types.ts`) gets `injuries: LiveInjuryView[]`: who
  was hurt on that play (`playerId`, `playerName`, `side`, `teamId`, `position`, `injury`, `weeks`).
  `executeLivePlay` and `finishLiveGame` return the injuries their request drew.
- The client turns each into a `SimulationEvent` of type `'injury'` placed after its play
  (`injuryEventOf` in `lib/gamePlay/backendPlayEvents.ts`). `playRowOf` (`lib/gamePlay/playRow.ts`)
  gives it `tone: 'injury'` and the line "{Name} is hurt ({injury}) and will not return."
  `PlayByPlayList` draws the red dot and the "Injury" chip of the board in place of the yards tag.
- A reopened game: `LiveGameRead` gets `injuries` with the `playCount` each was drawn after;
  `savedPlayLog` (`lib/gamePlay/savedPlayLog.ts`) inserts the events at their place.
- No pause, no popup, no substitution prompt: nothing in the game's state machine changes.

**Evidence**: the board `LiveInjury.dc.html` draws the injury as its own `<li>` with the `Injury`
chip (`#f87171` text, `#dc2626` dot) where the yards tag goes, and the text "Chris Godwin Jr. is
hurt (knee) and will not return."; `PlayByPlayList` reads a `PlayRow` from `playRowOf`, so the
`tone` and `tag` are the only extension; `SimulationEventType` already has `'injury'`.

**Rationale**: the play table has an enum `play_type` with a check constraint and `plays` is what
player and team statistics are computed from; an injury is not a play, so it must not be a row there.

**Alternatives considered**: a `plays` row with type `injury` (breaks `calculatePlayerStatsFromPlays`
and needs a check-constraint migration); appending the text to the play's description (not its own
row as the board draws, and a reopened game could not tell it apart).

---

## D14. Measurement

**Decision**: the spec's Measurement section stands.

- `player_injured` (server): sent by the live actions (`playSnap.ts`, `finishGame.ts`) for each
  injury of the coach's team in the response's `injuries`, with `position`, `weeks` (the number, or
  `'season'`) and `starter`.
- `roster_status_changed` gains `injured: boolean`, computed in `setPlayerStatus` from the player's
  open injury before the move.
- `feature_used` gains `roster.injured_player` in `featureCatalog.ts`, sent when the modal of a hurt
  player opens.
- `engagementDashboard.ts` gets two charts: injuries of the coach's team per week by `weeks`
  (`player_injured`, breakdown `weeks`), and the IR moves split by `injured` (the existing chart on
  `roster_status_changed` gets the breakdown `injured` as a second chart so the old one stays).
  `news_filtered` already carries the type.

`catalogCoverage.test.ts` fails when an event is on no chart, so the chart and the event land
together.

---

## D15. What the owner should look at

1. **SC-003's unit.** Read per slot (D1). If the owner means group totals, the ranking cannot hold
   with a TE or QB, one slot each, above five OL; the weights would have to be per group.
2. **SC-006's premise.** The spec expects the seeded realism snapshots to change from the first
   injury. With no injury in a game with no career (D6), `seededLiveGame.week.json` (the base season)
   does not change at all, which is the stronger proof that the plays before an injury do not move.
   The change shows in a new career snapshot (T-tasks) and in the engine realism suites run with
   `enableInjuries: true`. The task still writes both on purpose.
3. **Injury stories and the cap.** About 8 to 10 stories a week reach the 12-slot list before it
   is cut. They rank 1 and 2 and sort behind other types at a tie (D12), so game news is not displaced
   by importance, but a week with many QB or season-ending injuries could fill the list with them.
   The simulation test records the count; a sub-cap is the owner's to ask for.
4. **Returns.** The spec's edge case lists "returns" among the plays that can draw an injury, so
   returned kickoffs do (D3); punts never. P is then never hurt and K rarely.
5. **"Starter".** The player in the game's starting lineup at kickoff; a backup who came on is not
   one, so his injury is news only on the coach's team or for a QB (`starter` is stored on the row).
6. **The unused `injury` rating** stays unused. The `severity` of `SimulationPlayer.injury` is set
   from the weeks but nothing reads it.
