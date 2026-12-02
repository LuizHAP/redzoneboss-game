# Tasks: Players on the live field for kicks

**Input**: `specs/111-field-players-kicks/` (spec.md, plan.md, research.md, data-model.md,
contracts/kickSketch.md, contracts/fieldDrawing.md, quickstart.md)

**Tests**: required by the constitution (II): each story lists its tests first, and each test must
fail before its implementation (and, at the end, with the change reverted: T057).

**Format**: `- [ ] T### [P] [US#] Description with file path`. `[P]` means a different file with no
dependency on an unfinished task. Paths are from the repository root. Test files sit beside the file
they test unless a folder is named.

**Style**: `docs/STYLE_GUIDE.md`: camelCase files, no `index`, no barrel, components 200 lines,
services 150, hooks 100, types in `types.ts`, as few comments as possible (only a non-obvious why).

## Phase 1: Setup

- [x] T001 Extend `packages/shared/src/types/playSketch.ts`: `SketchFormation` gains `kickoff`, `punt`, `field_goal`; `SketchAlignment` gains `kickoff_return`, `punt_return`, `field_goal_block`; `SketchRole` gains `kicker`, `punter`, `returner`, `rusher` (data-model.md)
- [x] T002 [P] Add `KickInput` (kickoff, punt, place kick) and `KickRosters` to `packages/league/src/domains/playSketch/types.ts` per data-model.md
- [x] T003 [P] Create `packages/league/src/domains/playSketch/kickConstants.ts` (kickoff spot 35, hold 7 yards back, extra point line 85, end line 110, upright lanes 36% and 64% of the width, each kick's timeline from data-model.md) and add `KICK_SALT` to `packages/league/src/domains/playSketch/sketchConstants.ts`
- [x] T004 [P] Add the website's types: `LiveFollowUpPlay.sketch?`, `FieldHighlight.playType?` and `followUp?` in `packages/website/game/lib/gamePlay/types.ts`, and `sketch?` on `ServedKickoff['kickoff']` in `packages/website/game/lib/gamePlay/openingKickoff.ts`

## Phase 2: Foundational (blocks every story)

- [x] T005 [P] Test `packages/league/src/domains/playSketch/kickPlayers.test.ts`: the starter is taken when his id is in the roster; a missing `ls`, `kr`, `pr`, `k` or `p` takes the best fitting player (highest rating, then id); the holder is the punter; a credited id that is not the starter is placed in his role; the injured are never picked as a fill-in
- [x] T006 [P] Test `packages/league/src/domains/playSketch/kickUnits.test.ts`: a unit fills 11 distinct players from a roster by position preference, never reuses a player, skips the injured, and a short roster still fills eleven
- [x] T007 [P] Test `packages/league/src/domains/playSketch/kickMotionKit.test.ts`: `converge` ends on the target at the given moment, keys stay sorted by `t` and inside -10 to 110 and 0 to 53.3, the same random gives the same keys
- [x] T008 Export `best` in `packages/league/src/domains/playSketch/fieldStarters.ts` and create `packages/league/src/domains/playSketch/kickPlayers.ts` (kicker, punter, long snapper, holder, kick and punt returner with the fallbacks of research 9) until T005 passes
- [x] T009 Create `packages/league/src/domains/playSketch/kickUnits.ts`: fills a slot table from a roster by position preference, skipping the injured and the already placed, until T006 passes
- [x] T010 [P] Create `packages/league/src/domains/playSketch/kickMotionKit.ts` (`converge`, `chase`, `hold` keyframe builders on top of `sketchKeys.ts`) until T007 passes
- [x] T011 Add `PlayResult.punt`, `FollowUpPlayView.sketch` and `LiveKickoff.sketch` to `packages/league/src/services/backgroundGameSimulation/types.ts`; set `sketch: null` at the facade's three follow-up pushes and on the `LiveKickoff` it returns (`backgroundGameSimulationFacade.ts`) and in `packages/league/src/services/watchGame/watchedPlayViews.ts`; extend the watched-game test to assert its follow-ups carry `sketch: null`

**Checkpoint**: the types compile everywhere and nothing is drawn yet.

## Phase 3: User Story 1 - See a punt and a field goal with the players (P1) MVP

**Goal**: a punt and a field goal shown with both units, agreeing with the narration, the badge and
the next snap's line.
**Independent test**: a live punt (returned, fair catch, touchback, return touchdown) and a live field
goal (good, no good, blocked) each carry a sketch whose ball and return end on the engine's yard lines,
drawn by the field in place of the ball-only scene.

### Tests for User Story 1 (write first, see them fail)

- [x] T012 [P] [US1] Test `packages/league/src/domains/playSketch/puntUnits.test.ts`: the punt unit has the long snapper, the punter 13 yards behind the line (never behind -5), two gunners wide and a protector; the return unit has one returner deep and two men on the gunners; 11 each side; every slot inside the field
- [x] T013 [P] [US1] Test `packages/league/src/domains/playSketch/puntMotion.test.ts`: for a returned punt, a zero-yard return, a fair catch, a placed touchback, a rolled punt and a return touchdown the ball lands at `LOS + kickYards` (clamped to 110; a rolled punt at most 100 and rests at least 100), a return ends at `100 - nextYardLine` (0 for a touchdown), a fair catch ends at the catch spot with the returner standing, a touchback has no one running the ball back, and the moments are ordered foot, landing, end
- [x] T014 [P] [US1] Test `packages/league/src/domains/playSketch/placeKickUnits.test.ts`: snapper, holder (the punter) and kicker with a protection line against a block unit, 11 each side, the holder 7 yards behind the line, an extra point's line at 85
- [x] T015 [P] [US1] Test `packages/league/src/domains/playSketch/placeKickMotion.test.ts`: a good kick ends on the end line within 3 yards of the middle; a miss left or right ends outside the upright on that side (lane near 36% or 64% of the width); a block ends at the line of scrimmage with a rusher at the ball and no return; moments ordered
- [x] T016 [P] [US1] Test `packages/league/src/domains/playSketch/sketchKick.test.ts` for punts, field goals and extra points: 22 distinct ids, 11 per side, `route` false, the kicker or punter is the credited id, the long snapper and returner come from the depth chart, `named` holds only the kicker or punter, the returner and a block's rusher, null for an input the domain cannot lay out, the same seed gives the same sketch and another seed a different one
- [x] T017 [P] [US1] Test in `packages/league/src/services/backgroundGameSimulation/__tests__/nflSpecialTeamsLogic.test.ts`: `executeNFLPunt` carries `punt.isTouchback`, `isFairCatch` and `isReturnTouchdown` equal to `resolvePunt`'s result for a returned, a fair-catch, a placed-touchback, a rolled and a return-touchdown punt (seeds chosen to reach each)
- [x] T018 [P] [US1] Test `packages/league/src/services/backgroundGameSimulation/liveKickSketch.test.ts` for the snap: lays a punt and a field goal out from the offense that has the ball; the ball's landing and end agree with `playPathOf` for the same result (the domain repeats the spots, this is what stops a drift); null without rosters or without the engine's result; the same `playCount` gives the same sketch and another its own
- [x] T019 [P] [US1] Integration test `packages/league/src/services/backgroundGameSimulation/__tests__/kickSketches.integration.test.ts` (patterns of `clientKickRequests.integration.test.ts`): a live punt and a live field goal snap answer with `play.sketch` set, its punter or kicker is the id the play credits, and its end agrees with `play.path` and the next snap's `yardLine`
- [x] T020 [P] [US1] Tests in `packages/website/game/lib/gamePlay/fieldHighlights.test.ts` (a punt and a field goal snap's highlight carries `sketch` and `playType`) and `packages/website/game/lib/gamePlay/playSketch/sketchFrame.test.ts` (the `rusher` role is not in `labelled`; kicker, punter and returner are)
- [x] T021 [P] [US1] Test `packages/website/game/components/liveGameUi/fieldVisualization/fieldVisualizationKicks.test.tsx` (new): a punt and a field goal highlight with a sketch draw `FieldPlayers` and no `HighlightReplay` or resting ball, with the big word (GOOD, NO GOOD, BLOCKED, TOUCHBACK) over it; plus `replayLength.test.ts` (a kick sketch is 4200 ms at `detailed` and today's length at `fast` and `normal`; a run sketch is unchanged at every speed) and `useHighlightSequence.test.ts` (a kick sketch rests only after 4200 ms at `detailed`)

### Implementation for User Story 1

- [x] T022 [US1] Make `executeNFLPunt` in `packages/league/src/services/backgroundGameSimulation/playExecution/nflSpecialTeamsLogic.ts` carry `punt: { isTouchback, isFairCatch, isReturnTouchdown }` from `resolvePunt`'s result (T017)
- [x] T023 [P] [US1] Create `packages/league/src/domains/playSketch/puntUnits.ts` (T012)
- [x] T024 [P] [US1] Create `packages/league/src/domains/playSketch/placeKickUnits.ts` (T014)
- [x] T025 [US1] Create `packages/league/src/domains/playSketch/puntMotion.ts` (snap to the punter, the kick, flight, return, fair catch, touchback, touchdown; gunners and the return unit converge; T013)
- [x] T026 [US1] Create `packages/league/src/domains/playSketch/placeKickMotion.ts` (snap and hold, the kick, flight to the end line inside or outside the named upright, a block with a rusher from the sketch's stream; T015)
- [x] T027 [US1] Create `packages/league/src/domains/playSketch/sketchKick.ts`: builds the `PlaySketch` of a punt, a field goal or an extra point from `KickInput`, rosters and the random stream (kickoff returns null until US2; T016)
- [x] T028 [US1] Create `packages/league/src/services/backgroundGameSimulation/liveKickSketch.ts` with `liveKickSnapSketch(worker, playType, playResult)`: the snap's seed `(seedOf(gameId, playCount) ^ SKETCH_SALT) >>> 0`, the offense and defense from `worker.possession`, the punt flags and `kickYards`, `returnYards`, `nextYardLine` from the result or the field goal's `sharedOutcome` (T018)
- [x] T029 [US1] In `backgroundGameSimulationFacade.ts` set the snap's `sketch` to `liveSketch(...) ?? liveKickSnapSketch(...)` (T019)
- [x] T030 [US1] Website: set `playType` on the snap highlights in `packages/website/game/lib/gamePlay/fieldHighlights.ts` and `routineHighlight.ts`; skip the `rusher` role in `labelled` in `packages/website/game/lib/gamePlay/playSketch/sketchFrame.ts` (T020)
- [x] T031 [US1] Make the kick sketch's length speed-aware: `replayMsOf(highlight, speed)` and `replayPause` in `packages/website/game/lib/gamePlay/replayLength.ts`, with `speed` passed by `packages/website/game/hooks/useHighlightSequence/useHighlightSequence.ts`, `packages/website/game/hooks/useFieldReplay/useFieldReplay.ts` (and its caller `useLiveGameBroadcast.ts`), `fieldVisualization.tsx` and `components/sketchBigWord/sketchBigWord.tsx` (T021)

**Checkpoint**: a live punt and field goal show the players, in the browser at fast and detailed.

## Phase 4: User Story 2 - See kickoffs and extra points with the players (P1)

**Goal**: the try, the kickoff after a score or a safety, the half's kickoff and the opening kickoff
shown with both units.
**Independent test**: a touchdown's extra point and kickoff, the opening kickoff, a safety's free kick
and a half's kickoff each carry a sketch whose return ends on the next snap's line.

### Tests for User Story 2 (write first, see them fail)

- [x] T032 [P] [US2] Test `packages/league/src/domains/playSketch/kickoffUnits.test.ts`: the kicker at his 35, the other ten at the receiving 40, most of the return unit between its 30 and 35, one or two returners deep, 11 each side, every slot inside the field
- [x] T033 [P] [US2] Test `packages/league/src/domains/playSketch/kickoffMotion.test.ts`: the ball lands at `35 + kickDistance` (clamped to 110); a return ends at `100 - startingYardLine`; a touchdown ends at 0; a touchback rolls into the end zone and stops there, also when the kick landed at 95 to 100, with no one running it back; the returner is `kr`; moments ordered
- [x] T034 [P] [US2] Test `packages/league/src/domains/playSketch/sketchKickoff.test.ts`: `sketchKick` for a kickoff (22 distinct ids, the kicker is the kicking team's `k`, the returner `kr`, named from the catch, same seed same sketch) and for an extra point from the 15 (good, wide left, wide right, blocked, the kicker the credited id)
- [x] T035 [P] [US2] Test `packages/league/src/services/backgroundGameSimulation/liveKickFollowUpSketch.test.ts`: a follow-up's seed differs by follow-up index and from the snap's; the try's and the kickoff's jitter differ in one request; the kickoff's ball path agrees with `kickoffPathOf` and the try's with `extraPointPathOf`; the teams come from the arguments, not from `worker.possession`
- [x] T036 [P] [US2] Integration test `packages/league/src/services/backgroundGameSimulation/__tests__/kickSketchFollowUps.integration.test.ts`: a touchdown answers with the try and the kickoff both carrying a sketch; the opening kickoff (`executeLiveOpeningKickoff`) carries one; a safety's free kick, the kickoff opening the second half and one opening the next quarter carry one; a two-point try carries none; no kickoff is a return touchdown in overtime; a background week game lays out none (a spy on `sketchKick` is never called); the kickoff's return end equals the receiving team's `yardLine` on the next snap
- [x] T037 [P] [US2] Test `packages/website/game/lib/gamePlay/followUpSketch.test.ts` (new): `followUpReplayOf` and `routineReplayOfFollowUp` carry the follow-up's `sketch`, `playType` and `followUp: true`; the opening kickoff's `openingReplayOf` carries the opening sketch; a follow-up with no sketch has none of the three added fields
- [x] T038 [US2] Extend `fieldVisualizationKicks.test.tsx`: an extra point and a kickoff with a sketch draw the players; a kickoff after the third quarter's first touchdown is drawn on the side that quarter uses; at `detailed` the try and the kickoff each get the 4200 ms line-up in turn before the field rests (depends on T021)

### Implementation for User Story 2

- [x] T039 [P] [US2] Create `packages/league/src/domains/playSketch/kickoffUnits.ts` (T032)
- [x] T040 [US2] Create `packages/league/src/domains/playSketch/kickoffMotion.ts` (T033)
- [x] T041 [US2] Add the kickoff branch to `packages/league/src/domains/playSketch/sketchKick.ts` (T034)
- [x] T042 [US2] Add `liveKickFollowUpSketch(worker, kind, input, teams)` to `packages/league/src/services/backgroundGameSimulation/liveKickSketch.ts`: seed `(seedOf(gameId, playCount) ^ KICK_SALT ^ Math.imul(followUps?.length ?? 0, 0x9e3779b1)) >>> 0`, null without rosters (T035)
- [x] T043 [US2] In `backgroundGameSimulationFacade.ts`: `applyKickoff` builds the kickoff's sketch from its `kickingTeam` and `receivingTeam` before `drawKickoffInjury`, only when `worker.followUps` is set or the call is the live opening kickoff, and puts it on its follow-up and on the `LiveKickoff`; `executeExtraPoint` builds the try's from `xp` and the kicker; the two-point try keeps `null` (T036)
- [x] T044 [US2] Website: `followUpReplayOf` and `routineReplayOfFollowUp` in `fieldHighlights.ts` and `routineHighlight.ts` copy `sketch`, `playType` and `followUp: true`; `openingKickoff.ts` and `openingReplay.ts` pass the opening kickoff's sketch (T037, T038)

**Checkpoint**: every kick of a game is drawn with the players; Replay has not changed yet.

## Phase 5: User Story 3 - The kick drawing only shows what the server decided (P1)

**Goal**: no result changes, no invented player.
**Independent test**: the seeded games give identical results with and without the kick sketches, and a
kick with no sketch shows today's scene.

### Tests for User Story 3

- [x] T045 [P] [US3] Integration test `packages/league/src/services/backgroundGameSimulation/__tests__/kickSketchesKeepResults.integration.test.ts`: play the seeded live game of `seededLiveGame.test.ts` twice, once with `liveKickSketch` stubbed to null (`vi.mock` that delegates to the real module unless a flag is set), and assert every play's result, yards, description, credited ids, clock, score and the final state are equal (SC-002, FR-003)
- [x] T046 [P] [US3] Test `packages/league/src/services/backgroundGameSimulation/liveKickSketchRandom.test.ts`: laying out a punt, a field goal, a kickoff and a try leaves `worker.rng` at the same state (same next numbers) as not laying them out (FR-004)
- [x] T047 [P] [US3] Test `packages/website/game/components/liveGameUi/fieldVisualization/kickWithoutSketch.test.tsx` (new): a kick highlight with no sketch (an older play, a reopened game, a watched game, no rosters wired) shows today's `HighlightReplay` and draws no player (FR-010)

### Implementation for User Story 3

- [x] T048 [US3] Run the seeded suites (`seededLiveGame.test.ts`, the `__snapshots__` in `packages/league/src/services/backgroundGameSimulation`, `packages/league/src/services/instantGame`) and confirm no file in `__snapshots__` changed (`git status` clean there)
- [x] T049 [US3] Prove T045 and T046 fail: temporarily draw one roll in `liveKickSketch.ts` from `worker.rng`, confirm both fail with the seeded game diverging, then remove it

**Checkpoint**: the drawing provably never moves a result.

## Phase 6: User Story 4 - Replay a kick (P2)

**Goal**: Replay works for the kicks that are snaps and stays on the snap after a touchdown.
**Independent test**: after a punt, Replay runs the punt again; after a touchdown with its try and
kickoff, Replay runs the touchdown; the event carries the real type.

### Tests for User Story 4 (write first, see them fail)

- [x] T050 [P] [US4] Tests in `packages/website/game/components/liveGameUi/broadcastFieldCard/sketchReplay.test.tsx`: Replay after a punt and after a field goal runs that kick from the line-up and `trackEvent` gets `live_play_replayed` with `play_type` `punt` or `field_goal` and `speed` `normal` or `slow`; after a touchdown snap followed by a try and a kickoff with sketches Replay replays the touchdown (its `playType`) and not the kickoff; before any snap with players (only the opening kickoff shown) Replay is unavailable; a run still reports `run`, a pass `pass`; the next snap waits through `onHold` as in RED-21
- [x] T051 [P] [US4] Test in `packages/website/lib/analytics/dashboards/engagementDashboard.test.ts`: the chart `live_replays_by_play_type` has the series `live_play_replayed` and breaks down by `play_type`, next to `live_replays_by_speed`

### Implementation for User Story 4

- [x] T052 [US4] Change `packages/website/game/components/liveGameUi/broadcastFieldCard/useSketchReplay.ts`: keep a highlight only when it has a sketch and is not a `followUp`; send `kept.playType` as `play_type` (T050)
- [x] T053 [US4] Add the chart `live_replays_by_play_type`, "Replays do lance por tipo de jogada", to `packages/website/lib/analytics/dashboards/engagementDashboard.ts` right after `live_replays_by_speed` (T051)
- [x] T054 [US4] Update `packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` for the new chart only (run that test file with `-u` and read the diff: one added chart, nothing else) and confirm `catalogCoverage.test.ts` passes with no change

**Checkpoint**: all four stories work.

## Phase 7: Polish and cross-cutting

- [x] T055 Measurement (constitution VI): confirm `eventCatalog.ts`, `eventProperties.ts` and `featureCatalog.ts` are untouched (no new event), that `play_type` stays `string`, and note `/sync-dashboards` for `/finish-issue`
- [x] T056 [P] Check every new file against the size limits (`wc -l`: services 150, components 200, hooks 100), that no file is named `index` and none re-exports, and that the canvas path allocates nothing new per frame (SC-005)
- [x] T057 Revert check: for each new test of T005 to T047 and T050 to T051, revert the change it covers (the unit, the wiring or the website line) and see the test fail, then restore; record the list in the pull request's "How it was tested". Exception: `fieldVisualizationKicks.test.tsx`'s draw cases and `kickWithoutSketch.test.tsx` guard behaviour the field already had (it draws any sketch it is given), so they do not fail with the website change reverted; the wiring that gives a kick its sketch is covered by `fieldHighlights.test.ts`, `followUpSketch.test.ts` and the league integration tests
- [x] T058 Run the full suites of every touched workspace at the tip: `yarn test` (shared, league, website), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; fix what fails (only lines these tasks touch)
- [x] T059 Run the `quickstart.md` Automated block and confirm the seeded game snapshots are unchanged and only the engagement dashboard's snapshot changed
- [ ] T060 Run the `quickstart.md` By hand steps in the Orca browser against the local stack the owner runs (never start the dev server), at 1280 px and 390 px, both themes and reduced motion, at Detailed, Fast and Instant; take a screenshot of each kick type and note, at Detailed, whether RED-21's runs and passes rest before their 4.2 s run ends (research 7) and report it
- [ ] T061 Compare the build with the artboards `Live · Kickoff com jogadores`, `Live · Punt com jogadores`, `Live · Field goal com jogadores` and the phone artboard `Live · Punt com jogadores, celular, tema claro (RED-111)` (all on the canvas's Carreira page), and with RED-21's `Live · Campo com jogadores`; list each deviation as intended (with the spec line) or fix it
- [ ] T062 Commit, push, open the pull request titled `RED-111: <the Linear issue's title, verbatim>` and run `yarn ci:local` on its head (only when the owner asks)

## Dependencies and order

- **Setup (T001 to T004)** first; **Foundational (T005 to T011)** blocks every story.
- **US1** needs T001 to T011. **US2** needs US1's `sketchKick.ts` (T027), `liveKickSketch.ts` (T028) and `replayLength.ts` (T031). **US3** needs US1 and US2 (it proves them). **US4** needs T030 (`playType` on highlights) and T044 (`followUp` on follow-ups); its tests can be written once those fields exist.
- Within a story: tests first and red, then units, then wiring, then the website.
- `[P]` tasks name different files; tasks that edit the same file are in order (`sketchKick.ts` T027 then T041; `liveKickSketch.ts` T028 then T042; `fieldHighlights.ts` T030 then T044; `fieldVisualizationKicks.test.tsx` T021 then T038).
- **MVP**: Setup, Foundational and US1 (punts and field goals, the kicks the coach's own call makes); stop and check it in the browser before US2.

## Requirement coverage

| Requirement | Tasks                                                        |
| ----------- | ------------------------------------------------------------ |
| FR-001      | T012 to T016, T023 to T027, T032 to T034, T039 to T041, T060 |
| FR-002      | T001, T002, T016, T034                                       |
| FR-003      | T013, T015, T018, T033, T035, T045                           |
| FR-004      | T003, T028, T035, T042, T046, T049                           |
| FR-005      | T013, T015, T018, T019, T033, T035, T036                     |
| FR-006      | T005, T008, T016, T034                                       |
| FR-007      | T020, T030                                                   |
| FR-008      | T011, T036, T043, T044                                       |
| FR-009      | T017, T022                                                   |
| FR-010      | T047                                                         |
| FR-011      | T021, T031, T038, T060                                       |
| FR-012      | T016, T018, T034, T035                                       |
| FR-013      | T037, T050, T052                                             |
| FR-014      | T060 (RED-21's hover, unchanged)                             |
| FR-015      | T036                                                         |
| FR-016      | T050 to T055                                                 |
