# Feature Specification: Players on the live field for kicks

**Linear**: RED-111 (https://linear.app/redzonegame/issue/RED-111/campo-com-jogadores-chutes-kickoff-punt-field-goal-e-extra-point)

**Feature Branch**: `lpansarini/red-111-campo-com-jogadores-chutes-kickoff-punt`

**Created**: 2026-11-30

**Status**: Draft (the three open questions were decided unattended with their proposed defaults; the owner confirms them, see Clarifications)

**Input**: User description: "RED-111: Campo com jogadores: chutes (kickoff, punt, field goal e extra point). RED-21 drew the 22 players on runs and passes and left kicks to a later issue. Make the server send the players' drawing for kickoffs, punts, field goals and extra points too (formations, the return, the fair catch, the touchback), and have the live field draw them like runs and passes. The Kick Cam (RED-80) stays separate."

## Original Issue

**RED-111: Campo com jogadores: chutes (kickoff, punt, field goal e extra point)**

Team RedzoneGame · project Modo Carreira · label Feature · milestone: none given · no scope comments given.

> ## Contexto
>
> A [RED-21](https://linear.app/redzonegame/issue/RED-21/campo-2d-com-os-jogadores-na-partida) desenhou os 22 jogadores em corridas e passes e deixou os chutes para uma issue depois ("leaves kicks to a later issue", spec 021). Hoje kickoff, punt, field goal e extra point continuam só com a bola no campo.
>
> ## Escopo
>
> - O servidor manda o desenho dos jogadores também nos chutes: as formações de kickoff, punt e field goal, o retorno, o fair catch e o touchback.
> - O campo desenha esses chutes com os jogadores, como corridas e passes.
> - A Kick Cam ([RED-80](https://linear.app/redzonegame/issue/RED-80/kick-cam-visao-de-tras-das-traves-em-field-goals-e-extra-points)) continua separada.
>
> ## Pronto quando
>
> - Kickoff, punt, field goal e extra point aparecem com os jogadores no campo ao vivo, com teste.
>
> ## Perguntas em aberto
>
> 1. After a touchdown, does Replay show the touchdown or the kickoff that came after it? — proposed default: the snap the coach saw (the touchdown); the extra point and the kickoff that follow a snap are not replayable, as tries and kickoffs are not today
> 2. At detailed speed, do the extra point and the kickoff after a score each get the full line-up, about 4 seconds each? — proposed default: yes at detailed, which is the speed for watching; at fast and normal they keep today's length and start from the snap.
> 3. The server credits no one for a return and the narration names only the team; may the field name the returner? — proposed default: yes, the depth chart's kick or punt returner, labelled like a named player, with no statistics credited; the tackler on a return is not labelled.

The issue's description also carried a draft spec in a collapsible "Spec (Spec Kit, 111-field-players-kicks)" section. This spec is built from that draft and replaces it, after checking it against the code (corrections are listed in "What the code does today"), so the draft is not copied here.

## Clarifications

### Session 2026-11-30 (decided unattended, owner to confirm)

The three questions the issue left open were closed on 2026-11-30 with their proposed defaults, with no one to ask. The owner can overrule any of them before the build; each says what changes.

- **Q: After a touchdown, does Replay show the touchdown or the kickoff that came after it?** → **A: the snap the coach saw, the touchdown.** The extra point and the kickoff that follow a snap are drawn with the players but are not replayable, as tries and kickoffs are not replayable today. A punt or a field goal is a snap, so it is replayable. _Decided unattended, owner to confirm._ If the owner overrules it, Replay would also keep tries and kickoffs, and the replay's play type would need a rule for which of the three to show.
- **Q: At detailed speed, do the extra point and the kickoff after a score each get the full line-up, about 4 seconds each?** → **A: yes at detailed; at fast and normal they keep today's length and start from the snap.** This follows how RED-21 sets the speeds (`sketchTiming.ts`: detailed from the line-up in 4.2 seconds, the others from the snap inside the length the replay already has). _Decided unattended, owner to confirm._ If the owner overrules it, the wait after a touchdown stays as it is today at every speed.
- **Q: May the field name the returner, since the server credits no one for a return and the narration names only the team?** → **A: yes.** The field labels the depth chart's kick returner (`kr`) on a kickoff and punt returner (`pr`) on a punt while he has the ball, like a named player, with no statistics credited; the tackler on a return is not labelled. _Decided unattended, owner to confirm._ If the owner overrules it, the returner is drawn but never labelled, and hovering him still shows his card, as RED-21's hover does for every player.

## Design source

This changes how the live field looks. The artboards go on the Design canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira", next to RED-21's `Live · Campo com jogadores` boards (from x=37800), and the owner approves them before `/speckit-plan`. They are drawn after this spec and do not exist yet. The set the issue names:

- `Live · Kickoff com jogadores`: both units lined up, the ball in the air, the returner fielding it and the return; a touchback variant.
- `Live · Punt com jogadores`: the punt unit and the return unit, the ball in the air; a return, a fair catch and a touchback variant.
- `Live · Field goal com jogadores`: snapper, holder and kicker against the block unit; good, no good (outside an upright) and blocked variants. The extra point is the same board from the 15.
- A phone version of one of them in the light theme, as RED-21 had. The issue gives it no name; it is named when drawn.

The field stays seen from above, as RED-21 left it. The Kick Cam (RED-80) and the TV perspective (RED-76) stay out.

## What the code does today

Read on 2026-11-30 on `origin/main` (`1d6cd021`). The issue's draft was checked against this; where the code differs, the requirements below follow the code.

- **RED-21's sketch.** `packages/shared/src/types/playSketch.ts` defines `PlaySketch`: 22 `SketchPlayer`s (`side` `offense` or `defense`, keyframes `[t, x, y]`), the ball's keyframes, `air`, `hotId`, `named` (roles `passer`, `carrier`, `receiver`, `tackler`, `sacker`, `interceptor`) and `endT`. `packages/league/src/domains/playSketch/sketchPlay.ts` builds it for runs and passes only (`RUNS`, `PASSES`) and returns null for any other play and for a penalty. `liveSketch.ts` calls it with a generator seeded from `seedOf(gameId, playCount) ^ SKETCH_SALT`, apart from the game's own rolls. Coordinates are the offense's yard lines, -10 to 110, as the constitution (IV) asks.
- **Where the sketch rides.** `LivePlayView.sketch` (`league/.../backgroundGameSimulation/types.ts`) is set in the facade's snap path from `liveSketch(worker, recordedType, playResult)`. `FollowUpPlayView` (the try after a touchdown, the kickoff after a score or a safety, the kickoff that opens a half) has no `sketch`. `LiveKickoff`, which the opening kickoff returns (`executeLiveOpeningKickoff`), has none either. `watchGame/watchedPlayViews.ts` sets `sketch: null` for games watched from the bracket.
- **What the engine decides for each kick.**
  - Kickoff (`packages/engine/src/kickoff/kickoff.ts`, `resolveKickoff`): `kickDistance` 60 to 75 from the kicker's 35, `isTouchback`, `isReturnTouchdown`, `startingYardLine`, `returnYards`. A touchback starts the receiving team at its 35, or its 20 for a kick that rolled in. For a returned kick `returnYards` is the line the receiving team starts on (21 to 41), not a length run; the run ends on `100 - startingYardLine` in the kicking team's lines, as `kickoffPathOf` draws it. `applyKickoff` in the facade records no kicker and no returner (`playerId: null`).
  - Punt (`engine/src/punt/punt.ts`, `resolvePunt`, called by `executeNFLPunt`): `puntDistance`, `returnYards` (never negative), `isTouchback`, `isFairCatch`, `isReturnTouchdown`, `receivingYardLine`. `isFairCatch` is true only for a placed punt (RED-107, a full kick that would stop inside the receiving 10); a rolled punt is a touchback with `isFairCatch` false; any other punt is returned, with zero yards when the roll gives none. The worker's `PlayResult` for a punt carries only `kickYards`, `returnYards`, `nextYardLine` and the punter's `playerId`: whether it was a touchback, a fair catch or a return touchdown is today in the description only, and a punt has no `sharedOutcome`, which `liveSketch` needs.
  - Field goal (`engine/.../specialTeams/fieldGoal.ts`) and extra point (`pat.ts`): `result` good, miss or blocked, `kickYards` (field goal), `missSide` on a miss, `primaryPlayerId` the kicker (the depth chart's `k`). A field goal goes through the shared engine, so it has `sharedOutcome`; an extra point is resolved in `executeExtraPoint` and rides only on the follow-up. Neither has a return: a missed or blocked field goal gives the ball to the defense at the line of scrimmage, no closer to its own goal than its 20 (`engine/.../gameState/methods/scoring.ts`); a blocked extra point simply ends.
  - Two-point try, kneel, spike: left as they are.
- **The depth chart.** `SpecialTeamsStarters` (`shared/src/types/simulation.ts`) has `k`, `p`, `ls` (long snapper), `kr` and `pr` (the last three optional). It has no holder. The draft's "holder from the depth chart" does not hold; the holder is the punter, as in the NFL.
- **The ball-only scenes.** `lib/gamePlay/fieldGoalScene.ts` and `replayScene.ts` draw today's kick scenes from `PlayPath` (`playPath.ts` on the server: `kickPath`, `kickoffPathOf`, `extraPointPathOf`). The hold is 7 yards behind the line, an extra point is snapped from the 15, the goalposts stand on the end line (yard 110), a kickoff starts at the kicker's 35, a free kick after a safety also from the 35. A highlight that carries a `sketch` is drawn with players by `fieldVisualization.tsx` instead of the ball-only scene, and `SketchBigWord` keeps the scene's big word.
- **Replay.** `useSketchReplay.ts` keeps the last highlight that has a sketch and replays it while tries and kickoffs go by (`if (shown?.sketch && shown !== kept) setKept(shown)`). Once tries and kickoffs carry a sketch, this line would make Replay replay the kickoff; the first clarification above needs a way for a follow-up to carry a sketch and not become the replayed play. The hook also reports `play_type` as `pass` or `run` from `sketch.air`; a kick's ball flight would read as a pass.
- **Speeds.** `sketchRunOf` (`playSketch/sketchTiming.ts`) gives no run at `instant`, the line-up in 4.2 seconds at `detailed`, and the snap onward inside the replay's own length otherwise.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See a punt and a field goal with the players (Priority: P1)

During a live game, when a team punts or tries a field goal, the coach sees both units on the field instead of the ball alone. On a punt, the punt team lines up in punt formation and the receiving team sets its return unit with a returner deep. The ball is snapped, the punter kicks it, and it flies to where the server said it lands. Then the returner fields it and runs back, signals a fair catch, or the ball goes into the end zone for a touchback. On a field goal, the snapper, holder and kicker line up with the protection, the defense rushes, and the ball flies between the uprights, outside one, or is blocked at the line.

**Why this priority**: punts and field goals are the kicks the coach's own fourth-down call makes, and they are snaps, so they are what the coach watches and replays most after runs and passes.

**Independent Test**: Play a live game until a punt and a field goal happen. For each, the ball ends where the narration says, the punter or kicker drawn is the one the narration names, and the next snap starts on the line the field showed.

**Acceptance Scenarios**:

1. **Given** a punt that is returned, **When** the snap is shown, **Then** the punter kicks from behind the line, the ball lands where the punt's distance puts it, and the returner runs back and is brought down on the line the receiving team starts from.
2. **Given** a punt the server marked as a fair catch (a placed punt, RED-107), **When** the snap is shown, **Then** the returner catches the ball where the server spotted it, which can be inside the 10, and no one runs after the catch.
3. **Given** a punt that is a touchback (placed or rolled in), **When** the snap is shown, **Then** the ball reaches the end zone, no one fields it, and the receiving team starts at its 20.
4. **Given** a punt returned for a touchdown, **When** the snap is shown, **Then** the returner runs the whole way into the end zone, with today's touchdown effects.
5. **Given** a punt returned for no yards, **When** the snap is shown, **Then** the returner is brought down where he caught it.
6. **Given** a good field goal, **When** the snap is shown, **Then** the snapper snaps to the holder, the kicker kicks, and the ball passes between the uprights.
7. **Given** a missed field goal, **When** the snap is shown, **Then** the ball passes outside the upright on the side the server gave (left or right), and the next snap starts where the engine put the defense: the line of scrimmage, no closer to its own goal than its 20.
8. **Given** a blocked field goal, **When** the snap is shown, **Then** a rusher reaches the ball at the line, the ball drops there, no one returns it, and the next snap starts where the engine put the defense.
9. **Given** the same kick shown twice (live and replayed), **Then** every player and the ball move the same way both times.

---

### User Story 2 - See kickoffs and extra points with the players (Priority: P1)

The kicks the server runs after a snap are drawn with the players too: the try after a touchdown, the kickoff after a score, the kickoff that opens the second half, the free kick after a safety, and the opening kickoff after the coin toss. On a kickoff the kicking team lines up across the field and the receiving team sets its return unit; the ball flies, and the returner runs it back or the kick is a touchback. On an extra point the field goal unit lines up at the 15 and the ball passes between the uprights, outside one, or is blocked.

**Why this priority**: the issue's "done" criterion names all four kicks. Kickoffs and extra points reach the browser by a different route from the snap (as follow-ups, and the opening kickoff on its own), so they are a story of their own.

**Independent Test**: Play a live game until a touchdown. The extra point and the kickoff after it are drawn with both units, and the kickoff's return ends on the line the receiving team's first snap starts from.

**Acceptance Scenarios**:

1. **Given** a kickoff that is returned, **When** it is shown, **Then** the kicker kicks from the kicking team's 35, the ball lands where the kick's distance puts it, and the returner runs it back to the receiving team's starting line (`startingYardLine`).
2. **Given** a kickoff that is a touchback, **When** it is shown, **Then** no one runs it back and the receiving team starts on the line the server gave (its 35, or its 20 for a kick that rolled in).
3. **Given** a kickoff returned for a touchdown, **When** it is shown, **Then** the returner runs into the end zone, with today's touchdown effects.
4. **Given** a good or missed extra point, **When** it is shown, **Then** the unit lines up at the 15 and the ball passes between the uprights, or outside the side the server gave.
5. **Given** a blocked extra point, **When** it is shown, **Then** a rusher reaches the ball at the line and the try ends there, with no return.
6. **Given** the opening kickoff after the coin toss, **When** it is shown, **Then** it is drawn with the players like any other kickoff.
7. **Given** a touchdown at the end of the first or third quarter, **When** the kickoff that opens the next quarter is shown, **Then** it is drawn on the side the new quarter uses, as today's kick scene does.

---

### User Story 3 - The kick drawing only shows what the server decided (Priority: P1)

The kick's distance, the return, the fair catch, the touchback, the block, the make or miss and the kicker are decided on the server, as today. The players, their line-up and their movement are laid out on the server around that result, from a random stream apart from the game's, and sent with the play. The field never decides anything.

**Why this priority**: the project's rule (constitution IV) and RED-21's SC-002: the drawing never changes a result.

**Independent Test**: Simulate the seeded games before and after this feature: every result, yard, score and statistic is identical, and the seeded game suites pass with no snapshot change.

**Acceptance Scenarios**:

1. **Given** a seeded game, **When** it is simulated with and without kick sketches, **Then** every kick's result, every starting line after a kick, every score and every statistic is the same.
2. **Given** the seeded game suites, **When** they run after this change, **Then** they pass with no snapshot updated.
3. **Given** a kick whose sketch is missing (an older play, a reopened game, a game watched from the bracket, a worker with no rosters wired), **When** it is shown, **Then** the field shows today's ball-only kick scene.

---

### User Story 4 - Replay a kick (Priority: P2)

The Replay control RED-21 added works for the kicks that are snaps: the coach can watch a punt or a field goal again, at normal speed or in slow motion.

**Why this priority**: it reuses RED-21's control; the kicks of Stories 1 and 2 work without it.

**Independent Test**: After a punt, press Replay: the same punt runs again from the line-up; in slow motion it runs slower; the next snap waits until it ends.

**Acceptance Scenarios**:

1. **Given** the last snap was a punt or a field goal, **When** the coach presses Replay, **Then** that kick runs again from the line-up, and the scoreboard and the play-by-play do not change.
2. **Given** a touchdown followed by its extra point and kickoff, **When** the coach presses Replay, **Then** the play replayed is the touchdown, the snap the coach saw (Clarifications). The extra point and the kickoff are not replayable.
3. **Given** a replay is running, **When** the game would move on to the next snap, **Then** the next snap waits until the replay ends, as in RED-21.

---

### Edge Cases

- A two-point try, a kneel and a spike keep today's scene. The two-point try is a scrimmage play from the 2 with no ball carrier in the engine's result, so it is outside this issue.
- A penalty that wipes out a play has no sketch, as in RED-21.
- A punt from deep in the kicking team's own end: a punter who would stand behind the back line stands on it, and the line-up never leaves the drawn area (-10 to 110).
- A placed punt (RED-107) is always a fair catch or a touchback, never returned.
- A rolled punt is a touchback by the engine's result: the ball lands inside the receiving 25 and rolls into the end zone.
- A kickoff touchback whose kick lands in the field (the engine rolls the touchback apart from the distance) rolls on into the end zone and stops there; the line the receiving team starts on is the server's.
- A kickoff that lands in the end zone and is returned is fielded where it lands and runs out, as `kickoffPathOf` draws it.
- A kickoff in overtime is never run back for a touchdown, as the server already decides.
- The free kick after a safety is drawn as a kickoff from the 35, where the engine kicks it.
- A blocked field goal or extra point has no return in the engine, and the drawing shows none.
- Kick highlights that are decisive (a late field goal that ties or takes the lead) keep their longer scene and big word.
- The words and badges today's kick scenes show (GOOD, NO GOOD, BLOCKED, TOUCHBACK, the return yards, whose ball and where) still show.
- Players are drawn in their team's colors, readable in both themes, and all 22 stay visible at phone width, as RED-21 requires.
- With reduced motion preferred, a kick jumps to its end state, as RED-21's plays do.
- A team whose depth chart lacks a long snapper, a kick or punt returner, a kicker or a punter still lines up eleven: the best fitting player takes the spot (the way `fieldStarters.ts` fills the other slots).
- At detailed speed every kick shows its line-up, which lengthens the wait after a touchdown: the extra point and the kickoff each run in full (Clarifications).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST draw the 22 players and the ball on the live field for kickoffs, punts, field goals and extra points, live and, for punts and field goals, in RED-21's Replay.
- **FR-002**: For each kick the server MUST lay out and send, with the play: the 22 players and their positions over time, the kicking unit's formation, the receiving or blocking unit's alignment, the ball's flight (when it leaves the foot and when it lands) and its path after, and the players the play names. The shape extends `PlaySketch` (`packages/shared/src/types/playSketch.ts`): the formation and alignment kinds, and the roles a kick names (kicker, punter, returner, rusher).
- **FR-003**: The kick sketch MUST come from what the server already decided: the kick's distance, the return, the fair catch, the touchback, the return touchdown, the make, the miss and its side, the block and the receiving team's starting line. It MUST NOT change any of them.
- **FR-004**: Every roll the kick sketch makes MUST come from a random stream apart from the game's, seeded as RED-21's is, and distinct for the snap, the try and each kickoff of one live request (they share the snap's `playCount`), so the seeded games keep identical results, statistics and scores and the seeded game suites pass with no snapshot change.
- **FR-005**: The spot where the ball lands, the spot where a return ends and the next snap's line MUST agree with the play-by-play text and the kick's badge.
- **FR-006**: The punter on punts and the kicker on field goals and extra points MUST be the players the server credits (`playerId`, `primaryPlayerId`). On a kickoff, which credits no one, the kicker MUST be the kicking team's depth-chart `k`. The long snapper MUST be the depth chart's `ls` and the returner its `kr` on a kickoff or `pr` on a punt, and the holder the punter; where the depth chart names none, the best fitting player takes the spot.
- **FR-007**: The returner MUST be labelled while he has the ball, with no statistics credited and no one else on the return labelled (Clarifications).
- **FR-008**: The server MUST carry the sketch of the kicks that reach the browser after a snap (the extra point, the kickoff after a score or a safety, the kickoff that opens a half) on `FollowUpPlayView`, and of the opening kickoff on `LiveKickoff`, the way the snap carries its on `LivePlayView`.
- **FR-009**: The worker's punt result MUST carry what the sketch needs and today holds only in the description: whether the punt was a touchback, a fair catch or a return touchdown, so the sketch reads the engine's decision and never infers it.
- **FR-010**: A kick without a sketch MUST be shown as today, with the ball only.
- **FR-011**: The automatic kick MUST follow the game speed as RED-21's plays do (brief at fast and normal, complete at detailed) and MUST NOT run at instant or during "Sim to End".
- **FR-012**: The same kick MUST always be drawn the same way, live and in a replay.
- **FR-013**: Replay MUST keep replaying the last snap with a sketch and MUST NOT switch to an extra point or a kickoff that follows it, though they carry sketches.
- **FR-014**: Hovering a player during a kick (tapping him on a touch screen) MUST show his number, name, position, rating and team, as RED-21's FR-013 does.
- **FR-015**: The two-point try, the kneel and the spike MUST keep today's scene.
- **FR-016**: The system MUST send the analytics the Measurement section names and add its chart to the engagement dashboard.

### Key Entities

- **Kick sketch**: what the server sends with a kick so it can be drawn: the units' line-ups, the players' movement, the ball's flight and path, and the players named (kicker or punter, returner, rusher on a block). It is a `PlaySketch` for a kick, in the kicking team's yard lines, the kicking team on the `offense` side.
- **Kicking unit**: the eleven players of the kicking team on a kickoff, a punt, a field goal or an extra point, with the kicker or punter, the long snapper and the holder.
- **Receiving unit**: the eleven players facing a kick: the return unit with its returner on a kickoff or a punt, the block unit on a field goal or an extra point.
- **Ball flight**: the moments the ball leaves the foot and lands, drawn as the arc today's kick scene draws.

## Measurement _(mandatory)_

- **No new event.** `live_play_replayed` (browser, `useSketchReplay.ts`) already carries `play_type`, today the guess `pass` or `run` from `sketch.air`. It MUST carry the replayed snap's real type, so a replayed kick reports `punt` or `field_goal`. The extra point and the kickoff are not replayable, so they never appear in it. `eventProperties.ts` keeps `play_type: string`.
- `feature_used` keeps counting `live.replay` and `live.player_hover`; hovering a player during a kick counts as the same `live.player_hover`.
- **Dashboard**: the engagement dashboard (`engagementDashboard.ts`) gets a chart "Replays do lance por tipo de jogada" next to `live_replays_by_speed`: `live_play_replayed` by `play_type`, so the owner sees whether coaches replay kicks and which plays they review. Its test (`engagementDashboard.test.ts`) and the dashboard snapshot are updated for it. `catalogCoverage.test.ts` needs no change, since no event is added.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For 100% of the kickoffs, punts, field goals and extra points shown with a sketch, the ball lands and the return ends on the yard lines the narration and the badge give, and the kicker or punter drawn is the one the narration names (for a kickoff, the depth-chart kicker).
- **SC-002**: A seeded game simulated with kick sketches has identical results, yards, statistics and score to the same game without them; the seeded game suites pass with no snapshot change.
- **SC-003**: The same kick is drawn identically every time it is shown or replayed.
- **SC-004**: At fast and normal speed, the wait between snaps after a kick and after a touchdown stays within 10% of today's.
- **SC-005**: On a mid-range phone at fast speed, a kick animates as smoothly as RED-21's runs and passes.
- **SC-006**: Every kick type has a test that fails when the sketch's landing, return end or starting line disagrees with the engine's result.

## Assumptions

- The kickoff line-up follows the NFL's dynamic kickoff that the engine's calibration already models (2025): the kicker at his 35, the other ten kickers at the receiving team's 40, most of the receiving team in its setup zone between its 30 and 35, and one or two returners deep. The engine does not use the line-up; the drawing does.
- The punt line-up is a spread punt formation with a long snapper, two gunners wide and a personal protector; the return unit has one returner deep and two men on the gunners. One formation per kick type is enough; the coach does not choose them.
- The field goal and extra point unit is the usual one: snapper, holder (the punter), kicker and a line of protection, against a block unit with rushers.
- The engine's kick results are the source of where the ball goes; the sketch fits the players around them, as RED-21 fits them around runs and passes.
- Players who are not named (coverage, blockers, rushers) move plausibly and carry no statistics.
- Kicks of games watched from the bracket, reopened games and older plays have no sketch and keep the ball-only scene, as RED-21's plays do. The extra data is not saved beyond the live game's own state.
- RED-21's Replay control, speeds, slow motion and reduced-motion rule apply unchanged.
- The kick's sketch fits the engine's spots: the hold 7 yards behind the line, the extra point snapped from the 15, the goalposts on the end line, the kickoff from the 35, as `playPath.ts` already draws them.
- The Kick Cam (RED-80) is a separate issue and is not touched.
