# Tasks: Players on the live field

**Input**: `specs/021-field-players-canvas/` (spec.md, plan.md, research.md, data-model.md, contracts/playSketch.md, quickstart.md)

**Tests**: required by the constitution (II): every rule ships with a test, listed with its task.

**Format**: `- [ ] T### [P] [US#] Description with file path`. `[P]` means a different file with no dependency on an unfinished task.

## Phase 1: Setup

- [x] T001 Create `packages/shared/src/types/playSketch.ts` with `PlaySketch`, `SketchPlayer`, `SketchKey`, `SketchNamed`, `SketchFormation`, `SketchAlignment`, `SketchRole` per data-model.md
- [x] T002 [P] Add `number?: number` to `SimulationPlayer` in `packages/shared/src/types/simulation.ts` and fill it in `convertToSimulationPlayer` (`packages/engine/src/roster/playerConverter.ts`) from the player row's `number`; test in the converter's test
- [x] T003 [P] Create `packages/league/src/domains/playSketch/sketchConstants.ts`: `SNAP_T`, `FIELD_WIDTH = 53.3`, the lane of each pass side (0.28, 0.5, 0.72), slot spacing, `SKETCH_SALT`

## Phase 2: Foundational (blocks every story)

- [x] T004 [P] Create `packages/league/src/domains/playSketch/formations.ts` and its test: shotgun, singleback, I-form and under-center slots relative to the ball, chosen by play type and down and distance with the given random; every slot inside the field and behind or on the line
- [x] T005 [P] Create `packages/league/src/domains/playSketch/alignments.ts` and its test: base 4-3 and nickel slots beyond the line, matched to the formation (nickel against three receivers)
- [x] T006 [P] Create `packages/league/src/domains/playSketch/fieldStarters.ts` and its test: the 11 and 11 starters from `SimulationTeamRoster.starters` mapped to the slots with id, number, name, position and rating; a missing starter (no `wr3`, `dt2`, `olb2`) takes the best remaining player at the closest position; 22 distinct ids

## Phase 3: User Story 1 - See the play happen with the players (P1) MVP

**Goal**: a run and a pass shown with the 22 players, agreeing with the narration and the yards.
**Independent test**: a run and a completed pass end on the yard line the narration gives, with the named players drawn.

- [x] T007 [P] [US1] Create `packages/league/src/domains/playSketch/runPath.ts` and its test: the carrier's keys through the `runSide` gap to the line of scrimmage plus the yards (negative and touchdown runs included); the QB hands off; the blockers step forward
- [x] T008 [P] [US1] Create `packages/league/src/domains/playSketch/routes.ts` and its test: the target's route ends at the catch spot (line plus `airYards`, at the `passSide` lane) then runs on to the end spot; the other receivers' routes by depth; an incomplete pass ends at the catch spot; a screen catches behind the line
- [x] T009 [P] [US1] Create `packages/league/src/domains/playSketch/defenseMotion.ts` and its test: rush, coverage and pursuit keys; the credited tackler or sacker ends at the end spot, the credited interceptor at the catch spot and then runs the return
- [x] T010 [US1] Create `packages/league/src/domains/playSketch/sketchPlay.ts` and `sketchPlay.test.ts`: builds the `PlaySketch` for run, pass, screen, draw, play action and sneak outcomes (sacks and interceptions included), null for any other play type; tests: the ball's last key equals the line plus the yards and agrees with `playPathOf` for the same outcome; every `named` id is the outcome's credited player; the same seed gives the same sketch; 22 players inside the field
- [x] T011 [US1] Add `sketch?: PlaySketch | null` to `PlayResult` and `sketch: PlaySketch | null` to `LivePlayView` in `packages/league/src/services/backgroundGameSimulation/types.ts`; in `playExecution/sharedEnginePlay.ts` call `sketchPlay` after `resolvePlay` with a generator seeded from `seedOf(gameId, snap)` and `SKETCH_SALT` (never the worker's `rng`); copy it in `backgroundGameSimulationFacade.ts`; tests in `playPath.integration.test.ts` or a new `playSketch.integration.test.ts` (a live snap of a run and a pass carry a sketch, a punt does not)
- [x] T012 [US1] Add `sketch: PlaySketch | null` to `LivePlay` in `packages/website/game/lib/gamePlay/types.ts` and pass it through where the engine reads the play response (`useGameEngine.ts` and the play mapper); update the fixtures that build a `LivePlay`
- [x] T013 [P] [US1] Create `packages/website/game/lib/gamePlay/playSketch/sketchFrame.ts` and its test: players and ball at `t` with eased interpolation between keys, flipped with `attacksRight`, the ball's lift in the air, the routes drawn up to `t`, the labels due at `t`
- [x] T014 [P] [US1] Create `packages/website/game/lib/gamePlay/playSketch/sketchTiming.ts` and its test: the automatic play's start and length per speed (fast from the snap, detailed from the line-up), slow motion, none at instant
- [x] T015 [US1] Create `packages/website/game/components/liveGameUi/fieldPlayers/` per the `Live · Campo com jogadores` artboard: `fieldPlayers.tsx` (a canvas sized to the field box with device pixel ratio), `drawSketch.ts` (players in team colors with numbers when large enough, routes with the used one in yellow, ball with shadow, labels, tackle ring), `useSketchClock.ts`, `types.ts`; render it in `fieldVisualization.tsx` for a play with a sketch in place of `HighlightReplay` and the resting ball; reduced motion draws the end frame; tests for which layer shows and for the end frame
- [x] T016 [US1] Hover and tap in `fieldPlayers/components/playerTip/` (FR-013): nearest player within the dot radius plus 6 px, label with number, name, position, rating and team, highlight ring; closes on leave or a tap elsewhere; tests

## Phase 4: User Story 2 - The drawing only shows what the server decided (P1)

**Goal**: no result changes, no invented player.
**Independent test**: the seeded game snapshots are unchanged and a play without a sketch shows today's scene.

- [x] T017 [US2] Run the seeded game suites (`seededLiveGame.test.ts`, the `__snapshots__` in `backgroundGameSimulation`, `instantGame`) and confirm no snapshot changed; add a test that a snap's result, yards, credited ids and score are equal with the sketch and with `sketchPlay` replaced by a stub returning null
- [x] T018 [US2] Tests in `fieldVisualization.test.tsx` that a play without a sketch (a kick, a reopened game's next state, a watched game) shows today's `HighlightReplay`, and that the canvas never draws a player the sketch does not hold

## Phase 5: User Story 3 - Replay the last play, in slow motion if wanted (P2)

**Goal**: Replay and slow motion for the last play; the game waits.
**Independent test**: Replay runs the same play again, slower with slow motion, without changing the game; the next snap waits.

- [x] T019 [US3] Add Replay and Slow motion to `packages/website/game/components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.tsx` (enabled while the last play has a sketch, per the `Live · Replay do lance em câmera lenta` artboard, with the REPLAY badge on the field); hold the next snap through the existing replay pause (`useGameEngine.ts`, `useGameEngineReplayPause`) until the replay ends; tests in `broadcastControls` and `useGameEngineReplayPause.test.ts`
- [x] T020 [US3] Tests that Replay leaves the scoreboard and the play-by-play unchanged, that Sim to End and the instant speed animate nothing, and that reduced motion replays the end frame

## Phase 6: Polish and cross-cutting

- [x] T021 Measurement: `live_play_replayed` (`speed`, `play_type`) in `packages/website/lib/analytics/eventProperties.ts` and `eventCatalog.ts`, features `live.replay` and `live.player_hover` (once per game) in `featureCatalog.ts`, sent from the Replay button and the first hover label; one chart in `lib/analytics/dashboards/engagementDashboard.ts` and its test
- [x] T022 [P] Check every new file is under the style guide's size limits and the field keeps a steady frame rate at 390 px (no allocation per frame beyond the 22 positions)
- [x] T023 Run the `quickstart.md` Automated block and fix what fails: `yarn test` of every touched workspace, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [ ] T024 Run the `quickstart.md` By hand steps in the Orca browser against the local stack the owner runs (never start the dev server); compare with the three artboards and the example page at 1280 px and 390 px
- [ ] T025 Commit, push, open the pull request titled `RED-21: Campo 2D com os jogadores na partida`, and run `yarn ci:local` on its head (only when the owner asks)

## Dependencies and order

- T001 to T003 first; T004 to T006 need T001 and T003.
- US1: T007 to T009 in parallel after Phase 2; T010 needs them; T011 needs T010 and T002; T012 needs T011; T013 and T014 need T001; T015 needs T012 to T014; T016 needs T015.
- US2 needs T011 and T015. US3 needs T015.
- Suggested MVP: Phases 1 to 4 (the issue's "done" criterion and the no-change guarantee); US3 follows.

## Parallel examples

- T002 and T003 together; T004, T005 and T006 together; T007, T008 and T009 together; T013 and T014 alongside the server tasks.
