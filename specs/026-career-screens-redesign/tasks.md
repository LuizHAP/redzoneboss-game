# Tasks: Roster, Schedule and Standings in the career's design

**Input**: spec.md, plan.md, research.md, quickstart.md; design: the "Carreira" artboards of
https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz

**Tests**: the screens' existing tests keep passing; those that assert the old header or markup are
rewritten to what the user sees (FR-006). New shared pieces get their own test.

Paths are under `packages/website/game/`.

## Phase 2: Foundational

- [x] T001 Test then write `components/ui/underlineTabs/underlineTabs.tsx` (`UnderlineTabsList`, `UnderlineTabsTrigger` on Radix Tabs, the career bar's look: Oswald uppercase, `border-b-2`, primary when active, keyboard focus ring) and switch `components/hq/teamCalendar/teamCalendar.tsx` to it
- [x] T002 Test then write `components/roster/ovrChip/ovrChip.tsx`: today's five OVR bands as a tinted chip, readable in both themes

## Phase 3: User Story 1 - Roster (P1)

- [x] T003 [US1] Split and restyle `screens/rosterScreen/rosterScreen.tsx`: no page header; `components/roster/rosterSummary/` (four counters, `roster-overview` target); one "Players" `HqBlock` with the List/Grid switch and underline status tabs with counts (`roster-status-tabs` target); filtering/sorting/grouping moved to a tested helper
- [x] T004 [US1] Restyle `components/roster/rosterFilters.tsx` into `components/roster/rosterFilters/` (search, group, position, sort, direction; testids kept)
- [x] T005 [US1] Write `components/roster/playerTable/` (a `<table>` with a `<tbody>` per position group: #, player with starter mark, OVR chip, status chip, age, height, weight, exp, salary, years; rows open Player Details) and `components/roster/playerGrid/` (cards per group); retire `playerCard.tsx`'s old looks
- [x] T006 [US1] Split and restyle `components/roster/playerDetailsModal.tsx` into `components/roster/playerDetailsModal/` (header, underline tabs, the four detail sections, OVR Analysis around today's `OVRBreakdown` and `DevelopmentProjection`, Player Actions)
- [x] T007 [US1] Rewrite the Roster tests that asserted the old header (`rosterScreen.test.tsx`), keep the rest green
  - The title-contrast and Refresh tests went with the header; new tests cover the counters, the tabs, the position groups, and the list/grid switch. `HqBlock` gained `headerAction` for the switch. The old `playerCard.tsx` was removed (no importer left); the `Player` type moved to `lib/roster/types.ts`.
- [x] T008 [US1] Checkpoint: the Roster and Player Details on the local stack beside the artboards, 1440 and 390 px, both themes, shown to the owner
  - 2026-10-28, local stack from this worktree (site on 3002), Packers career: Roster in dark at 1440 and light at 390, the grid, and Player Details for Jordan Love match the artboards. "Bench Player" on Tyrod Taylor moved the counters to 51 active / 2 inactive; "Activate" put him back. Fixed on the way: the page content shrank to its table's width (`w-full`), and the dialog's section titles lacked the display font (the dialog renders outside the game shell).

## Phase 4: User Story 2 - Schedule (P1)

- [x] T009 [US2] Restyle `screens/scheduleScreen/scheduleScreen.tsx` (no header, underline tabs) and `components/schedule/scheduleView.tsx` into folders (week block, "Your game" block, "Other games" grid, empty states)
- [x] T010 [US2] Restyle `components/schedule/weekSelector.tsx` (chips, current week in primary, rounds) and `components/schedule/gameCard.tsx` as the other-games row and the your-game block
- [x] T011 [US2] Restyle the Playoffs tab: `components/schedule/seedingCard/` and `playoffBracket.tsx` with `BracketGrid` inside an `HqBlock`
- [x] T012 [US2] Rewrite the Schedule tests that asserted the old header; keep the rest green
  - The header tests (title, title contrast, Dashboard button) became one test that the screen has no header and opens on Regular Season; "Your Games"/"2 games this week" became the "Your game" block above "Other games"; the week selector test asserts the WC/SB chips. New tests: `yourGame` (home/away, date and stadium in UTC-3, W/L/T from either side, no score before kickoff), `seedNote`, seeds beside the bracket. Every week is a chip now, so the old previous/next arrows went; the playoff round chips still appear once the playoffs start, as today. The seeds now stay on the Playoffs tab after the bracket exists (the artboard and scenario 3 show both); before, they were hidden once playoff games existed.

## Phase 5: User Story 3 - Standings (P1)

- [x] T013 [US3] Restyle `screens/standingsScreen/standingsScreen.tsx` (no header, underline tabs with labels) and `components/standings/divisionStandings.tsx` as `<table>`s with "You" and conference names from the league identity
- [x] T014 [US3] Restyle and split `leagueRankings.tsx`, `playerPerformance.tsx`, `gameRecords.tsx`
- [x] T015 [US3] Restyle and split `teamComparison.tsx` (native selects kept) and `teamStatistics.tsx` (team view, game plays dialog)
- [x] T016 [US3] Rewrite the Standings tests that asserted the old header or `.grid` rows; keep the rest green
  - The Dashboard test became "no page header"; a new one marks the player's division row "You"; the PCT helper finds the row by `tr`; the game-history and game-button queries follow the new chip + score markup. New: `leagueRankings.test.tsx`, a `teamGameOutcome` case. Left from the artboards: the Games filters stay Radix selects; paging keeps "Showing 1 - N" (no total in the read); stat leaders, game history and Compare's rows have no logos (their reads carry none); the team view's subtitle is "N Games Played" (no season name in the read); medal badges went from Rankings; Compare's "Win %" became PCT with ties as half, like the other tabs; divisions ordered East, North, South, West with the league's conference names.

## Phase 6: Polish

- [x] T017 Full suite (`yarn test`), `yarn typecheck`, `yarn lint`, prettier on the branch's files
  - 2026-10-28: `yarn typecheck` 0, `yarn lint` 0, `yarn test:website` 1976/1976, prettier clean on the branch's files; full `yarn test` green in every workspace.
- [x] T018 Quickstart on the local stack, side-by-side shots with the artboards, results recorded here
  - 2026-10-28, owner's `yarn dev` from this worktree (site on 3000), local account, Packers 2026
    career with the season completed (8-8-0, out of the playoffs). Schedule and Standings shot at
    1440 and 390 px, light and dark; every tab, a team view and a game's plays. No sideways page
    scroll at either width (`scrollWidth` 1440/390); the bracket and the Rankings table scroll in
    their block; week chips show the 2px focus ring on Tab. Roster was shot at the US1 checkpoint.
  - Found and fixed in the run:
    - A completed season's current week is one past the Super Bowl (22 in a 17-week season), so
      Schedule opened on an empty "Week 22" with no chip selected, and Standings → Games showed
      "No games found" with a blank week filter. Both now open on the Super Bowl week
      (`lib/schedule/defaultScheduleWeek.ts`, used by the schedule page, ScheduleView's week
      selector and `readStandingsTab`); tests fail without the fix.
    - The Games week filter listed weeks 1–18 whatever the season's length; it now lists the
      season's weeks and names the playoff rounds (Wild Card round … Super Bowl).
    - Your game: on phones the team names truncated ("CAR…"); the logo now sits above the name
      below `sm`.
    - Block headers (HqBlock) wrap the meta under the title on narrow widths, as the artboard's
      header does, instead of breaking the title.
    - The bracket inside the "Playoff bracket" block drew its own second frame; BracketGrid takes
      a `className` and drops it there.
    - Division tables: fixed widths for W-L-T, PCT and +/- so the columns line up across the four
      divisions.
    - Stat leaders: name and meta on two lines, "Your player" beside the name; "1 games" → "1 game".
  - Seen, not changed (outside this ticket):
    - Division order (`shared/utils/divisionOrder`, also the HQ's division table) sorts by wins and
      point differential and ignores ties: Bills 7-9-0 sit above Jets 7-8-1, while the playoff
      seeds name the Jets AFC East champion.
    - At 390 px the site header's System button is cut off at the right edge, and the selected
      tab in a scrolled tab strip is not scrolled into view.

## Dependencies

T001–T002 first; US1 (T003–T008) to the checkpoint; then US2 and US3 (independent); polish last.
