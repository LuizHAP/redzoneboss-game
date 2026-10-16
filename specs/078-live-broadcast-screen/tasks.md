# Tasks: The Live Game as a Broadcast

**Input**: `specs/078-live-broadcast-screen/` (spec, plan, research D1–D11, data-model, quickstart)

**Tests**: required (FR-012); each new part ships with a test that fails without it. Write the test
first, show it failing, then the change; record the mutation in the **Done** note.

Run everything from the worktree `.worktrees/red-78`. Never start the dev servers; the running game is
checked only with the owner's ok, from the stack the owner runs.

## Phase 1: Setup

- [x] T001 Record RED-77's PR #38, merge b2bb6d36, main's run 38908689208 and finish in
      `specs/077-live-replay-remaining-design/tasks.md` (T021), as RED-77 did for RED-74.

  **Done**: the T021 note in `specs/077-live-replay-remaining-design/tasks.md`.

---

## Phase 2: Foundational (blocks every story)

- [x] T002 [P] The broadcast's tokens (research D3) in `packages/website/app/globals.css`: page,
      surface, raised, line, ink, muted, amber, live red, dark from the design and light, on the
      broadcast's root class; a test that reads the stylesheet for both sets.

  **Done**: Commit 4168ebdd. `.live-broadcast` and `.dark .live-broadcast` in `globals.css` define `--bc-page`, `surface`, `raised`, `line`, `ink`, `muted`, `amber`, `live` (the design's palette in the dark, a warm light set), read by Tailwind as `broadcast-*`. `app/broadcastStyles.test.ts`: every token in both themes and the design's dark values; both fail before the block.

- [x] T003 The highlight sequence lifted out of the field (research D5):
      `packages/website/game/components/liveGameUi/fieldVisualization/fieldVisualization.tsx` takes
      the `sequence` instead of the `highlights`; its caller owns `useHighlightSequence`; the field's
      tests render through a small holder, as `highlightReplay.test.tsx` does.

  **Done**: Commit ea6eb126. `FieldVisualization` takes `sequence` (a `HighlightSequence`) instead of `highlights`; `GameFieldSection` holds `useHighlightSequence` until the field card replaces it; `NO_SEQUENCE` for a field with nothing to replay. The field's tests render through a `Replaying` holder; the live UI's 199 tests pass unchanged.

- [x] T004 The caption on each replay (data-model) in `packages/website/game/lib/gamePlay/types.ts`,
      `fieldHighlights.ts`, `routineHighlight.ts` and `openingReplay.ts`: `FieldHighlight.caption`
      (description and offense) on every play and follow-up, none on a quarter's end. Tests in
      `fieldHighlights.test.ts`.

  **Done**: Commit c7684b72. `FieldHighlight.caption` (`PlayCaption`: description, offense) on every play and follow-up, highlight or routine, and on the opening kickoff through `followUpReplayOf`; none on a quarter's end. The new test fails before the change; three exact-shape tests read the caption now.

**Checkpoint**: the field still replays as before; the replay's state and caption can be read by the
rest of the page.

---

## Phase 3: User Story 1 - The game reads like a broadcast (Priority: P1) 🎯 MVP

**Goal**: the design's top half: the LIVE strip, the scoreboard bar, the field card with its caption,
controls and progress, replacing the current screen.

**Independent Test**: ATL with the ball at its 27, Q4 2:35, 1st & 10: the scoreboard shows Q4, 2:35,
1ST & 10, ATL's ball and timeouts; the caption shows the ATL chip and the last play's description.

- [x] T005 [P] [US1] The game's share played (data-model) in
      `packages/website/game/lib/gamePlay/gameProgress.ts` (new), with tests for each quarter, overtime
      and the end.

  **Done**: Commit 2a6baf02. `gameProgress(quarter, secondsLeft, isOver)`: the regulation time played over 3600 s, full in overtime and at the end. 2 tests.

- [x] T006 [US1] The scoreboard bar (research D4) in
      `packages/website/game/components/liveGameUi/broadcastScoreboard/` (new, with
      `components/scoreboardTeam` and `components/scoreboardClock`): away left, home right; the
      abbreviation box, nickname, three timeout marks, the ball and underline for the team with the
      ball, the score; the quarter (OT), clock and down and distance chip (FINAL at the end); the phone
      sizes. Tests: each part's text and state, the ball moving with the possession, the used timeouts,
      OT, the readable team colors (as `teamColorsReadable.test.tsx`).

  **Done**: Commits 96d2a2ef, 7a44e10a. `broadcastScoreboard/` with `scoreboardTeam` (the box in the team's color with `boxInk`: its second color when that reads at 4.5:1, else white or near black; the nickname; three timeout marks, the used ones by the box; the ball and the amber underline for the team with the ball; the score) and `scoreboardClock` (Q1–Q4, OT, FINAL; the clock; the down chip from `downLabel`, "& GOAL" inside the 10). Away left, home right. Under 560 px the nickname and the timeouts hide so the bar fits 390 px. 6 tests (both sides, the middle, the timeouts, the ball moving, OT/GOAL/FINAL, the box ink), plus `boxInk` and `downLabel` tests; swapping the sides fails 3, dropping GOAL fails 2.

- [x] T007 [US1] The field card (research D5) in
      `packages/website/game/components/liveGameUi/broadcastFieldCard/` (new, with
      `components/playCaption`, `components/broadcastControls`, `components/gameProgress`): it owns
      the highlight sequence, draws the field, the caption of the replay on the field (offense chip,
      description; a quarter's end keeps the last one), the controls (PLAY/PAUSE starting, pausing
      and resuming; FAST SIM = "Sim to End" with its confirmation; the speed button cycling FAST and
      DETAILED), the progress bar, and "Game Starting Soon" during the ceremony. Tests for each.

  **Done**: Commit e4869273. `broadcastFieldCard/` holds `useHighlightSequence` and draws the field, the "Game Starting Soon" field during the ceremony, `playCaption` (the offense's chip with `inkOn`, the description, kept through a quarter's end by `useLatestCaption`), `broadcastControls` (PLAY/PAUSE starting, pausing and resuming; FAST SIM with the confirmation, only while playing; the speed button cycling FAST and DETAILED), `gameProgressBar`. 8 tests; the caption kept through the quarter's end fails without `useLatestCaption`'s memory.

- [x] T008 [US1] The new composition (research D2) in
      `packages/website/game/components/liveGameUi/liveGameBroadcast.tsx`,
      `broadcastMain/broadcastMain.tsx` and `broadcastLiveStrip/` (new): the strip "● LIVE · WEEK n",
      the scoreboard, the field card, the error banner, the week's games, a one-line key legend; the
      broadcast's tokens on the root. `BroadcastHeader`, `ScoreDisplay`, `GameFieldSection`,
      `GameControls` (`tacticalPrompts.tsx`), the field toggle, mute and the M key removed, their tests
      moved to the new parts or removed with them. Pausing no longer opens the pause window
      (`useBroadcastUiState.ts`); ESC still does. Tests in `liveGameBroadcast.test.tsx`.

  **Done**: Commit c2fcdcc0. `liveGameBroadcast.tsx` on `.live-broadcast` and the broadcast's tokens; `broadcastMain.tsx` as research D2; `broadcastLiveStrip/`; the key legend in one line. Removed: `BroadcastHeader`, `ScoreDisplay`, `GameFieldSection`, `GameControls`, the field toggle and its stored preference, mute and its M key, the down banner under the field (the scoreboard has the down), the stadium banner; their tests went with them or moved (the contrast test reads the new scoreboard's boxes). PAUSE pauses without the pause window (ESC still opens it). New tests: the strip, the scoreboard's sides, the layout's order, PAUSE without the window, no toggles. The game project's 1,183 tests pass.

- [x] T009 [US1] Checkpoint: shoot the page at 1280 and 390 px, dark and light (quickstart §2), next to
      the design, and show the owner before US2.

  **Done**: (2026-10-16) Frames at 1280 and 390 px, dark and light, no horizontal scroll at either (the scratchpad harness renders `BroadcastMain` with ATL at CHI, Q4 2:35, a 9-yard pass). They follow the design's composition, sizes and colors; the phone scoreboard fits where the design's runs off. Shown on the checkpoint page (claude.ai/artifact/WqssDJiUF92BmyupZpXVsZ) with two calls: the week's games restyled in the broadcast's colors, and the N key removed too.

- [x] T018 [US1] The week's other games in the broadcast's colors, compact (owner, 2026-10-16), in
      `packages/website/game/components/liveGameUi/weekScoreboard/`: the broadcast's tokens, the
      team colors through the game's helpers, both themes; the `weekScoreboard` tests pass, a new
      one for the colors.

  **Done**: Commit 514f37c5. `weekScoreboard.tsx` on the broadcast's tokens: a panel with "NFL · WEEK n" and the live count in the live red; each game a compact row (away, status, home) on the surface in the ink, the winner's score in amber, the coach's game ringed in the live red, a 2 px amber progress bar, the highlight in amber; two columns from 640 px. The four RED-73 look tests were about the old slate bars; they read the broadcast's colors now. 21 tests pass.

- [x] T019 [US1] The N key removed (owner, 2026-10-16) from
      `packages/website/game/hooks/useGameKeyboardShortcuts/` and the key legend; a test that N does
      nothing.

  **Done**: Commit c1d391e5. The N case, `playNextPlay` in the shortcuts' params and the legend's N are gone. The new test (N calls nothing while paused) failed before the change.

**Checkpoint**: the screen reads like the design's top half.

---

## Phase 4: User Story 2 - The game's story on the page (Priority: P2)

**Goal**: the play-by-play list, the drive panel and the team stats panel under the field card.

**Independent Test**: after a 9-yard pass on a drive's first play, the list's top row reads the clock,
"1ST & 10 · ATL 27", "+9" and the description; the drive shows 1, 9, its time; the totals show.

- [x] T010 [P] [US2] The spot "ATL 27" in `packages/website/game/lib/gamePlay/fieldSpot.ts` (moved out
      of `wordLines.ts`, which uses it); the `wordLines` tests pass unchanged.

  **Done**: Commit 43ca3bae. `spotParts` moved as it was; `wordLines.ts` imports it and its tests pass unchanged. A move only, so no new test.

- [x] T011 [US2] A play-by-play row from a log event (data-model) in
      `packages/website/game/lib/gamePlay/playRow.ts` (new): clock, situation, tag, tone, team,
      description for snaps, follow-ups and the opening kickoff. One test per tag.

  **Done**: Commit e43bf699. `playRowOf(event, homeTeam, awayTeam)` gives the clock without its quarter and team, "1ST & 10 · ATL 27" (the spot from `fieldSpot.ts`), the tag, its tone and the team. The log's kickoffs had no return yards, so `executeBackendPlay.ts` now logs them, read from the kick's path (`kickReturnYards.ts`). Mutations: "RET 0" for every return failed 2 of the 7 row tests, the row without its spot failed 2, the follow-up logged without its return failed the new `executeBackendPlayWords` test.

- [x] T012 [P] [US2] The drive from the log (data-model) in
      `packages/website/game/lib/gamePlay/currentDrive.ts` (new): plays, yards, time, reset at each
      change of possession. Tests over a drive, a punt, a turnover, a score and its kickoff.

  **Done**: Commit 54168938. `currentDrive(events, offenseTeamId, now)` walks back from the newest row over the snaps of the team with the ball; punts and field goals end a drive and stay out of its plays and yards. Mutations: keeping the other team's snaps failed the change-of-possession test, counting kicks failed the punt and field goal test.

- [x] T013 [US2] The panels in `packages/website/game/components/liveGameUi/broadcastPanels/` (new,
      with `components/playByPlayList`, `components/driveSummary`, `components/teamStatsSummary`): the
      list newest first with its bars and the lit row (the replay on the field), the drive panel in the
      offense's color, the four totals away left and home right; one column on a phone. Tests for each.

  **Done**: Commit 58ee4c29. `broadcastPanels/` with `playByPlayList`, `driveSummary` and `teamStatsSummary`, under the field card and the error banner. The replays' sequence and its caption moved up one level more than research D5 says, from the field card to `broadcastMain.tsx`, which hands them to the field card and the list (the list is the card's sibling); `litPlay.ts` lights the newest row of the last play that reads as the caption. The bars and the drive's top border take `markColor.ts`: the team's main color, its second when the main one fades into the panel (CHI's navy on the dark panel turns orange, as the design draws it). A `--bc-loss` token gives the loss tag a red that reads in both themes. Frames at 1280 and 390 px, dark and light, no horizontal scroll. Mutations, each failing its test: nothing lit (the list and the page), the lit search running into older plays, the page handing the list no caption, the list oldest first, the bar always the main color, the loss tag in the ink, the drive without the team with the ball, the totals' sides swapped, the drive's border without the team's color. The game project's 1,218 tests pass.

**Checkpoint**: the page tells the game's story without opening a window.

---

## Phase 5: User Story 3 - The end of the game (Priority: P3)

- [x] T014 [US3] FINAL (research D9): the field shows the design's FINAL word with the score once the
      last play's replays rest, at once for a game opened finished and after "Sim to End"; the final
      summary opens 1.6 s after it (`useBroadcastUiState.ts`). Tests: the word and its line, the
      summary waiting for it, reduced motion.

  **Done**: Commit ef828534. A new replay kind, `final` (`finalHighlight.ts`): the neutral FINAL over "ATL 21 – 17 CHI" (the away team first, as the quarter's end writes it), in at 200 ms like the design's and never out; the field draws no lines and no ball under it. `hooks/useFieldReplay/` puts it after the last play's replays when a play ended the game, alone when nothing did (Sim to End, a game opened finished), and tells the page when the summary is ready: 1.6 s after the word comes in, at once for a game opened finished. The replays' sequence moved once more, from `broadcastMain.tsx` to this hook, since the summary's timing lives with the page's state (`useBroadcastUiState` takes `summaryReady` instead of the game state). With less motion the word stands at once. Frames at 1280 and 390 px, dark and light. Mutations, each failing its test: no FINAL, FINAL after the old replays on Sim to End, the summary at once, a game opened finished waiting, FINAL going out like a quarter's end, the lines and ball kept under it, no score line. The website's 1,388 tests pass.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T015 Gates and self-review: `yarn test`, `yarn typecheck`, `yarn lint`,
      `yarn prettier --check .`; file sizes; every hunk maps to a task.

  **Done**: (2026-10-16, at 6fd8d8e3) `yarn test` green in every workspace (backend 1,648 and 3 skipped, shared 937, website 1,388), `yarn typecheck`, `yarn lint` and `yarn prettier --check .` clean. No debug left in the diff. Over the size limits only files that already were on main: `tacticalPrompts.tsx` (494 to 287), `weekScoreboard.tsx` (216 to 209) and `useLiveGameBroadcast.ts` (108 to 107) shrank; `executeBackendPlay.ts` (339 to 347, the kickoff's return) and `lib/gamePlay/types.ts` (264 to 273, the caption and `final`) grew, left for a split of their own. Every changed file maps to T001 to T019.

- [x] T016 The running game with the owner's ok (quickstart §3), SC-004 over a whole game, the phone
      and the light theme; screenshots in the **Done** note.

  **Done**: (2026-10-16, owner: "pode testar, já subi o yarn dev no worktree") Headless Chromium on the owner's `yarn dev` from `.worktrees/red-78`; the local season moved on from week 9 to play. Week 10, MIN @ GB, a whole game at FAST, 20–17: the coin toss and kickoff windows over the new page; PAUSE stopped the plays without a window (40 before and after 5 s), ESC opened the "Game Paused" window, PLAY resumed, the speed button went DETAILED and back to FAST. A page sampler every 400 ms (2,173 samples): the lit row was the caption's play in 1,511 of 1,511 samples with a lit row, never another; the drive panel started at 0/0/0:00 at all 17 changes of possession and read MIN 11 / 49 / 4:10 at the end, as the rows since the punt add up; the totals matched the final summary (MIN 396 / 347 / 82, GB 266 / 193 / 86, 0–0 turnovers); FINAL with "MIN 20 – 17 GB" on the field, the summary 1,600 ms after it. 390 px and both themes mid-game: no horizontal scroll. Play responses: median 261 ms, snaps 1,702 ms apart, as RED-77. Week 11 (PHI @ GB) and week 12 (CHI @ GB) with FAST SIM: dismissing its question kept the game on, accepting it showed FINAL at once and the summary after; a fast refresh reopened week 11 as a finished game, FINAL and the summary at once, no reset request. Found and fixed: after FAST SIM the drive read 58:54, timed to the 0:00 the simulation leaves (now it stops at the log's last play, ae812d86); a kneel, which has no replay, left the caption on the play before it, under FINAL too (now the caption reads it from the log, ae812d86); the bars of GB and MIN were gold like the highlight's amber (owner chose the team's own color lightened, d3aa5c00, research D3); FINAL's line comment said the away team first, the line puts the team ahead first as the design does (fc9345df). Each fix's test failed without it. Seen, outside this issue: team total yards are passing plus rushing less sacks while passing stays gross, in the summary too; a kickoff's "RET 34" from its path against the server's "return it 35 yards" (RED-79's return yards); Next keeps the previous game page hidden in the page. Screenshots in the job's `live78/` folder.

- [x] T017 Push, PR `RED-78: <title>`, CI, main's run after the merge, and `/finish-issue RED-78`.

  **Done**: (2026-10-16) The OpenQodex review found nothing; pushed, and PR #39 "RED-78: Nova tela do jogo ao vivo no formato de transmissão" went green (CI run 38948874180). The owner merged it as 12f9e854 at 19:07 UTC; main's run 38952532982 was green and Publish site published the site. `/finish-issue RED-78` stopped the owner's `yarn dev` (it ran from the worktree), removed the worktree and the local branch. With the `LINEAR_API_KEY` the owner added the same day, the issue was deleted from Linear. Recorded on RED-18's branch, as RED-78 did for RED-77.

---

## Dependencies & Execution Order

- T001 first; T002–T004 before US1 (T003 before T004's consumers; T002 independent).
- US1: T005 and T006 in parallel; T007 after T003, T004, T005; T008 after T006, T007; T009 last.
- US2 after T008 (the composition holds the panels): T010 and T012 in parallel, T011 after T010, T013
  last.
- US3 after T007 (the field card) and T008.
- Polish after the stories.

## Implementation Strategy

- **MVP**: Phases 1–3 and the checkpoint with the owner (T009).
- **Then**: US2 (the story on the page), US3 (FINAL), each checked alone.
- Commit per task, a `docs(specs/078): Tnnn` note after each.
