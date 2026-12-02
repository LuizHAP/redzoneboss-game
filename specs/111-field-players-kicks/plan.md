# Implementation Plan: Players on the live field for kicks

**Branch**: `lpansarini/red-111-campo-com-jogadores-chutes-kickoff-punt` | **Date**: 2026-11-30 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/111-field-players-kicks/spec.md`

## Summary

RED-21 draws the 22 players on runs and passes. This feature draws them on the four kicks too: the
punt and the field goal (snaps), the extra point and the kickoff (follow-ups), and the opening
kickoff. The server lays each kick out around what the engine already decided (distance, return,
fair catch, touchback, make, miss and side, block, the receiving team's starting line) and sends it
as a `PlaySketch`, from a random stream apart from the game's, so no seeded result, statistic or
snapshot changes. The browser draws it with RED-21's field layer; the same kick is replayable when
it is a snap (punt, field goal), never when it is a follow-up (extra point, kickoff). Replay reports
the snap's real play type, and the engagement dashboard gets a chart by that type.

Four things the spec left to the code, decided here (details in [research.md](research.md)):

- A punt's worker result has no flags for touchback, fair catch or return touchdown, and no
  `sharedOutcome`; `executeNFLPunt` carries the three flags on `PlayResult.punt` (FR-009), and the
  punt sketch is built from them, not from `sharedOutcome`.
- The kick sketch is a second entry point of the `playSketch` domain (`sketchKick`), not a branch of
  `sketchPlay`: a kick has no formation choice by down and distance, no routes and different units.
- Follow-up kicks take a seed of their own from the request's `playCount`, the sketch salt for kicks
  and the follow-up's index, so the try and each kickoff of one request differ (FR-004).
- A follow-up highlight carries a sketch and a `followUp` mark, so `useSketchReplay` never keeps it
  (FR-013), and a `playType` so Replay reports the real type (Measurement).

## Technical Context

**Language/Version**: TypeScript (strict), React 19, Next.js App Router.

**Primary Dependencies**: none new. The drawing reuses RED-21's Canvas 2D layer
(`packages/website/game/components/liveGameUi/fieldPlayers`). The domain is pure TypeScript.

**Storage**: none. No migration. The sketches ride on the live play response and so on
`live_games.answer` (`unknown` JSON, no schema), which already keeps the last answer for an
idempotent resend of a snap. A request with a touchdown now carries up to four sketches (the snap,
the try, the kickoff and, after a return touchdown, a second try and kickoff), about 2 to 3 KB each.

**Testing**: Vitest. League: domain unit tests beside each file, integration tests in
`packages/league/src/services/backgroundGameSimulation/__tests__/` on the PGlite test database.
Website: Vitest project `game` (`yarn test:website`). Statistical rules as reference bands over
large samples, never exact values (constitution II).

**Target Platform**: the browser at `/play/game/[gameId]` (desktop and a 390 px phone, both themes);
the server code runs in the site's Server Actions.

**Project Type**: monorepo web application (Yarn workspaces): `shared`, `engine` (untouched),
`league`, `website`.

**Performance Goals**: a kick sketch is built once per live request with no database access; the
canvas keeps RED-21's frame budget (SC-005): no allocation per frame beyond the 22 positions.

**Constraints**: seeded results, statistics and snapshots unchanged (SC-002); the wait between snaps
after a kick or a touchdown within 10% of today's at fast and normal (SC-004); files within the style
guide (components 200 lines, services 150, hooks 100).

**Scale/Scope**: one sketch per kick, 22 players with 5 to 9 keyframes each.

**Validation limits / contract status / design source**: no field is written by the UI and no
Core API is involved. The design source is the artboards named in the spec (see Design source below).

## Design source

The artboards are on the Design canvas "Redzone Boss Admin"
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira", beside RED-21's
`Live · Campo com jogadores` boards. The build follows RED-21's LiveField look
(`specs/021-field-players-canvas`) and these boards, referenced by title:

- `Live · Kickoff com jogadores` (line-up, ball in the air, return, touchback variant)
- `Live · Punt com jogadores` (return, fair catch and touchback variants)
- `Live · Field goal com jogadores` (good, no good, blocked; the extra point is the same board from
  the 15)
- a phone version in the light theme (its title is set when it is drawn; the quickstart and tasks
  name it by "the phone artboard `Live · Punt com jogadores, celular, tema claro (RED-111)`" until then)

Where a board and the engine disagree on a spot, the engine wins (constitution IV).

## Constitution Check

_Gate: passes before research and again after the design below._

- **I. Spec-driven from Linear**: every file below maps to an FR (table in tasks.md). No refactor
  outside the lines a task touches: `fieldStarters.ts` only exports `best`, `sketchFrame.ts` only
  skips the `rusher` label, `replayLength.ts` and its callers only gain `speed`.
- **II. Tested rules**: each rule ships a test, first. Unit: depth-chart picks, unit sizes and
  positions, landing and return end for every punt and kickoff variant, the make, miss side and block
  of field goals and extra points, determinism by seed. Integration: a live punt, field goal,
  touchdown with its try and kickoff, the opening kickoff, a safety's free kick and a half's kickoff
  carry sketches; a seeded game gives identical results with the kick sketches on and off (SC-002).
  Every test is shown to fail with the change reverted (Polish). Reference bands where a rate is
  asserted, no exact values.
- **III. Code organization**: camelCase files named for what they do, no `index`, no barrel, types in
  `types.ts`, files under the limits. The domain is split by kick (`puntUnits.ts`, `puntMotion.ts`,
  `kickoffUnits.ts`, `kickoffMotion.ts`, `placeKickUnits.ts`, `placeKickMotion.ts`) so none passes 150
  lines.
- **IV. Server-authoritative**: the server lays out every player and the ball in the offense's yard
  lines (kicking team as `offense`), from the engine's decision and a separate seeded stream. The
  browser only interpolates and draws; a kick without a sketch shows today's ball-only scene, never a
  made-up line-up. The punt flags are read from the engine's result, never inferred from yards.
- **V. Isolated environments**: no database change, no migration; manual tests on the local stack.
- **VI. Measured features**: no new event; `live_play_replayed.play_type` carries the real type;
  one chart "Replays do lance por tipo de jogada" next to `live_replays_by_speed`; `/finish-issue`
  runs `/sync-dashboards`.

No violation, so Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/111-field-players-kicks/
├── spec.md
├── plan.md              # this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── kickSketch.md    # what the server sends with a kick
│   └── fieldDrawing.md  # what the browser does with it: highlights, replay, timing, events
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/shared/src/types/
└── playSketch.ts                     # + kick formations, alignments and roles

packages/league/src/domains/playSketch/
├── types.ts                          # + KickInput (kickoff, punt, place kick)
├── kickConstants.ts                  # new: the spots and the timeline of a kick
├── sketchConstants.ts                # + KICK_SALT
├── fieldStarters.ts                  # export `best` (already there, private)
├── kickPlayers.ts                    # new: kicker, punter, snapper, holder, returner from the depth chart
├── kickUnits.ts                      # new: fills a unit's slots from a roster, the way fieldStarters does
├── kickMotionKit.ts                  # new: converge, chase and hold keyframes shared by the kicks
├── puntUnits.ts / puntMotion.ts      # new
├── kickoffUnits.ts / kickoffMotion.ts# new
├── placeKickUnits.ts / placeKickMotion.ts  # new: field goal and extra point
├── sketchKick.ts                     # new: builds the PlaySketch of a kick
└── *.test.ts                         # one beside each new file

packages/league/src/services/backgroundGameSimulation/
├── types.ts                          # PlayResult.punt, FollowUpPlayView.sketch, LiveKickoff.sketch
├── playExecution/nflSpecialTeamsLogic.ts   # executeNFLPunt carries the punt flags
├── liveKickSketch.ts                 # new: seeds and rosters of the live request, calls sketchKick
├── backgroundGameSimulationFacade.ts # snap path, applyKickoff, executeExtraPoint, two-point (null)
└── __tests__/kickSketches.integration.test.ts   # new
packages/league/src/services/watchGame/watchedPlayViews.ts   # sketch: null on follow-ups

packages/website/game/
├── lib/gamePlay/{types.ts,fieldHighlights.ts,routineHighlight.ts,replayLength.ts,openingKickoff.ts,openingReplay.ts}
├── lib/gamePlay/playSketch/{sketchFrame.ts,sketchTiming.ts}
├── hooks/{useHighlightSequence/useHighlightSequence.ts,useFieldReplay/useFieldReplay.ts}
├── components/liveGameUi/broadcastFieldCard/{useSketchReplay.ts,broadcastFieldCard.tsx}
├── components/liveGameUi/fieldVisualization/{fieldVisualization.tsx,components/sketchBigWord/sketchBigWord.tsx}
└── (tests beside each file)

packages/website/lib/analytics/dashboards/
├── engagementDashboard.ts            # + chart live_replays_by_play_type
├── engagementDashboard.test.ts
└── __snapshots__/existingDashboards.test.ts.snap
```

**Structure Decision**: the existing layout. The kick sketch is a league domain beside RED-21's
(`playSketch/`), the live request's seeding sits beside `liveSketch.ts`, and the drawing reuses the
field layer without a new component. The engine package is untouched.

## Design

**Shared type** (`packages/shared/src/types/playSketch.ts`): `SketchFormation` gains `kickoff`, `punt`,
`field_goal`; `SketchAlignment` gains `kickoff_return`, `punt_return`, `field_goal_block`; `SketchRole`
gains `kicker`, `punter`, `returner`, `rusher`. No new field: `air` is the ball's flight (leaves the
foot, lands), `ball` its path, `players` always 22 with `route: false`, the kicking team on `offense`
in its own yard lines (the extra point uses the field goal formation and block alignment).

**Domain** (`packages/league/src/domains/playSketch/`): `sketchKick(input, random)` takes a
`KickInput` (kickoff, punt or place kick) plus the two rosters and returns a `PlaySketch`, or null for
an input it cannot lay out.

- `kickPlayers.ts`: the kicker (`k`), punter (`p`), long snapper (`ls`), holder (the punter) and
  returners (`kr`, `pr`) from `SpecialTeamsStarters`; a missing one takes the best fitting player
  (`best` of `fieldStarters.ts`), a kick or punt always crediting the outcome's own id when given.
- `kickUnits.ts` + `*Units.ts`: the slot tables of the six units (kickoff, kickoff return, punt, punt
  return, field goal, field goal block) and the fill from a roster by position preference, skipping
  the injured and any player already placed.
- `*Motion.ts`: the keyframes. Punt: snap to the punter, the kick, the flight, then the return, the
  fair catch (returner stands), the touchback (ball rolls on into the end zone) or the return
  touchdown; kickoff: the run-up, the flight, the return to `100 - startingYardLine` (0 for a
  touchdown), or the roll into the end zone; place kick: the snap and hold, the kick, and the flight
  to the end line inside the uprights (`y` within 3 yards of the middle), outside the named side (the
  lane the ball-only scene uses, 36% or 64% of the width), or a rusher reaching the ball at the line.
- Every roll (jitter, which rusher, the coverage lanes) comes from the `random` given.

**Server** (`packages/league/src/services/backgroundGameSimulation/`):

- `executeNFLPunt` adds `punt: { isTouchback, isFairCatch, isReturnTouchdown }` to the `PlayResult`
  (the three come from `resolvePunt`'s result); nothing else changes in that function.
- `liveKickSketch.ts`: `liveKickSnapSketch(worker, recordedType, playResult)` for a punt or a field
  goal (seed `seedOf(gameId, playCount) ^ SKETCH_SALT`, the snap's own, as `liveSketch`) and
  `liveKickFollowUpSketch(worker, kind, input)` for a try or a kickoff (seed
  `seedOf(gameId, playCount) ^ KICK_SALT ^ imul(followUps.length, 0x9e3779b1)`, as the injury draw
  does with its own salt). Neither reads `worker.rng`. A worker with no rosters, and a background week
  game (`followUps` not set, no live opening kickoff), gets null.
- The facade: the snap path takes `liveSketch(...) ?? liveKickSnapSketch(...)`; `applyKickoff` builds
  the kickoff's sketch from the kicking and receiving teams it is given, before `drawKickoffInjury`,
  and puts it on its `FollowUpPlayView` and on the `LiveKickoff` it returns; `executeExtraPoint` builds
  the try's; the two-point try keeps `sketch: null`; `watchedPlayViews` sets `sketch: null`.

**Website** (`packages/website/game`):

- `lib/gamePlay/types.ts`: `LiveFollowUpPlay.sketch?`, `FieldHighlight.playType?` and `followUp?`.
- `fieldHighlights.ts` and `routineHighlight.ts`: a snap's highlight carries `playType`; a follow-up's
  carries its `sketch`, `playType` and `followUp: true`. `openingKickoff.ts` and `openingReplay.ts` pass
  the opening kickoff's sketch.
- `replayLength.ts`: `replayMsOf(highlight, speed)` gives a kick sketch 4.2 s at detailed (the
  line-up in full), else today's length; `replayPause`, `useHighlightSequence`, `useFieldReplay`,
  `fieldVisualization.tsx` and `sketchBigWord.tsx` pass the speed. Fast and normal are unchanged.
- `useSketchReplay.ts`: never keeps a highlight marked `followUp`; reports `kept.playType` as
  `play_type`.
- `sketchFrame.ts`: the `rusher` role is not labelled (the server names no blocker).
- The hover, the colors, the reduced-motion rule and the field's layers are RED-21's, unchanged.

**Analytics**: no new event. `live_play_replayed.play_type` is the real type (`run`, `pass`,
`screen`, `draw`, `play_action`, `qb_sneak`, `punt`, `field_goal`); one chart by `play_type` in
`engagementDashboard.ts`.

## Complexity Tracking

No constitution violation to justify.
