# Implementation Plan: Players on the live field

**Branch**: `lpansarini/red-21-campo-2d-com-os-jogadores-na-partida` | **Date**: 2026-11-21 | **Spec**:
[spec.md](spec.md)

## Summary

After the engine resolves a run or a pass, the server sketches the play: the 22 starters on the
field, a formation and a defensive alignment, the routes, and each player's and the ball's keyframes
from the snap to the end spot. The sketch uses the outcome the engine already decided (yards, result,
air yards, run and pass side, the credited passer, receiver or carrier, tackler, sacker or
interceptor) and a random stream of its own, so no result changes. It rides on the live play to the
browser, which draws it on a canvas layer over today's field, replays the last play at normal speed
or in slow motion, and shows who a player is on hover or tap.

## Technical Context

TypeScript, React 19, Next.js, Vitest. No new dependency: the drawing uses the browser's Canvas 2D.
No database change: the sketch lives in the live play response and in `live_games.answer`, which
already stores the last answer for an idempotent replay of a snap. The engine (`packages/engine`) is
untouched; the sketch is a pure domain in `packages/league/src/domains/playSketch/`, its type in
`packages/shared/src/types/playSketch.ts`, and the drawing in `packages/website/game`. Scale: one
sketch per snap, about 2 KB (22 players with a few keyframes each).

## Constitution Check

- I: every file maps to an FR; today's DOM field, end zones and lines stay; only the replay layer of
  the covered play types changes.
- II: each rule is a pure function with a test: formation and alignment slots, routes that end at the
  catch spot, the end spot equal to the line of scrimmage plus the yards, the named players equal to
  the credited ones, the same snap seed giving the same sketch, and the frame at any moment. SC-002
  is proven by the existing seeded game snapshots staying unchanged.
- III: files under the size limits; no `index`, no barrel; types in `types.ts`.
- IV: the server decides every position and keyframe; the browser only interpolates between the
  server's keyframes and never draws a player the sketch does not hold. A play without a sketch shows
  today's ball path.
- V: no migration.
- VI: `live_play_replayed` (browser), features `live.replay` and `live.player_hover`, one chart.

No violation, so no Complexity Tracking.

## Design

**Shared type** (`packages/shared/src/types/playSketch.ts`): `PlaySketch`, `SketchPlayer`,
`SketchKey`, `SketchRole` (data-model.md). Coordinates are offense-relative like `yardLine`: `x` in
yards from the offense's goal line (-10 to 110), `y` in yards from the offense's left sideline (0 to
53.3); `t` from 0 (line-up) to 1 (end), with the snap at `SNAP_T`.

**Domain (pure, `packages/league/src/domains/playSketch/`)**

- `sketchConstants.ts`: `SNAP_T`, field width, slot spacing, the salt of the sketch's random stream.
- `formations.ts`: offensive formations (shotgun, singleback, I-form, under center for a sneak) as
  slots relative to the ball, chosen by play type and down and distance with the random stream.
- `alignments.ts`: defensive alignments (base 4-3 and nickel) as slots, matched to the formation.
- `fieldStarters.ts`: the 11 and 11 starters from `SimulationTeamRoster.starters` mapped to slots,
  with number, name, position and rating; a missing starter takes the best player at the position.
- `routes.ts`: each eligible receiver's route keyframes; the targeted receiver's route ends at the
  catch spot (`airYards`, `passSide`), the others pick from a small route tree by depth.
- `runPath.ts`: the carrier's keyframes through the side the play went (`runSide`), ending at the
  line of scrimmage plus the yards; the blockers step forward.
- `defenseMotion.ts`: rush, coverage and pursuit keyframes; the credited tackler, sacker or
  interceptor ends at the spot.
- `sketchPlay.ts`: builds the `PlaySketch` from the outcome, the rosters, the line of scrimmage and
  the random stream; returns null for the play types outside FR-001.

**Server** (`packages/league/src/services/backgroundGameSimulation/`)

- `SimulationPlayer` gains an optional `number`, filled where the live game's rosters are built.
- `playExecution/sharedEnginePlay.ts`: after `resolvePlay`, call `sketchPlay` with a generator seeded
  from `seedOf(gameId, snap)` and the sketch salt, and put the result on `PlayResult.sketch`. The
  worker's own `rng` is never read, so every roll the game makes is the same as before.
- `backgroundGameSimulationFacade.ts`: `LivePlayView` gains `sketch: PlaySketch | null`, copied from
  the play result; the website's `LivePlay` type gets the same field.

**Website (`packages/website/game`)**

- `lib/gamePlay/playSketch/sketchFrame.ts` (pure, tested): the positions of the 22 players and the
  ball at a moment `t`, flipped to the field's orientation (`attacksRight`), the ball's height in the
  air, the routes drawn so far, and the named labels due at `t`.
- `lib/gamePlay/playSketch/sketchTiming.ts`: the length of the automatic play per speed (fast starts
  at the snap and lasts about as long as today's replay; detailed holds the line-up), and slow motion.
- `components/liveGameUi/fieldPlayers/`: the canvas layer over the field (`fieldPlayers.tsx`,
  `useSketchClock.ts`, `drawSketch.ts`, `playerTip/`), drawn in the field's own box; it replaces
  `HighlightReplay` for a play with a sketch and leaves it for one without.
- `broadcastControls`: a Replay button and a Slow motion toggle, enabled while a sketched play is the
  last one; the engine's existing replay pause keeps the next snap waiting until the replay ends.
- Reduced motion draws the end frame only; the field's height and colors stay as today.

**Analytics**: `live_play_replayed` (`speed`, `play_type`), features `live.replay` and
`live.player_hover` (once per game), one chart in the engagement dashboard.

## Project Structure

```text
specs/021-field-players-canvas/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
└── contracts/playSketch.md

packages/shared/src/types/{playSketch.ts,simulation.ts}
packages/league/src/domains/playSketch/*
packages/league/src/services/backgroundGameSimulation/{types.ts,backgroundGameSimulationFacade.ts,
  playExecution/sharedEnginePlay.ts}  and the live roster builder (SimulationPlayer.number)
packages/website/game/{lib/gamePlay/playSketch,lib/gamePlay/types.ts,
  components/liveGameUi/fieldPlayers,components/liveGameUi/fieldVisualization,
  components/liveGameUi/broadcastMain/.../broadcastControls}
packages/website/lib/analytics/*
```

**Structure Decision**: the existing monorepo layout; the sketch is a league domain beside the play
path (`playPath.ts`), whose ball spots it agrees with.
