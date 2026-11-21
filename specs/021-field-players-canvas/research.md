# Research: Players on the live field

Read on `main` at `d1f57cb9`.

## 1. Where the play details come from

- **Decision**: the server builds a `PlaySketch` right after `playGen.resolvePlay` in
  `sharedEnginePlay.ts`, from the `PlayOutcome` (yards, result, `airYards`, `runSide`, `passSide`,
  `primaryPlayerId`, `secondaryPlayerId`, `defensivePlayerId`), the offensive call (pass depth, run
  direction), both `SimulationTeamRoster`s (their `starters` name the 22 on the field) and the line
  of scrimmage.
- **Rationale**: the owner chose the server (2026-11-21); constitution IV forbids the browser from
  inventing a play. Everything that decides the result is already in the outcome; the sketch only
  adds where the others stand and run.
- **Alternatives**: the engine choosing formations and routes inside `resolvePlay` (touches the
  rolls and the calibration; out of scope); the browser deriving them (rejected by the owner).

## 2. The random stream

- **Decision**: a `RandomGenerator` seeded with `seedOf(gameId, snap)` mixed with a fixed sketch salt,
  created for the sketch and dropped after it. The worker's `rng` and the play generator's salted
  streams are never read.
- **Rationale**: the same snap always gets the same sketch (FR-005, the idempotent replay of a snap
  returns the stored answer anyway), and no roll of the game moves (FR-003). The seeded game
  snapshots in `__snapshots__/` are the proof: they must stay byte for byte the same.

## 3. Formations and alignments

- **Decision**: a small set, chosen with the stream:
  - offense: shotgun 11 personnel (most passes, third and long), singleback 11 (runs, play action),
    I-form 21 (short yardage runs), under center tight for a sneak; the starters fill the slots, the
    second back slot takes `rb2` or the TE.
  - defense: base 4-3 against two backs or a sneak, nickel against three receivers; the alignment's
    slots come from `DefensiveStarters` (two corners and a nickel from `cb2` when `dt2` or `olb2` is
    missing).
- **Rationale**: varied enough to read as football, no playbook to tune. The starters already exist
  (`determineStarters`), so the players drawn are the ones who play.

## 4. Routes and runs agree with the narration

- **Decision**:
  - the targeted receiver's route ends at the catch spot: line of scrimmage plus `airYards`, at the
    lane of `passSide` (left 0.28, middle 0.5, right 0.72 of the width, as `replayScene` does), then
    runs on to the end spot (line of scrimmage plus `yardsGained`);
  - an incomplete pass lands at the same spot with nobody running after it; an interception is caught
    there by the credited defender, who runs back the `returnYards`;
  - a sack ends at the line of scrimmage plus the (negative) yards with the credited defender on the
    QB;
  - a run goes through the gap of `runSide` and ends at the line of scrimmage plus the yards, met by
    the credited tackler.
- **Rationale**: SC-001; the ball's keyframes match the `PlayPath` the field already shows, which has
  its own tests against the narration.

## 5. Drawing

- **Decision**: a `<canvas>` layer sized to the field box, over the DOM turf, end zones and lines,
  drawn with `requestAnimationFrame` and device pixel ratio; HTML for the hover label. Today's
  `HighlightReplay` stays for plays without a sketch.
- **Rationale**: the issue names Canvas; 22 moving players plus routes redraw cheaply there, while the
  existing turf and its tests stay. The example page (https://claude.ai/artifact/JEhFCnUKQbUsaK7Hn9ziGR)
  runs the same approach smoothly at phone width.

## 6. Timing and replay

- **Decision**: fast plays the sketch from the snap in about today's routine length (1.2 to 2 s);
  detailed holds the line-up then plays it in about 4 s, inside today's detailed delay. Replay plays
  the last sketch again from the line-up; slow motion multiplies the length by 2.2. While a replay
  runs, the engine's replay pause (`useGameEngineReplayPause`) holds the next snap.
- **Rationale**: SC-005 keeps the pace within 10% of today.

## 7. Hover

- **Decision**: a pointer within the dot's radius plus 6 px picks the nearest player; the label shows
  number, name, position, rating and team; a tap does the same and a tap elsewhere closes it. Every
  sketch player carries those five fields, so the label needs nothing else.
- **Rationale**: FR-013, from the owner after the example.

## 8. Not covered here

Punts, field goals, kickoffs, extra points, two-point tries, kneels and spikes keep today's scene;
watched and reopened games have no sketch; the TV perspective is RED-76 and the Kick Cam RED-80.
