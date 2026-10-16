# Tasks: The Live Field Draws the Ball's Path for Each Kind of Play

**Input**: `specs/074-ball-trajectory-replay/` (spec, research D1–D6)

**Tests**: required; each field and each drawing ships with a test that fails without it.

Run everything from the worktree `.worktrees/red-74`. Never start dev servers without the owner's
ask. Phase 2 (data) starts now; phase 3 (drawing) waits for the Claude Design result.

## Phase 1: Setup

- [x] T001 Record RED-73's PR, merge, main run and finish in `specs/073-readable-live-panels/tasks.md`
      (T012, T013).

  **Done**: commit c1e5fd5.

---

## Phase 2: The path data (US1, US2 data; research D2–D5)

- [x] T002 `packages/shared/src/types/simulation.ts`: optional `airYards`, `returnYards`, `runSide`,
      `kickYards` on `PlayOutcome`; a `PlayPath` type for the views.

  **Done**: Commit 987a2c3: `airYards`, `runSide`, `kickYards` on `PlayOutcome` (an interception has no return in the engine: the defense takes the ball at the line of scrimmage, so the path's return runs from the spot back to it; `returnYards` lives on the worker's punt result only). The `PlayPath` type comes with T006.

- [x] T003 Engine passes: `calculateCompletedPassYards` returns its parts with the same RNG calls
      (a seeded-game test proves outcomes unchanged); completed passes, screens and play-action set
      `airYards` (clipped when the total is replaced); incomplete passes set the target depth;
      interceptions set the spot and the return. Tests first.

  **Done**: Commit 987a2c3. `calculateCompletedPassParts` draws the same rolls in the same order: for seeds 1–5, each depth, with and without play-action, the totals and the generator's next value equal what the old total drew (recorded before the change). Completed passes keep `airYards` clipped to the total; incomplete passes and interceptions take the depth's middle (`typicalPassDepth`: 6, 16, 32) clipped at the end zone's back line. 5 tests in `airYards.test.ts`, all failing on the old outcomes.

- [x] T004 Engine runs and field goals: `runSide` on runs, draws and sneaks; `kickYards` on field
      goals. Tests first.

  **Done**: Commit 16b6ea7. `runSide` on runs (draws inherit 'middle') and sneaks ('middle'); screens keep the throw behind the line as `airYards`; field goals keep `kickYards`. Four tests, each failing with its change taken back; the play generator's 174 tests pass.

- [x] T005 Worker punts and kickoffs: the punt's `kickYards` and `returnYards` reach the worker's play
      result; kickoff follow-ups keep `resolveKickoff`'s numbers. Tests first.

  **Done**: Commit d70ef87: the worker's punt result keeps `kickYards` (the punt's distance) and `returnYards` (0 on a touchback); kick minus return equals the net it gave up over 40 seeded punts. Two tests, failing without the change. Kickoffs build their path from `resolveKickoff`'s numbers in T006.

- [x] T006 `backgroundGameSimulation/playPath.ts`: build the `PlayPath` for each play type (research
      D3); `LivePlayView.path`, `FollowUpPlayView.path` and `FollowUpPlayView.quarter`. One test per
      play type.

  **Done**: Commit 9aa2f2d. `@endzone/shared/types/playPath` (`PathSegment`: kind air/ground/kick, from, to, team offense/defense, caught, side) and `backgroundGameSimulation/playPath.ts` (`playPathOf`, `kickoffPathOf`): a thrown pass flies to `airYards` then runs after the catch; an incomplete pass flies uncaught; an interception flies to the spot and the defense runs back to the line of scrimmage (or to -5 on a pick-six); runs and sacks on the ground with the run's side; punts kick and return; field goals kick from 7 yards behind the line to the end line; kneels, spikes and runs stopped at the line draw nothing. `LivePlayView.path`, `FollowUpPlayView.path` and `FollowUpPlayView.quarter` (the worker's quarter when the follow-up runs). 11 unit tests.

- [x] T007 Whole-game check (research D4) over week 1's games through the live endpoint.

  **Done**: Commit 9aa2f2d. `playPath.integration.test.ts` plays 6 week-1 games snap by snap through `executeLivePlay`: completed passes, runs and sacks end where the ball was downed; every thrown pass starts in the air at the line; a punt's path nets to the yards it gave up; every kickoff starts at the 35 in its own quarter; no segment leaves the field. It found incomplete screens with no path (they never went through the pass outcomes): screens now throw 2 yards behind the line (`SCREEN_THROW`), caught or not, and every yard comes after the catch. With the facade taken back, 4 of its 5 checks fail.

- [x] T008 Website: `FieldHighlight` carries the path and the follow-up's own quarter (research D5);
      today's straight trail reads the path's first and last points. A test for the second half's
      kickoff direction, failing on today's code.

  **Done**: Commit 0195844. `LivePlay.path`, `LiveFollowUpPlay.quarter` and `.path` in the website's types; `FieldHighlight.path` is a `PlayPath`. `fieldHighlightsOf` takes the server's path (a server without one: one ground segment from the snap to where the ball stopped, as before) and gives a follow-up its own quarter and path. The replay still draws today's straight trail, from the path's first point to its last. Two tests ("replays the path the server sent", "replays a follow-up in the quarter it ran in") fail with the builder taken back; the game's 214 tests in `lib/gamePlay` and `components/liveGameUi` pass.

---

## Phase 3: The drawing, from the Claude Design result (research D7, D8)

- [x] T009 Field goal miss side in the engine (`specialTeams/fieldGoal.ts`): left or right from the
      same roll, no extra random number; carried on the kick segment. Tests first, with a seeded check
      that outcomes don't change.

  **Done**: Commit 08a1617. `resolveFieldGoal` draws `rng.next()` once (what `rollSuccess` did: `next() < p`): good under the chance, and a miss goes left in the lower half of the rest, right in the upper (`PlayOutcome.missSide`); `playPathOf` puts it on the kick segment as `side`. The special teams test mocked `rollSuccess` for field goals; it mocks `next` now (-1 forces a good kick, even an 87-yard try with 0 chance; 0.99 a miss). Tests: the outcome's side, the path's side, and every missed kick of 6 whole games on one side: 3 fail with the engine change taken back.

- [x] T010 Field: the design's geometry and colors (end zones 8.33%, stripes, goalposts, line colors),
      the down-and-distance banner off the field, `fieldVisualization.tsx` split under 200 lines.

  **Done**: Commit f3d3013. `liveGameUi/fieldVisualization/` (71 lines) with `endZone` (a twelfth of the field in the team's main color, the abbreviation in its second color through `readableTeamColor`, the amber goalpost on the end line), `fieldTurf` (20 five-yard stripes `#2a6330`/`#2f6e35` on `#2b6631`, the lines, a tick a yard, the numbers), `fieldLine` (scrimmage `#2f7bff`, first down `#ffd60a`, 3 px), `restingBall` and `downAndDistanceBanner`, now under the field; 190/230/260 px tall; `fieldScale.ts` maps a yard line onto the drawn field. 8 new tests fail on the old field (end zone width and color, readable name, the swap, stripes, goalposts, lines, heights, the banner off the turf). The "LOS" and "1st" tags, the ball's team dot and the bouncing arrow are gone (not in the design), so two older tests look for the lines' test ids.

- [x] T011 SVG replay layer (`highlightReplay/`): trail with outline and shadow, arcs, the ball and
      its turn and spin, marks, badge; geometry and timeline helpers with the design's numbers; both
      directions. Replaces `ballPath`.

  **Done**: Commit 294673c. `lib/gamePlay/replayScene.ts` lays a highlight's path out in time (setup 200 ms, a pass 680 ms in the air, 80 ms at the catch, the ground 25 ms a yard within 250–750, a kick 950 ms; arcs at 22–32% of the field's height for passes by depth, 60% for kicks; trails 3 px in the air, 4 on the ground), `replayGeometry.ts` puts it on the screen both ways (arcs bow upward, at most 45% of the chord, over a dashed ground line), `replayTimeline.ts` holds the timings and easings. `highlightReplay/components/`: `replayStage` (measures the field, runs the clock, rests at 60% at 2.8 s), `replayTrail` (team color, white edge 3 px wider, drop shadow), `replayBall` (turns, 160% at an arc's top, kicks end over end, 65% when dimmed), `replayMarks` and `markShape` (catch, change of possession, X, star, rays, rest, posts; in over 160 ms), `replayBadge` (team color, Oswald 600 13 px, white or near black by contrast, from the stop). The last highlight now stays at rest until the next play; the field keeps 40 px over it for the arcs and hides the resting ball while a path shows. 34 new tests: with the old replay put back, 4 of the 5 in `highlightReplay.test.tsx` fail (badge text, the rest state, the ball's spot in px, starting over); keyed by index only, "starts over" fails; the stage, marks and helper tests can't load without their modules.

- [x] T012 Field goals: snap, kick, arc, good ring and glow, miss outside the upright.

  **Done**: Commit 2af704d. `lib/gamePlay/fieldGoalScene.ts`: the snap from the line to the holder 7 yards back (150–330 ms), rays at the kick (400 ms), a 55% arc turning end over end to the end line (400–1250 ms); good: the amber ring at the posts, the end zone lit amber at 22% fading over 600 ms to a fifth (`endZoneLights`), the badge "FG GOOD · 42 YDS" in the kicker's color, the distance read from the kick (end line minus the holder's spot, which is the engine's 100 − line + 17); missed: the ball ends at 36% or 64% across, outside the uprights (44–56%), on the kick's `side` in the offense's frame, so the kicker's left is the top of the screen attacking right and the bottom attacking left, with an X, the ball at 65% and a neutral "NO GOOD · WIDE LEFT/RIGHT". 13 new tests: with the field goal scene taken out, its 6 scene tests and 3 stage tests fail; the 4 light tests can't load without `endZoneLights`. The screenshots found a T011 bug: the drop shadow's filter, sized to its element's box, drew nothing for a flat trail (the snap, any run straight up the field); it is now sized to the field, and its test fails on the old filter.

- [x] T013 Passes, interceptions, runs to their side, sacks, punts and kickoffs with returns,
      touchbacks.

  **Done**: Commit b7036ce. `lib/gamePlay/sceneMarks.ts`: a catch dot in the offense's color where a pass was caught, an X and the ball at 65% where an incomplete pass fell, a ring in the defense's color where a pass was picked off (the return then runs in its color), a catch dot in the returner's color where a kick came down, a dashed ring where a kick came to rest (a touchback, or a kick not run back), a star in the defense's color where a sack went down, a ring where a fumble was lost. `runCut.ts`: a run with a side starts 3% to that side, goes straight at the line and bends into an 11% cut (2.5% up the middle), 5 px wide, easing in and out; lanes are in the offense's frame, so the cut flips with the field. A sack waits a beat (from 300 ms) and its badge takes the defense's color; `FieldHighlight.isSack` comes from the play. 13 new tests, all failing with `replayScene.ts` and `fieldHighlights.ts` taken back.

- [x] T014 Big words (touchdown and the end zone flash, INTERCEPTED, FUMBLE, SAFETY, end of quarter,
      the decisive kick) and the 2.8 s ending state kept until the next snap.

  **Done**: Commits 3b78aa9, 81b171e, a0b7e1b. `bigWord` draws the band (the team's main color with 4 px stripes in its second, FUMBLE amber, the neutral words near black with an amber stripe at 72%), opening in 180 ms from the side its team attacks, the word sliding 30 px in over 240 ms from 80 ms later, out in the last 200 ms; the badge waits under it and comes back at rest. `sceneWords.ts` puts the word in 80 ms after the ball stops until 2.8 s, squeezing a long play so the word keeps 1.1 s; a touchdown flashes the scorer's end zone white for 500 ms. The quarter's end (END OF Q1, HALFTIME, END OF Q3) is its own highlight from 300 ms to 2.3 s, placed before the second half's kickoff (`quarterEnd.ts`). A decisive kick (`decisiveKick.ts`: ties or takes the lead with 2:00 or less in the fourth, or in overtime) flies 400–1350 ms at 0.58, lights the end zone at 45% fading over 900 ms, and says IT'S GOOD in the kicker's colors or NO GOOD. Each word carries the design's line (`wordLines.ts`, `decisiveKickLine.ts`), from the play's path and the score right after it (`playScores.ts` works it back from the server's score after the follow-ups): "ATL · 24-YD PASS · ATL 21–17 CHI", "CHI · RETURN TO ATL 41", "BALL IS LOOSE", "CHI +2 · ATL 14–12 CHI", "ATL 7 – 3 CHI", "GAME-WINNING 47-YD FG · ATL 20–17 CHI · 0:00" (GO-AHEAD with time left, GAME-TYING), "47-YD ATTEMPT WIDE RIGHT · CHI 17–17 ATL". The field goals and all nine words were shot next to the Claude Design frames. Every new test fails with its piece taken out (20 mutations checked). The RED-69 name check read `endZone` as the old game name; it skips that identifier now (c294f10).

- [x] T015 Reduced motion (`usePrefersReducedMotion`): the final frame at once.

  **Done**: Commit 021c321. With the system's "reduce motion" the stage draws `stillSceneOf(scene)`: every part moved back so the path, the ball where it stopped, the marks, the badge and the word are in from the first moment; a good kick's light holds with no fade and a touchdown's flash is left out. The clock stays at 0 and jumps to 2.8 s, so the word goes without fading and the rest comes as before. The field's lines and resting ball stop sliding (`motion-reduce:transition-none`). 7 mutations checked, each failing a test.

- [x] T017 The field keeps the replayed play's line of scrimmage, first down and side while each
      highlight replays, then the next play's (FR-010); no first-down line on kicks.

  **Done**: Commit 00a1ddf. Each highlight carries its snap's lines (`snap`: a kickoff from its tee, no first down on a field goal or a punt). `useHighlightSequence` walks the highlights for both the field and the replay; `replayedField` gives the field the replayed play's lines and quarter while it replays and the next play's once the last one rests, and a trail at rest drawn for the other side is dropped. The field's empty highlight list is one constant: a fresh `[]` each render started the sequence over in a loop (React's "Too many re-renders", reproduced by a test). 4 mutations checked.

---

## Phase 4: Polish & Cross-Cutting

- [x] T016 Gates, self-review, the check in the running game with the owner's ok, push, PR, CI,
      main's run, and `/finish-issue RED-74` after the merge.

  **Done**: (2026-10-15) Checked in the running game with the owner (`yarn dev` from the worktree). PR #37 "RED-74: Lances no campo com a trajetória da bola por tipo de jogada" went green (run 38832651203, Publish site skipped) after the owner's change after playing it: dark team colors on the grass (4e258fe). The owner merged it as dddfbcc at 01:12 UTC on 2026-10-16; main's run 38833842836 was green and Publish site published the site. `/finish-issue RED-74` removed the worktree and the local branch; the issue stays Done in Linear, since there is no `LINEAR_API_KEY` for the delete. What the owner asked for next went to RED-77 (every snap replayed, who has the ball), RED-79 (engine) and RED-80 (Kick Cam).
