# Research: The Live Field Draws the Ball's Path for Each Kind of Play

Facts are from main at 40d8dee on 2026-10-15. The owner took the proposed answers on 2026-10-15 ("ok,
então pode começar"): the data part starts now; the drawing waits for the Claude Design result.

## D1. What a play carries today (found)

- `PlayOutcome` (`packages/shared/src/types/simulation.ts:194-217`) has `yardsGained` and no path
  fields. A completed pass's air yards and yards after the catch are summed inside
  `calculateCompletedPassYards` (`backend/src/simulation/yardage/yardage.ts:90-110`); `passPlay.ts:171-180`
  may then replace the total with "a route to the sticks" (`distance + 0..2`). Screens
  (`screen/screen.ts:76-78`) and play-action (`playAction.ts:79`) sum the same way.
- Incomplete passes and interceptions carry `yardsGained: 0` (`passPlay/outcomes.ts:96-141`); the
  target depth exists only in the call (`sharedEnginePlay.ts:198-201`); an interception has no spot
  and no return (`turnoverReturn/turnoverReturn.ts:28-36` only sets a pick-six's scorer).
- A run's side (left, middle, right) is chosen at `sharedEnginePlay.ts:197` and reaches only the
  description.
- Punts: `resolvePunt` returns `puntDistance`, `returnYards`, `isTouchback`, `isReturnTouchdown`
  (`simulation/punt/punt.ts:19-38`); `executeNFLPunt` keeps only `yards: -netYards` and
  `nextYardLine` (`nflSpecialTeamsLogic.ts:98-108`).
- Kickoffs: `resolveKickoff` returns `kickDistance`, `returnYards`, `isTouchback`,
  `isReturnTouchdown` (`kickoff/kickoff.ts:18-35`); every kickoff but the opening one becomes a
  `FollowUpPlayView` with no distances (`backgroundGameSimulationFacade.ts:687-699`).
- Field goals: the distance reaches only the description and the label (`specialTeams/fieldGoal.ts:31`,
  `playSummary.ts:101-107`).
- The live response: `LivePlayView` (`backgroundGameSimulation/types.ts:157-176`) carries `yardLine`,
  `yardsGained`, `playType`, `result`, `highlight`; `FollowUpPlayView` carries no yards and no quarter.
  The website turns them into `FieldHighlight`s (`game/lib/gamePlay/fieldHighlights.ts:17-44`), giving
  follow-ups the snap's quarter (line 37).
- `PlayHighlight` also feeds the week ticker (`playSummary.ts:178` spreads it into `lastHighlight`), so
  path data must not live on it.

## D2. Path data on the play, not on the highlight

- **Decision**: `PlayOutcome` gets optional fields the engine already computes:
  - `airYards`: a completed pass's catch point, an incomplete pass's target depth, an interception's
    spot, each from the line of scrimmage;
  - `returnYards`: an interception's return;
  - `runSide`: `'left' | 'middle' | 'right'` for runs;
  - `kickYards`: a field goal's distance.
    The worker's punt result gets `kickYards` and `returnYards` from `resolvePunt`; kickoffs keep
    `resolveKickoff`'s numbers.
- A completed pass keeps its total: `airYards` is the part before the catch, the rest is after it.
  When "a route to the sticks" or the goal line replaces the total, `airYards` is clipped to it.
- **RNG**: `calculateCompletedPassYards` returns its parts with the same calls in the same order, so
  every seeded game plays out as before.
- **Rationale**: the owner's answer 1; the ticker's highlight stays as small as it is.

## D3. One path shape for the screen

- **Decision**: the backend builds a `PlayPath` for each `LivePlayView` and each `FollowUpPlayView`, in
  the offense's own yard line (0 its goal line, 100 the other's):
  - `startYardLine`, and `segments`: each `{ kind: 'air' | 'ground' | 'kick', from, to, team: 'offense'
| 'defense', side?, caught? }`.
  - Pass: `air` to the catch point, `ground` to the end; incomplete: `air` with `caught: false`;
    interception: `air` to the spot, `ground` back for the return, `team: 'defense'`; run and sack:
    `ground`, with the side; punt and kickoff: `kick` then `ground` back for the return; field goal:
    `kick` to the goalposts.
  - `FollowUpPlayView` also gets its own `quarter` (D5).
- A pure builder (`playPath.ts`) is tested per play type.

## D4. Whole-game check

- Like RED-72: play week 1's games through the live endpoint snap by snap and check each response's
  path: a completed pass's segments end at `startYardLine + yardsGained`; a run's too; a punt's and a
  kickoff's kick minus the return equals the net; no path leaves the field's back lines.

## D5. The follow-up's quarter

- `fieldHighlightsOf` gives every follow-up the snap's quarter. A kickoff that opens the second half
  follows a snap of the second quarter, so its replay would point the first half's way. Each
  `FollowUpPlayView` carries the quarter it happens in; the website uses it.

## D6. Drawing (after the design)

- Until the Claude Design result, the website keeps today's straight trail, fed by the new path's
  first and last points. The arcs, the ball's motion, the big words and reduced motion follow the
  design in their own phase.

## D7. The Claude Design result (2026-10-15)

The owner exported the Claude Design project (`~/Downloads/Endzone Simulator Career Mode (1).zip`,
18:44): `Field Replay`, `Live Field Replay` (spec board), `Kick Cam`, `Field Goal Animations` and
`Live Game`. The exports need Claude Design's `support.js`, which is not in the zip, so the drawing
components were rendered on copies and the pages read from source. The owner's rule: build what the
game supports now, put the rest in a next spec, discuss the extras later.

Design specs taken for this issue:

- **Field**: flat, top-down, 120 yards; end zones 1/12 of the width each (8.33%) in the team's main
  color with the abbreviation in its second color; grass `#2b6631`, 5-yard stripes `#2a6330` /
  `#2f6e35`; amber goalposts on the end lines; line of scrimmage `#2f7bff`, first down `#ffd60a`,
  3 px; height 260 / 230 / 190 px.
- **Trail**: team color (air 3 px, ground 4, run 5; 75% on phones), a white outline 3 px wider, drop
  shadow (dy 1, blur 1.5, 55%). Arcs bow upward with a dashed ground shadow; height min(h × H, 45% of
  the chord), h .22–.32 passes, .55–.6 kicks.
- **Ball**: brown `#8b4a23` oval ~15×9 with a white edge, turning along the path, 160% at an arc's
  top, kicks spinning; dimmed to 65% on an incomplete or a miss.
- **Marks** (160 ms): catch dot, change-of-possession ring, X, star (sack), rays at the kick, dashed
  ring for a ball at rest, amber ring at the posts.
- **Badge**: team color, Oswald 600 13 px, appears when the ball stops, stays until the next snap.
- **Big word**: a band across the field in the main color with 4 px stripes in the second color;
  FUMBLE amber; end of quarter near-black with an amber stripe; Oswald 700, −8° slant, min(34% of
  height, 11.5% of width, 88 px); band opens in 180 ms from the attacking side, text 80 ms later
  over 240 ms sliding 30 px, out in 200 ms at 2.8 s; a touchdown flashes the end zone white 500 ms.
- **Timing**: setup 0–200 ms; pass in the air 200–880 ms; 60–100 ms at the catch; ground 25 ms a
  yard (250–750 ms); kicks ~950 ms; field goal snap 150–330 ms, kick 400–1250 ms; words ≥ 1.1 s.
  After 2.8 s the trail stays at 60% with the ball parked and the badge until the next snap.
- **Field goals**: snap from the line to the holder 7 yards back, rays at the kick, high spinning
  arc; good: amber ring at the posts, the end zone lit amber 22% fading in 600 ms, badge "FG GOOD ·
  42 YDS"; miss: the ball passes outside the upright with an X and "WIDE LEFT/RIGHT"; a decisive kick
  (ties or takes the lead in Q4 under 2:00, or in overtime) gets IT'S GOOD / NO GOOD.
- **Reduced motion**: the final frame at once.

Not supported by the game today (to the next spec, RED-77): the Kick Cam (a 3D view behind the posts
with a kicker card and a 4.25 s pause per kick), blocked kicks, replaying every snap and every kick
(today only highlights replay, so punts, kickoffs and extra points rarely show), a pass's sideways
target, interception and fumble return yards, the broadcast page's caption row, speed controls and
drive and stats panels.

## D8. What this issue builds from the design

- The field's geometry and colors above, moving the down-and-distance banner off the field and
  splitting `fieldVisualization.tsx` (already over 200 lines).
- An SVG replay layer replacing `BallPath`: trail, ball, marks and badge, with the timings above.
- Field goals: snap, kick, arc, ring and glow when good; the miss outside the upright, with a small
  engine change: the side a missed kick went (left or right) taken from the same roll, no extra
  random number. The decisive-kick words IT'S GOOD / NO GOOD join the big words.
- Passes, interceptions, runs to their side, sacks, punts and kickoffs with their returns,
  touchbacks.
- The big words (touchdown with the end zone flash, INTERCEPTED, FUMBLE, SAFETY, the quarter's end,
  and the decisive kick), the 2.8 s ending state and reduced motion.
- SC-003 is checked on the highlights that replay today (a field goal, a long pass and run, a
  turnover); punts and kickoffs replay when they are highlights (a return touchdown) until RED-77.
