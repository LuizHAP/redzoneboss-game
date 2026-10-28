# Research: Roster, Schedule and Standings in the career's design

The code map behind these decisions (files, sizes, tests, Central blocks) was taken on 2026-10-28
from `.worktrees/red-26` at d9a1554d.

## How the three screens are built today

- Each screen draws its own `.page-header`: Roster and Schedule a team-gradient header with the team
  mark, a coloured title, Back/Home/Refresh or Dashboard; Standings a plain header with a title and a
  Dashboard button. The Central has none: the career bar names the team and the tab.
- The screens are client components fed by their page's server data (`getRoster`, `getWeek` +
  playoff seeding and bracket, `readStandingsTab`). Their behaviour (tabs, filters, sorting, URL
  state through nuqs, server actions) is what FR-002 keeps.
- Twelve of their files are over the 200-line component limit (`playerDetailsModal` 644,
  `teamStatistics` 461, `rosterScreen` 434, `teamComparison` 422, `playerPerformance` 356,
  `gameRecords` 337, `leagueRankings` 322, `playerCard` 321, `standingsScreen` 269,
  `scheduleView` 241, `rosterFilters` 235, `gameCard` 219).

## D1. Blocks: the Central's `HqBlock`

**Decision**: every panel of the three screens is an `HqBlock` (`Card` + a `border-b` header with an
uppercase `h3`, which the game shell sets in Oswald, and an optional meta or link), the same block
the Central uses. Body padding is overridden with `bodyClassName` where a table runs edge to edge.

**Rationale**: FR-004; the artboards' panels are exactly that block.

## D2. Inner tabs: one underline-tabs component

**Decision**: a shared `ui/underlineTabs` (`UnderlineTabsList`, `UnderlineTabsTrigger`) built on the
Radix `Tabs` with the career bar's look (Oswald, uppercase, `border-b-2`, primary when active) —
the classes `TeamCalendar`'s `TRIGGER` already uses. Roster status tabs, Schedule's two tabs,
Standings' five tabs and Player Details' two tabs use it; `TeamCalendar` switches to it too.

**Rationale**: four screens need the same tabs; Radix keeps `role="tab"` and `aria-selected`, which
the tests query.

## D3. Page headers go

**Decision**: the three `.page-header`s are removed (FR-003). The tests that assert them ("Roster
Management" with its colour contrast, Refresh, Dashboard, "Season Schedule", "NFC North") are
rewritten to assert the screen by its `data-testid` and its first block instead (FR-006).

## D4. Rewritten files meet the style guide

**Decision**: a file this issue rewrites leaves it under the size limit, in its own
`name/name.tsx` folder with `types.ts` where it has props, and without `export default` — the
restyle touches every line of them anyway. Files the restyle does not touch (`depthChartAnalysis`,
`matchupAnalysis`, unused) stay as they are.

**Rationale**: constitution III applies to the code a change writes; splitting while rewriting costs
no extra diff.

## D5. Roster

- Counters: four small blocks (label, Oswald number, hint) in a responsive grid; keep
  `data-tutorial-target="roster-overview"`.
- One "Players" `HqBlock`: header with the List/Grid switch; underline status tabs with counts
  (`data-tutorial-target="roster-status-tabs"`, the tutorial's target that has been missing); the
  filters row (search, group, position, sort, direction: today's controls restyled, testids kept);
  then the list as a real `<table>` grouped by position (`<tbody>` per group) or the grid of cards.
- OVR chip: today's five bands (90+, 80+, 70+, 60+, below) as a tinted chip whose text passes 4.5:1
  in both themes (dark `-400`, light `-700` shades).
- Player Details: the same `Dialog` with the artboard's header (number, name, position, status,
  starter, OVR chip), underline tabs, the four detail sections as small bordered blocks, the OVR
  Analysis tab with today's `OVRBreakdown` and `DevelopmentProjection` inside, and Player Actions.

## D6. Schedule

- No header; the two underline tabs first. The week block holds today's `WeekSelector` controls as
  chips (current week in primary; rounds WC/DIV/CC/SB).
- "Your game": a larger block with both teams' marks, home/away, score, status and the stadium.
- "Other games": a grid of game rows in the `LeagueGameRow` look (winner bold, loser muted, status),
  built for `ScheduleGame`.
- Playoffs tab: the seeds as two blocks and the existing `BracketGrid` inside an `HqBlock`, like the
  Central's `SeasonBracket`.

## D7. Standings

- No header; underline tabs (labels always visible, icons dropped).
- Division tables become real `<table>`s like the Central's `DivisionTable` (team mark, Oswald name,
  "You" chip, green/red differential); the test that walks `.closest('.grid')` changes to the row.
- Rankings, Players, Games, Compare and the team view keep their controls and data, restyled into
  `HqBlock`s; Compare keeps its native `<select>`s (the test selects options on them).
- Conference names come from `useLeagueIdentity().conferenceNames`, as in the Central, instead of
  the hardcoded AFC red / NFC blue headings.

## D8. Order and checkpoint

Roster first (US1), with the owner's checkpoint on the running game against the artboards before
Schedule and Standings.
