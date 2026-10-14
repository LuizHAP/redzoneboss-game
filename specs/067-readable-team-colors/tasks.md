# Tasks: Team Colors Readable on Every Screen, in Both Themes

**Input**: `specs/067-readable-team-colors/` (spec, plan, research D1–D6)

**Tests**: required; each fix ships with a test written first and shown failing without it.

Run everything from the worktree `.worktrees/red-67`. Never start dev servers without the owner's
ask.

## Phase 1: Setup

- [x] T001 Record RED-66's merge in `specs/066-ovr-analysis-attributes/tasks.md` (T015, T016).

  **Done**: commit 1d774df.

---

## Phase 2: Foundation

- [x] T002 `game/lib/teamColor/readableTeamColor.ts` with its test. It covers the 64 colors in both
      themes, the hue kept, a readable color left alone, a fixed panel and the team's own tint.

  **Done**: commits 15d87fb and the tint follow-up.

- [x] T003 `game/lib/teamColor/useTeamTextColor.ts` with its test, covering the theme, the
      dark-theme default, a fixed panel and a per-theme panel.
- [x] T004 `game/lib/teamColor/noRawTeamTextColor.test.ts`, the guard (research D4). It fails on the
      untouched code with 56 places, and is committed once the places pass.

  **Done**: the guard is in. It was widened to names that hold a team color (`teamPrimaryColor`, `homeColor`, `awayColor`, `offenseColor`), which brought it to 59 places on the untouched code. Its only exception is the play-by-play badge, which picks black or white with `getTextColor`.

---

## Phase 3: User Story 1 + 2 - Team-colored text reads, everywhere (Priority: P1) 🎯 MVP

Each group is written test first. The component tests use the Packers, with next-themes mocked to
the dark theme, and measure each listed text at 4.5:1 or more against its surface. Each group
follows research D3's surfaces.

- [x] T005 [US1] The live game: `scoreDisplay.tsx`, `kickoffModal.tsx` and its
      `fieldVisualization.tsx`, `coinTossModal.tsx` and its `teamDisplay.tsx`, `gameFinalModal.tsx`,
      `tacticalPrompts.tsx` (the team-colored text), `playerStatsPanel.tsx` and the field's
      `fieldVisualization.tsx` arrow. Tests: the scoreboard's score and abbreviation, and the
      kickoff's abbreviation.

  **Done**: `liveGameUi/teamColorsReadable.test.tsx` (Packers and Raiders, dark theme) fails on the untouched code: the scoreboard's green read at 1.56 and the kickoff's Raiders black at 1.19. Nine files now go through `teamText`, each with its own surface. The scoreboard (`bg-black/60`) is `#666666` in the light theme and `#0a0a0a` in the dark one, and its abbreviation sits on the team's 19% tint. The stats table header (`bg-black/40`) is `#999999` light and `#0a0a0a` dark. The field arrow sits on green-700. The end zones and the coin toss team badge put the secondary color on the primary. The decision prompt and the pause modal's team header have a 19% tint. `liveGameUi`: 119 tests pass, eslint and typecheck exit 0.

- [x] T006 [US1] The schedule: `scheduleScreen.tsx`, `gameCard.tsx`, `weekSelector.tsx` and
      `playoffBracket.tsx`, whose Super Bowl card is a fixed light surface. Tests: the schedule's
      title and the game card's abbreviation.

  **Done**: Five files go through `teamText`: the header (logo box secondary on primary, title over a 19% tint), the game card (12.5% tint, the score dash on the card), the week selector (8%), the schedule view's icons and the playoff bracket. The bracket's Super Bowl card passes its fixed `#fffbeb` surface. The schedule screen's test measures the title on the dark theme. The guard (T004, widened to names like `teamPrimaryColor`, `homeColor` and `offenseColor`) covers the game card and the bracket. Icons in a team color go through `teamText` too, so the guard needs no exceptions besides the play-by-play badge, which already picks black or white. `schedule`: 19 tests pass, eslint exits 0.

- [x] T007 [US1] The roster: `rosterScreen.tsx`, `playerCard.tsx`, `playerDetailsModal.tsx` and
      `rosterFilters.tsx`. Test: the roster's title.

  **Done**: Four files now go through `teamText`:

- the roster header: the logo box puts the secondary color on the primary, and the title sits over a 19% tint;
- the player card: the jersey numbers put the secondary color on the primary, and the position sits over a 19% tint;
- the player window: the jersey number, the position over a 25% tint, and its four detail icons;
- the filters' player count.

The roster screen's test measures the title on the dark theme. `roster`: 75 tests pass, and eslint exits 0.

- [x] T008 [US2] Standings: `divisionStandings.tsx`, `gameRecords.tsx`, `leagueRankings.tsx`,
      `teamStatistics.tsx` and `teamComparison.tsx`.

  **Done**: Five files go through `teamText`, with 25 calls. Rank, abbreviation and comparison badges put the secondary color on the team's primary. Stat values and icons use the theme; the head-to-head wins and the winner's score sit on the card. `standings`: 9 tests pass, and eslint and the website typecheck exit 0. The guard (T004) covers this group.

- [x] T009 [US2] Franchise and the team mark: `teamCard.tsx`, `teamDetailsModal.tsx`,
      `franchiseScreen.tsx` and `team/teamMark/teamMark.tsx`.

  **Done**: Four files now go through `teamText`: the franchise team card (logo box, and the title on the card's fixed dark gradient, at its lightest `#2d3751`), the team details window (logo and numbers on the primary, the name over a 12.5% tint), the franchise screen's current team (the page header's `bg-black/20`, `#cccccc` light and `#0a0a0a` dark) and the HQ team mark. The details window is a `React.FC` arrow, so its hook was added by hand. Without it the window crashed, and the franchise selection tests caught that. `franchise`, `franchiseScreen` and `team`: 11 tests pass.

- [x] T010 [US2] Commit the guard (T004) once it passes. Record that it fails with each group taken
      back.

  **Done**: the guard passes with 0 places left; `lib/teamColor`: 14 tests pass; website typecheck exits 0. The take-back check is T013.

---

## Phase 4: User Story 3 - RED-50 (Priority: P2)

- [x] T011 [US3] Tests: in the light theme, the 4th down card's values and the play-by-play's
      description carry theme text classes and no `text-white`. Record that they fail today.

  **Done**: both new cases fail on the untouched code: the 4th down card carried `text-white`, and the play-by-play row's description was `text-white`.

- [x] T012 [US3] In `tacticalPrompts.tsx` and `playByPlayCommentary.tsx`, change `text-white` and
      `text-white/70` to `text-foreground` and `text-muted-foreground`. T011 passes.

  **Done**: T011 passes. In the 4th down card, `tacticalPrompts.tsx` changed 7 `text-white` to `text-foreground`. In `playByPlayCommentary.tsx`, 3 `text-white/70` became `text-muted-foreground`, and 1 `text-white/90` and 1 `text-white` became `text-foreground`. Both render only in the pause modal, a theme surface. `liveGameUi`: 121 tests pass.

---

## Phase 5: Polish

- [x] T013 Take back a fix from each group, record the failing test, and restore it.

  **Done**: each fix was taken back on its own, its test failed, and the fix was restored:

- the helper returning the raw color failed the 64-color cases in both themes;
- the scoreboard's raw score failed the live game test;
- the schedule's and the roster's raw titles failed their screen tests;
- a raw stat value in `teamStatistics.tsx` and a raw team mark failed the guard;
- `text-white` back on the 4th down card and in the play-by-play failed their tests.

- [x] T014 Gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`,
      `yarn prettier --check .`, `yarn build`.

  **Done**: (2026-10-14) `yarn test`: backend 1,591 passed (3 skipped), shared 937, website 1,134. `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .` and `yarn build` exit 0.

- [x] T015 Self-review with a scope map (file → FR) and component sizes.

  **Done**: No tool folder. The new code is `game/lib/teamColor/`: the helper, the hook and the guard, each with its tests. Components only gained a `teamText` call per team-colored text and one hook line, plus a named surface constant where the panel is fixed: the scoreboard, the stats header, the field, the franchise card and the page header. Scope map: FR-001, FR-002 and FR-003 the helper and the hook; FR-004 every touched component and the guard; FR-005 `tacticalPrompts.tsx` and `playByPlayCommentary.tsx`; FR-006 every test. The records are `specs/067-readable-team-colors/` and RED-66's tasks.

- [x] T016 With the owner's ok, the check in the running game (both themes, the Packers): the roster,
      the schedule, the live scoreboard, the kickoff and the pause modal.

  **Done**: (2026-10-14) The owner's stack ran from this worktree. Headless playwright-cli with the env login, the Packers, both themes (system color scheme): the Central, the roster, the schedule, the standings, the finished BUF x GB page (Game Final, "Back to Central"), then ATL x GB of week 5 live: coin toss, opening kickoff, 4th down card, pause modal (play-by-play, statistics), scoreboard. Team-colored text reads in both themes. One defect of this change found and fixed: the scoreboard took the light theme's surface as `#666666`, but the live broadcast page is black in both themes, so Green Bay's score turned near white (`rgb(217, 233, 228)`). `SCOREBOARD_SURFACE` is now `#0a0a0a`; the score reads `rgb(77, 132, 118)` in the light theme, as in the dark one. Test first: `teamColorsReadable.test.tsx` "shows the scoreboard in the same team shades as the dark theme" failed on the old surface and passes now; research.md records the correction. Website gates rerun: 1,135 tests, typecheck, lint, prettier exit 0. Found outside this scope (not team colors, not RED-50's two components): `playerStatsPanel.tsx` keeps `text-white` for the values and section titles (lines 336, 338, 382, 406, 412), invisible on the pause modal's white card in the light theme; `weekScoreboard.tsx` rows put the theme's dark text on fixed slate bars in the light theme; `scoreDisplay.tsx:154` paints the home total in `text-accent`, near invisible on the black page. ATL x GB of week 5 is left in progress (Q1, paused) in the local database.

- [x] T017 Push and open the PR "RED-67: Textos na cor do time ficam ilegíveis no tema escuro". Its
      body says it also closes RED-50. Watch CI until green.

  **Done**: (2026-10-14) The pre-push hook ran the whole suite: backend 1,591 (3 skipped), shared 937, website 1,135. PR #31 opened; its body says it also closes RED-50 and lists the out-of-scope findings, the last three filed as RED-73 (Low) with the owner's ok. CI on the PR: Lint & Format, Migrations, Build Workspaces and the three test jobs passed (backend 8m53s); Supabase Preview and Publish site skipped.

- [x] T018 After the owner merges, record it on the next branch and `/finish-issue RED-67`. RED-50
      goes to Done too.

  **Done**: (2026-10-14) The owner merged PR #31 as 6470e5f at 18:21 UTC. Linear's GitHub integration moved RED-67 and RED-50 to Done. The main run's first attempt failed in Build Workspaces: Turbopack couldn't download the Oswald font from Google Fonts (`next/font/google`), while the tests, lint and migrations passed; the same commit built locally. With the owner's ok ("pode rodar"), the failed job ran again: attempt 2 green, and the site was published. `/finish-issue RED-67`: no server was listening on 3000/3001 any more, the worktree `.worktrees/red-67` and the local branch were removed, and main was fast-forwarded. No `LINEAR_API_KEY`, so the issue stays in Done. The out-of-scope findings are RED-73. Recorded on RED-68's branch.
