# Tasks: Every Snap on the Field, and Who Has the Ball

**Input**: `specs/077-live-replay-remaining-design/` (spec, plan, research D1–D11, data-model,
contracts/live-play-paths.md, quickstart)

**Tests**: required (FR-008); each new field, rule and drawing ships with a test that fails without
it. Write the test first, show it failing, then the change; record the mutation in the **Done** note.

Run everything from the worktree `.worktrees/red-77`. Never start the dev servers; the running game
is checked only with the owner's ok, from the stack the owner runs.

## Phase 1: Setup

- [x] T001 Record RED-74's PR #37, merge dddfbcc, main's CI run and finish in
      `specs/074-ball-trajectory-replay/tasks.md` (T016), as RED-74 did for RED-73.

  **Done**: commit d22804a.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the paths the server still doesn't send, and a replay length per replay.

- [x] T002 [P] Extra point miss side in the engine (research D4) in
      `packages/backend/src/simulation/playGenerator/specialTeams/pat.ts`: one `rng.next()` decides
      good (under the chance) or the miss's side (left in the lower half of the rest, right in the
      upper), set as `PlayOutcome.missSide`. Tests first in
      `packages/backend/src/simulation/playGenerator/specialTeams/specialTeams.test.ts`: the side for
      forced rolls, and for seeds 1–5 the result and the generator's next value equal what
      `rollSuccess` drew.

  **Done**: Commit b7796a4. `resolvePAT` draws `rng.next()` once (what `rollSuccess` did): good under the chance, a miss left in the lower half of the rest, right in the upper (`PlayOutcome.missSide`). Tests: a forced roll on each side of an average kicker's 95.9%, the side of a miss on each half, and for seeds 1–5 forty kicks each giving what `rollSuccess` gave from the same seed with the same next value after. The three tests that mocked `rollSuccess` mock `next` now. The side tests fail on the old resolver.

- [x] T003 Server paths for the tries and the opening kickoff (contract): `extraPointPathOf(side?)`
      (one `kick` 78 → 110) and `twoPointPathOf(good)` (`ground` 98 → 100, or `null`) in
      `packages/backend/src/services/backgroundGameSimulation/playPath.ts`; the facade's extra point
      and two-point follow-ups carry them, its fallback without rosters takes the side from the same
      roll; `LiveKickoff.path` from `kickoffPathOf` in
      `packages/backend/src/services/backgroundGameSimulation/types.ts` and
      `backgroundGameSimulationFacade.ts`. Unit tests in `playPath.test.ts`.

  **Done**: Commit fd5e652. `extraPointPathOf` (kick 78 → 110, the miss's side), `twoPointPathOf` (98 → 100, or `null`) and `LiveKickoff.path`; the facade's fallback without rosters is `playExecution/fallbackExtraPoint.ts` (one roll, the side from it). Found: a kickoff's return ended yards away from the next snap, since the engine's return yards are the starting line (research D6); `kickoffPathOf` takes the kickoff and runs the return to that line. 7 new unit tests in `playPath.test.ts`.

- [x] T004 Whole-game check (SC-001) in
      `packages/backend/src/services/backgroundGameSimulation/playPath.integration.test.ts`: every
      extra point carries the kick 78 → 110, with a side when missed; every good two-point try a
      ground 98 → 100, every failed one no path; the opening kickoff a path from the 35 that nets to
      its starting line.

  **Done**: Commit fd5e652. The whole-game check kicks off each of the 6 games through `executeLiveOpeningKickoff` and adds four checks: every extra point (kick 78 → 110, a side only when missed), every two-point try (98 → 100 when good, no path when failed), every kickoff run back ending on the receiving team's snap line, every opening kickoff from the 35 to the first snap. Mutations: the extra point's path `null`, the side dropped, the two-point path `null`, the opening kickoff with no segments, the old return; each fails its check.

- [x] T005 [P] Replay length per replay (research D2) in
      `packages/website/game/lib/gamePlay/replayLength.ts` (new): `ROUTINE_REPLAY_MS` 1200,
      `replayMsOf`, `replayPause` as the sum (0 at "instant"), moved from `fieldHighlights.ts`;
      `FieldHighlight.kind` gains `'routine'` and `routine?: RoutineReplay`, `LiveFollowUpPlay` and
      `ServedKickoff` keep `path` (`packages/website/game/lib/gamePlay/types.ts`,
      `openingKickoff.ts`); `useGameEngine.ts`, `useHighlightSequence.ts` and `replayStage.tsx` (clock
      end, 60% rest) use each replay's own length. Tests: the pause for [highlight, routine,
      routine] is 5200; the sequence moves on after 1.2 s on a routine replay.

  **Done**: Commit 06c1dc6. `replayLength.ts` holds `HIGHLIGHT_REPLAY_MS`, `ROUTINE_REPLAY_MS` (1200), `replayMsOf` and `replayPause` (now the sum of the lengths), moved out of `fieldHighlights.ts`; `FieldHighlight.kind` gains `'routine'` and `routine` (`RoutineReplay` in `replayTypes.ts`: badge parts, color, an extra point's `posts`). `useHighlightSequence` waits each replay's own length, `ReplayStage` runs its clock and its 60% rest on it. The served kickoff's path comes with T012. Three tests (the pause for a highlight and two routine plays is 5200; the sequence moves on after 1.2 s; the stage rests at 1.2 s) fail with `replayMsOf` always 2.8 s.

- [x] T006 [P] Move the scene squeeze from `sceneWords.ts` to
      `packages/website/game/lib/gamePlay/squeezeScene.ts` (new), no behavior change; the
      `sceneWords` tests pass unchanged.

  **Done**: Commit e4ca4a3. `squeezeScene.ts` exports `squeezed`; `sceneWords.ts` imports it. The game's `lib/gamePlay` tests pass unchanged.

**Checkpoint**: the server sends a path for every kick and try that moved the ball; the website
paces each replay by its own length.

---

## Phase 3: User Story 1 - Every snap shows on the field (Priority: P1) 🎯 MVP

**Goal**: every snap and kick replays: routine plays in ~1.2 s with the design's badge, highlights
as before.

**Independent Test**: a 6-yard run with no highlight draws its ground trail and `ATL +6 YARDS` for
about 1.2 s, then the next snap comes.

- [x] T007 [P] [US1] Routine badges (research D3) in
      `packages/website/game/lib/gamePlay/routineBadge.ts` (new): the `WordPart[]` and color for each
      row of the table (gain, singular, loss, first down, no gain, incomplete, sack, punt returned and
      not, kickoff returned with `OWN N`, touchback, extra point good and wide, two-point failed),
      return yards and spot read from the path. One test per row in `routineBadge.test.ts`.

  **Done**: Commit 23acb06. `routineBadgeOfPlay` and `routineBadgeOfFollowUp` give each row of research D3 its `WordPart[]` and color; a kick's return and spot come from its path (the return the ground segment after the kick, the spot `100 −` where it ended). 14 tests in `routineBadge.test.ts`, one per row, which can't load without the module.

- [x] T008 [US1] Every play and follow-up on the field in
      `packages/website/game/lib/gamePlay/routineHighlight.ts` (new) and `fieldHighlights.ts`: a play
      or follow-up with no highlight becomes a `'routine'` replay with its badge and path, a kneel or
      a spike none; the try's snap line is the 15 for an extra point and the 2 for a two-point try;
      the scores and the quarter's end keep their places. Tests in `fieldHighlights.test.ts`: a
      routine run, a touchdown giving touchdown → `XP GOOD` → kickoff, a punt, a kneel giving nothing,
      the second half's kickoff in its own quarter.

  **Done**: Commit 7b6e898. `routineHighlight.ts` builds a `'routine'` replay for a snap (`routineReplayOfPlay`) or a follow-up (`routineReplayOfFollowUp`), with its path, its snap lines (the 15 for an extra point, the 2 for a two-point try, a kick's tee) and its score; `fieldHighlightsOf` pushes one for every play and follow-up with no highlight, none for a kneel or a spike. 6 new tests; with the routine pushes taken out, 7 tests fail (the new ones but the kneel, and two older ones that now see the routine play before the quarter's end and the extra point between the touchdown and the half). Three older tests read the new order (`executeBackendPlay`'s touchdown, two-point try and kickoff; the quarter's end after a routine play), and the 4th down test waits 6 s for the third snap, since the pass and the kick each replay first.

- [x] T009 [US1] Routine scenes in `packages/website/game/lib/gamePlay/replayScene.ts`: the play's
      scene squeezed so the ball stops by 900 ms (`ROUTINE_STOP_MS`), no big word, the badge from
      `routine.badge` (`SceneBadge.parts` in `replayTypes.ts`, read with `wordLineText` in
      `replayStage.tsx`); a routine play with no path gets a still segment at its snap line (research
      D7). Tests in `replayScene.test.ts` and `highlightReplay.test.tsx`: a short pass stops by
      900 ms and reads `ATL +9 YARDS`; a run for no gain sits at its line with `ATL NO GAIN`.

  **Done**: Commit 1826ec4. `replaySceneOf` squeezes a routine scene so its ball stops by 900 ms (`ROUTINE_STOP_MS`) with no word; its badge carries the design's parts (`SceneBadge.parts`, read with `wordLineText` by the stage); a routine play with no path gets a still segment on its snap line, width 0, which the trail doesn't draw. Tests: a short pass stops at 900 ms with its start squeezed, a short run keeps its 450 ms, the badge's parts, the still segment; in the stage, `SACK · ATL −7` and `TB NO GAIN` on its line with no trail. Mutations (no squeeze, no parts, no still segment, a trail for it) each fail a test.

- [x] T010 [US1] Extra point scene (research D4) in
      `packages/website/game/lib/gamePlay/fieldGoalScene.ts`: `routine.posts` draws the field goal's
      snap and kick with the shorter flight (400–1100 ms, arc 0.45), the posts' ring and light when
      good, outside the upright with an X when wide, the routine badge, no word. Tests in
      `fieldGoalScene.test.ts`.

  **Done**: Commit 7fb7889. `isFieldGoal` takes an extra point (`routine.posts`); `fieldGoalSceneOf` gives it the design's shorter flight (400–1100 ms, arc 0.45), good or wide from `posts`, and the routine badge; the squeeze then plays it to stop by 900 ms. 3 tests: the snap from the 15 and the lower, quicker kick; the posts' ring, the light and `XP GOOD`; wide left with an X, the ball dimmed and its badge. Mutations: not a kick at the posts (3 fail), the field goal's flight (1), good read from the kind (1).

- [x] T011 [US1] The incomplete pass's bounce (research D8):
      `packages/website/game/lib/gamePlay/incompleteBounce.ts` (new) adds a `'bounce'` segment 4
      yards on along the throw over 470 ms; `replayGeometry.ts` draws its two hops; `replayTrail.tsx`
      draws it dotted; the X stays at the target. Tests in `replayScene.test.ts`,
      `replayGeometry.test.ts` and the trail's test.

  **Done**: Commit db1b231. `incompleteBounce.ts` adds a `'bounce'` segment after an uncaught pass: 4 yards on along the throw (within the end lines), 470 ms, a first hop 10 px high on the 260 px field; `poseAt` draws two hops (the second 45% as high), the trail dots it (`0.1 7`, round caps) with no arc shadow, the ball doesn't swell on it, and the marks skip it so the X stays at the target. 5 tests; 6 mutations each fail one.

- [x] T012 [US1] The opening kickoff on the field (research D6) in
      `packages/website/game/lib/gamePlay/openingKickoff.ts`: its replay with the server's path,
      routine (`ATL RET 30 · OWN 27`, `TOUCHBACK`) or a return touchdown; the first snap waits for it.
      Tests in `openingKickoff.test.ts`.

  **Done**: Commit 2e01ab4. The served kickoff keeps the server's `path`; `followUpReplayOf` (moved out of `fieldHighlightsOf`'s loop) gives the opening kickoff the same replay as any kickoff, routine or a return touchdown. The field mounts only when the ceremony ends, so the 1.2 s before the first snap is when the kick shows. Tests: an opening kickoff run back (`ATL RET 30 · OWN 27`, its path, the tee), a touchback, and the first snap at least 1.2 s after the game starts; all three fail with only highlights replayed. Two box score tests wait 3 s for the first snap.

- [x] T013 [US1] Reduced motion and instant speed (FR-007, research D10): a routine replay shows its
      last frame at once and rests at 1.2 s (`stillScene.test.ts`, `highlightReplay.test.tsx`);
      "instant" waits nothing (`useGameEngineReplayPause.test.ts`).

  **Done**: Commit 0d84347. The behavior came with T005 and T009 (the stage stills any scene and runs its clock to the replay's own length); the new stage test shows a routine pass with less motion at its end with the badge in from the start, resting at 1.2 s. It fails with the clock at 2.8 s or with routine plays left moving. "Instant" holds nothing (`replayLength.test.ts`).

- [x] T014 [US1] Checkpoint: shoot the routine plays with the visual harness (quickstart §3) next to
      the design's frames and show the owner, with the badge copy the design doesn't write (research
      D3) and the two-point decision (D5) to confirm, before US2.

  **Done**: (2026-10-15) Frames shot at 1280 px: a scratchpad harness renders `FieldVisualization` in jsdom at 1199 ms, compiles the Tailwind css for it and shoots it in headless Chromium; the design's frames come from copies of `Field Replay.dc.html` with the `play` and `freeze` defaults set (its `support.js` is in the 18:44 export). Pass, run, incomplete, sack, punt, kickoff return, touchback and extra point match the design but for four calls put to the owner on the checkpoint page (claude.ai/artifact/EkxUuvdkdCkyZhBQYxZ3Jf), each with a proposed answer: plays starting behind the line as the design draws them (QB drop 6, handoff 5, sack 4, punter 13), the returns' curve, the two-point try's drawing, the kickoff badge's return yards. The badge copy the design doesn't write is listed there too. Gates at 0d84347: website 1,339 tests, shared 937, backend 1,646 (at fd5e652, untouched since), typecheck, lint and prettier green. US2 waits for the owner's answers.

- [x] T022 [US1] Plays start where the design draws them (FR-009, research D12) in
      `packages/backend/src/services/backgroundGameSimulation/playPath.ts`: passes from 6 yards
      behind the line, runs and draws from 5, sneaks at the line, sacks from at most 4 (never past
      half the loss), punts from 13; the whole-game check reads the new starts; the big word's
      distance reads the snap's line in `packages/website/game/lib/gamePlay/wordLines.ts`. Tests
      first in `playPath.test.ts`, `playPath.integration.test.ts` and `wordLines.test.ts`.

  **Done**: Commit 7c2be98c. `playPathOf` starts a pass (screen, play-action) 6 yards behind the line, a run or a draw 5, a sneak at the line, a sack 4 behind but never past half the loss (`startOf`), a punt 13 behind (`kickPath` takes its start and landing). The catch point, the downed spot, the return and the landing stay. `wordLines` counts a touchdown's yards from the snap's line. Tests: the starts per play kind, the sack's three cases, the older path tests at their new starts, the whole-game checks (every thrown pass from the drop, every punt from the punter, every carry starting at most 6 behind); the backend's 251 live game tests pass. With the start taken back 11 tests fail; with `wordLines` reading the path's start, its new test fails.

**Checkpoint**: every snap and kick shows on the field; US1 is shippable alone.

---

## Phase 4: User Story 2 - The field shows who has the ball (Priority: P2)

**Goal**: between snaps the ball wears a ring in the offense's color and an arrow toward the end
zone it attacks.

**Independent Test**: with the away team's ball in the second quarter, the resting ball shows a
ring in the away team's color and an arrow pointing the way the away team attacks.

- [x] T015 [US2] Ring and arrow on the resting ball (research D9) in
      `packages/website/game/components/liveGameUi/fieldVisualization/components/restingBall/restingBall.tsx`:
      `color` and `attacksRight` props, the ring (radius 11, 8 on a phone, 2.5 px over a 5.5 px white
      edge) and the arrow (8 px, 1.5 px white edge, 18 px ahead); `fieldVisualization.tsx` passes the
      shown offense's `fieldColor` and direction. Tests: the offense's color, the second color for a
      team that blends into the grass, the arrow flipping in an even quarter and with the possession.

  **Done**: Commit e2edad8a. `RestingBall` takes the offense's field color and direction: a ring of radius 11 (8 on a phone, by the existing 75% scale), 2.5 px over a 5.5 px white edge, and an 8 px arrow 18 px ahead with a 1.5 px white edge; `FieldVisualization` passes the shown offense's `fieldColor` and `attacksRight`. Three tests (ATL's red ring and arrow to the right in the 1st quarter; the arrow to the left in the 2nd; NYJ's green turned white, its arrow to the left) fail on the old ball.

- [x] T016 [US2] At rest, the resting ball at the next line (research D9) in `fieldVisualization.tsx`
      and `highlightReplay/components/replayStage/replayStage.tsx`: once the last replay rests its
      parked ball hides and the resting ball shows with the next offense's ring and arrow; the trail,
      marks and badge stay at 60%. Tests in `fieldVisualization` and `highlightReplay` tests: after a
      kickoff touchback the ball rests at the next snap's line with the receiving team's ring.

  **Done**: Commit 1bbfd1aa. At rest the replay's ball steps aside (`ReplayStage`'s `resting`, from the sequence) and the field's resting ball shows at the next snap's line with the next offense's ring and arrow; the trail, marks and badge stay at 60%. Tests: after a kickoff touchback the ball rests at ATL's 25 in ATL's red, with `TOUCHBACK` and the trail at 60%; the older rest test now expects no replay ball. Both fail with either half taken back. Frames shot after the change (pass from the drop, run from the handoff, sack, punt from the punter, kickoff return, a touchback to CHI in its orange) read as the design does, with the ring and the arrow at rest.

**Checkpoint**: at every rest the field alone says whose ball it is and which way it goes (SC-003).

---

## Phase 5: User Story 3 - A change of possession shows when it happens (Priority: P3)

**Goal**: during a replay the ball's ring switches team when the ball changes hands.

**Independent Test**: on an interception replay, the ring is the offense's color until the pick,
then the defense's for the return.

- [x] T017 [P] [US3] Who has the ball at each moment (research D9) in
      `packages/website/game/lib/gamePlay/possession.ts` (new): `possessionOf(scene)` from the first
      segment's team and the `swap`, other-team `catch` and after-kick `rest` marks;
      `ReplayScene.possession` set in `replayScene.ts` and kept by `squeezeScene.ts` and
      `stillScene.ts`. Tests per kind: interception, lost fumble, punt returned, touchback, sack and a
      completed pass (no change), field goal (no change).

  **Done**: Commit ca6d8b64. `holderAt(scene, time)` in `possession.ts` reads who has the ball from the scene's own marks (the snapping team, then a `swap`'s team, a `catch` by the other team, the receiving team at a kick's `rest`), so the squeeze and the still frame carry it with no field of its own on the scene (the data model says so now). 5 tests: a pick, a lost fumble, a punt caught by the returner, a kick come to rest, and no change on a catch, a sack or a field goal. Without the swap 2 fail, without the rest 1, and the module can't load without it.

- [x] T018 [US3] The holder's ring on the replay ball in
      `packages/website/game/components/liveGameUi/highlightReplay/components/replayBall/replayBall.tsx`:
      the ring in the holder's field color at each moment, no arrow while the ball moves. Tests in
      `highlightReplay.test.tsx`: the ring's color before and after the pick time on an interception,
      and at the catch on a punt return (SC-004).

  **Done**: Commit ee0dc986. `ReplayBall` draws a ring (radius 11, 2.5 px over a 5.5 px white edge, scaled with the ball as it rises, dimmed with it) in the holder's field color at each moment; no arrow while the ball moves. 2 tests: on an interception the ring is the trail's color in the air and the return's after the pick at 880 ms; on a punt it leaves the kicker's color as the returner catches it. Both fail with the ring kept on the snapping team. In the frames, ATL's red and CHI's orange read close: the switch is right (#A71930 to #C83803) but hard to see for that pair.

**Checkpoint**: every change of possession shows when it happens.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T019 Gates and self-review: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn prettier --check .`; file sizes (components ≤ 200, services ≤ 150, hooks ≤ 100); every hunk
      maps to a task.

  **Done**: (2026-10-16) At c3a71567: backend 1,648 tests (3 skipped), website 1,351, shared 937, `yarn typecheck`, `yarn lint` and `yarn prettier --check .` green. Self-review: `openingKickoff.ts` had grown past 150 lines, so the opening replay moved to `openingReplay.ts` (2c2c8e45; the game's `lib/gamePlay` tests, typecheck and lint green after it). Every hunk maps to a task; the facade, `useGameEngine.ts` and the website's `types.ts` were over their limits before and only grew by the lines their tasks needed.

- [x] T020 The running game with the owner's ok (quickstart §4): every snap on the field, the tries
      and kicks, ring and arrow through a quarter change, SC-002 measured over a whole game at
      "fast"; screenshots in the **Done** note.

  **Done**: (2026-10-16) The owner ran `yarn dev` from this worktree (the backend's cwd checked). One whole game, ARI at GB in week 9, played at "fast" in headless Chromium with the env account and a `fetch` recorder; GB's 4th downs answered by a page script (field goal when offered, else punt). Final 30–28 GB. Over the 162 snaps every play that moved the ball came with a path; all 7 extra points and 10 kickoffs and the opening kickoff carried theirs; 24 highlights and 154 routine replays. Seen on the field: the design's badges (`GB +1 YARD`, `GB +4 · FIRST DOWN`, `INCOMPLETE` with its hops, `ARI RET 6`), a missed field goal `NO GOOD · WIDE LEFT`, a 3rd-down sack's star, punts from the punter, `END OF Q3`, GB's ring and arrow in its second color (gold) pointing right in the 1st quarter and left in the 2nd and 4th, ARI's ring taking a punt at the catch. SC-002: the snap after a routine play came a median 1,725 ms later (500 ms of "fast", the 1.2 s replay, ~25 ms of server); the whole game took 6.3 minutes from the first snap to the last, 3.1 of them the new routine replays (155 × 1.2 s), so about 3 minutes longer, at the limit, on a game with more snaps (162) than the ~130 the research assumed. The page was not reloaded after Final (RED-71).

- [x] T021 Push, PR `RED-77: <title>`, CI, main's run after the merge, and `/finish-issue RED-77`.

  **Done**: (2026-10-16) Pushed on the third try: the pre-push suite timed out a different 30 s test on each of the first two (matchEngine's seeds, weekInProgress, testDatabase), with the load near 37 from the dev stack, Docker and a live game's week; each passed alone in 4–6 s, and the third ran the whole suite green (backend 1,648, shared 937, website 1,351). PR #38 "RED-77: Todo lance no campo e quem está com a bola" went green (Publish site skipped). The owner merged it as b2bb6d36 at 13:32 UTC; main's run 38908689208 was green and Publish site published the site. `/finish-issue RED-77` stopped the owner's `yarn dev` (it ran from the worktree), removed the worktree and the local branch; the issue stays Done in Linear, since there is no `LINEAR_API_KEY` for the delete.

---

## Dependencies & Execution Order

- **Setup (T001)**: none.
- **Foundational (T002–T006)**: T003 after T002 (the side); T004 after T003; T005 and T006 are
  independent of the backend tasks and of each other.
- **US1 (T007–T014)**: after T005 and T006 (T008 needs T005's types, T009 the squeeze); T007 first
  and in parallel with T002–T004; T010–T012 after T009; T012 needs T003's kickoff path in the
  response; T014 last.
- **US2 (T015–T016)**: after US1's T009 (the stage at rest); independent of US3.
- **US3 (T017–T018)**: T017 after T009 and T011 (the scene's segments and marks); T018 after T017.
- **Polish (T019–T021)**: after the stories wanted.

### Parallel opportunities

- T002 (engine), T005 (website pace) and T006 (squeeze move) touch different packages and files.
- T007 (badges) runs beside the backend work.
- After US1: US2 (field and resting ball) and US3's T017 (pure module) can go side by side.

### Parallel example: User Story 1

```text
Task: "T007 Routine badges in packages/website/game/lib/gamePlay/routineBadge.ts"
Task: "T002 Extra point miss side in packages/backend/src/simulation/playGenerator/specialTeams/pat.ts"
```

## Implementation Strategy

- **MVP**: Phases 1–3 (every snap on the field), then the checkpoint with the owner (T014).
- **Then**: US2 (ring and arrow at rest), US3 (ring switching during a replay), each checked alone.
- Commit per task, `docs(specs/077): Tnnn` for the **Done** note after each, as RED-74 did.
