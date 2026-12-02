# Research: Players on the live field for kicks

Read on 2026-11-30 on the worktree at `226acbfd` (`origin/main` `1d6cd021`). The spec's own
"What the code does today" is not repeated; these are the decisions the plan needed.

## 1. A punt's sketch input

- **Decision**: `executeNFLPunt` adds `punt: { isTouchback, isFairCatch, isReturnTouchdown }` to the
  `PlayResult` (a new optional field, `types.ts`). The punt sketch is built from `kickYards`,
  `returnYards`, `nextYardLine`, the three flags and the punter's `playerId`, all already on the
  result once the flags are added.
- **Rationale**: FR-009. Today the three facts live only in the description, and a punt has no
  `sharedOutcome`, which `liveSketch` needs. Reading the engine's own flags means the sketch never
  infers a touchback from a distance.
- **Alternatives considered**: inferring the flags from `nextYardLine` and `kickYards` (fails on a
  placed touchback, which also puts the receiver at the 20, and on a rolled punt); parsing the
  description (fragile, breaks on a copy change); routing punts through the shared engine's
  `resolvePunt` in `playGenerator` (a different resolver, would change seeded results).

## 2. Where the kick sketch lives

- **Decision**: `sketchKick(input, random)` in `packages/league/src/domains/playSketch/sketchKick.ts`,
  split by kick (`punt*`, `kickoff*`, `placeKick*`), beside `sketchPlay`. `sketchPlay` keeps returning
  null for kicks.
- **Rationale**: a scrimmage sketch chooses a formation by down and distance and draws routes; a kick
  has fixed units and none of that. One function for both would push `sketchPlay.ts` past 150 lines
  and mix two inputs.
- **Alternatives considered**: extending `sketchPlay` with kick branches (size, and its
  `SketchOutcome` pick does not carry a kickoff's fields); a client-side layout (violates
  constitution IV).

## 3. Seeds for kicks

- **Decision**: a snap kick (punt, field goal) uses the snap's own seed, `seedOf(gameId, playCount) ^
SKETCH_SALT`, as RED-21's `liveSketch` does (a request has one snap, so no collision). A follow-up
  kick (try, kickoff, opening kickoff) uses `seedOf(gameId, playCount) ^ KICK_SALT ^
Math.imul(followUps.length, 0x9e3779b1)`, `followUps.length` read before the follow-up is pushed.
- **Rationale**: FR-004. Every follow-up of one request shares `playCount`, so the index is the only
  difference; it is unique because it counts the follow-ups already pushed. `drawWorkerInjury.ts` does
  the same with its own salt. The salt keeps a follow-up from ever matching the snap's seed (the opening
  kickoff and the first snap both have `playCount` 0 on different requests).
- **Alternatives considered**: a counter on the worker (new state to persist); reusing the snap seed
  for follow-ups (the try and the kickoff would roll the same numbers, so their jitter would match).
  `seedVariation` is ignored, as RED-21's sketch ignores it: the sketch is a drawing, not a result.

## 4. Where the opening kickoff and the other follow-ups get their sketch

- **Decision**: `applyKickoff` builds it, from the `kickingTeam` and `receivingTeam` it is given (not
  from `worker.possession`, which the same function flips), before `drawKickoffInjury`, and puts it on
  both the `FollowUpPlayView` it pushes and the `LiveKickoff` it returns. `executeExtraPoint` builds
  the try's. The two-point try keeps `sketch: null`. A background week game builds none: the gate is
  `worker.followUps !== undefined` or the live opening-kickoff call.
- **Rationale**: FR-008; every kickoff path (opening, after a score, half, safety free kick) already
  funnels through `applyKickoff`. Building it before the injury draw shows the units that were on
  the field when the kick happened.
- **Alternatives considered**: building in the facade's response formatter (loses the kickoff's own
  `KickoffResult`, and the overtime correction of `isReturnTouchdown`); one sketch per request for all
  follow-ups (the three are separate highlights on the field).

## 5. Replay stays on the snap

- **Decision**: a follow-up's `FieldHighlight` carries `followUp: true`; `useSketchReplay` keeps a
  highlight only when it has a sketch and is not a follow-up.
- **Rationale**: FR-013 and Clarification 1. The hook's `if (shown?.sketch && shown !== kept)` would
  otherwise replay the kickoff after a touchdown.
- **Alternatives considered**: a `replayable` flag on every highlight (more fields, and RED-21's
  highlights would all need it); deciding by `kind` (a kickoff can be a `kickoff_touchdown`
  highlight).

## 6. `play_type` of `live_play_replayed`

- **Decision**: the snap's highlight carries `playType` (the server's `recordedType`); the hook sends
  it as is. A replayed punt reports `punt`, a field goal `field_goal`.
- **Rationale**: the Measurement section. The old `air ? 'pass' : 'run'` guess would call a kick's
  flight a pass.
- **Consequence**: runs and passes now report their own type (`screen`, `draw`, `play_action`,
  `qb_sneak` besides `run` and `pass`), so the old two buckets split. No history is rewritten; the new
  chart groups by the value as sent. `eventProperties.ts` keeps `play_type: string`.
- **Alternatives considered**: mapping every scrimmage type back to `run` or `pass` (hides which
  plays coaches review, which is the chart's point).

## 7. Timing at detailed

- **Decision**: `replayMsOf(highlight, speed)` returns 4200 ms for a highlight with a kick sketch at
  `detailed`, else today's value; `replayPause`, `useHighlightSequence`, `useFieldReplay`,
  `fieldVisualization.tsx` and `sketchBigWord.tsx` pass the speed. At fast and normal nothing changes
  (the sketch starts at the snap inside the replay's own length), so SC-004 holds; at detailed the wait
  after a touchdown grows by the extra point's and the kickoff's line-ups (the spec's accepted edge
  case).
- **Rationale**: `useHighlightSequence` moves on after `replayMsOf(highlight)` and then marks the
  sequence resting, which makes `FieldPlayers` jump to the end frame (`useSketchClock` returns 1 when
  `still`). A 4.2 s line-up under a 1.2 s or 2 s highlight would be cut short. The sketch's own run
  (`sketchRunOf`) already gives detailed 4.2 s.
- **Observation to confirm in the browser, not changed here**: RED-21's runs and passes at detailed
  look cut the same way (their highlight is 1.2 or 2 s under a 4.2 s run). Restricting the speed-aware
  length to kick sketches keeps this feature inside its scope; widening it to every sketch is a
  one-line change if the owner wants it (reported, not decided).
- **Alternatives considered**: a longer `HIGHLIGHT_REPLAY_MS` for everything (breaks SC-004);
  stretching the run at fast (breaks "start from the snap in today's length").

## 8. The block unit and the label

- **Decision**: the engine credits no blocker (`defensivePlayerId` is absent on a blocked kick), so
  the sketch picks a rusher from its own stream and lists him in `named` with role `rusher`, which
  the field does not label. Only the kicker or punter and the returner are labelled.
- **Rationale**: a label reads as a fact; putting a name the server did not decide on the field next
  to "BLOCKED" would be inventing one (constitution IV). The `named` entry still lets a test check
  that a rusher reached the ball. FR-007 allows no other label on a return.
- **Alternatives considered**: labelling the rusher (invents the blocker); leaving the rusher out of
  `named` (nothing to assert the ball was reached).

## 9. Depth chart gaps

- **Decision**: `kickPlayers.ts` takes the starter when the id exists in the roster, else the best
  remaining player by position preference, highest rating then id (`best` in `fieldStarters.ts`,
  exported): `ls` from `C`, `OG`, `TE`; `kr` and `pr` from `WR`, `CB`, `RB`, `S`; `k` and `p` from
  `K` and `P`. The holder is the punter. A credited id (the outcome's kicker or punter) is placed
  even when it is not the starter.
- **Rationale**: FR-006 and the spec's edge case; it is how `fieldStarters.ts` fills the other slots.
  The spec's draft "holder from the depth chart" does not hold: `SpecialTeamsStarters` has no holder.
- **Alternatives considered**: failing the sketch when a role is empty (every team without a long
  snapper in its depth chart would show the ball-only scene).

## 10. The kicker's and returner's side of the line

- **Decision**: the kicking team is the sketch's `offense` everywhere, in its own yard lines (a
  kickoff from 35, a punt from the line of scrimmage, a field goal from the line, an extra point from
  the 15). The returner runs toward x = 0 on a return. `attacksRight` is taken from the highlight's
  `offenseIsHome`, which is the kicking team for a follow-up and a snap alike.
- **Rationale**: it is how `playPathOf`, `kickoffPathOf` and `extraPointPathOf` already draw, so the
  tests can compare the sketch to those paths for agreement (SC-001, SC-006).
- **Alternatives considered**: the receiving team as `offense` on returns (breaks the paths'
  agreement and the colors, which `sketchColors` takes from the highlight's offense).

## 11. Spots that need care

- **Punt landing past the end line**: a placed touchback from deep in the opponent's half has
  `puntDistance` beyond the end line (`LOS + puntDistance` up to 120). The sketch clamps the landing
  to 110, as `kickPath` does with `onField`.
- **A rolled punt**: the engine's `puntDistance` is the distance to the goal line (it draws the full
  kick apart and discards it). The sketch lands the ball up to 8 yards short of the goal line, from
  its own stream, and rolls it into the end zone; the narration's "into the end zone" and the
  `TOUCHBACK` badge agree. The test asserts landing at most 100 and rest at least 100.
- **A kickoff touchback that lands in the field** (kick of 60 to 65 yards): lands at 95 to 100, rolls
  into the end zone, stops there; the start line is the server's (35 or 20).
- **Hold and snap spots**: hold 7 yards behind the line, an extra point snapped from 85 and held at
  78, the goalposts on the end line (110), as `playPath.ts` constants. The domain cannot import from
  `services`, so `kickConstants.ts` repeats the numbers; the live tests compare every sketch to
  `playPathOf`, `kickoffPathOf` and `extraPointPathOf`, so a drift fails a test.
- **A punter deep in his own end**: the punter stands at `max(-5, LOS - 13)`, the line-up never
  leaves -10 to 110 (`key()` clamps).
