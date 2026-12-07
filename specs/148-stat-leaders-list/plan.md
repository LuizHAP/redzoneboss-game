# Implementation Plan: Standings Players Tab, Full Scrollable Leaders with Your Player Pinned, Photo and Logo, and a Check of Low Live-Game Numbers

**Branch**: `lpansarini/red-148-aba-jogadores-da-classificacao-numeros` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/148-stat-leaders-list/spec.md`

## Summary

The owner doubted the numbers of his own team's players on Standings, Players. The check is done and
recorded in [research.md](research.md) (R1): 192 games through the live loop against the same 192 through
the instant path give the same plays, attempts, yards and points to within one standard error, every live
play names its player, and the season stats equal the plays. There is no gap in this repository or in the
engine. What the check did find is that "Your player" shows the wrong player, because
`findTeamPlayerLeaders` keeps the first row the database returns for a position (the starter for 39.8% of a
team's rushing yards), and that a play row without a player id is still handed to the first player of the
position, which FR-003 forbids.

The work is therefore four pieces, in this order:

1. **US1**: stop crediting a play row that names no player to anybody by position (a guard with a test; no
   number changes today), and pin the equality of season stats and plays with an integration test.
2. **US4**: replace `findTeamPlayerLeaders` with one league service, `statLeaders`, that reads one
   category's whole ordered list and derives "Your player" and every rank from it, for all twelve categories.
3. **US3**: each row shows the player's photo (initials as the fallback) and the team's logo.
4. **US2**: the list becomes a labelled scroll box of fixed height with every player of the category, and
   the coach's row is pinned at its bottom while his place is out of view. The server reads one category at
   a time (`subTab` becomes a server search param) so the first load does not grow.

No migration, no engine change, no analytics change. Decisions and numbers are in
[research.md](research.md); shapes in [data-model.md](data-model.md); interfaces in
[contracts/](contracts/); how to check it in [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js App Router

**Primary Dependencies**: Drizzle ORM (the league read), `nuqs` (the tab's query state, now with a server
loader for `subTab`), Tailwind, Radix; no new dependency

**Storage**: Supabase Postgres, read only: `player_stats`, the season roster (`rosterOf` with
`rosterScopeOfSeason`), `teams`, `players.photoUrl`, `teams.logoUrl`. No schema change, no migration.

**Testing**: Vitest. League tests on PGlite (`initTestDatabase`); website projects `server` (reads),
`game` (jsdom, components and hooks). A fake `IntersectionObserver` for the pinned row.

**Target Platform**: the game in the browser under `/play`, 360 px to desktop, light and dark theme

**Project Type**: web application (monorepo: `packages/league` for the read and the stats rule,
`packages/website` for the screen)

**Performance Goals**: first load of the tab no slower than today's 192 ms read (test database) and no
larger than today's 79.6 KB payload; scrolling 350 rows smooth on a phone (measured, R3)

**Constraints**: components at most 200 lines, services 150, hooks 100, no `index.ts`, no barrels, types in
`types.ts`, comments only for a non-obvious why; the category in the address is untrusted (parsed against
the twelve literals before it reaches SQL)

**Scale/Scope**: 32 teams, about 600 stat rows in a full test season, up to about 350 rows in the longest
category (tackles); twelve categories; one screen

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **I. Spec-Driven from Linear**: the spec copies RED-148 verbatim; every task names its FR or story; the
  clarifications are the owner's defaults. The two places the plan reads the spec's words closely are
  recorded as decisions, not silent choices: which rows a category holds (R3) and the field goal
  tie-break (R2). Nothing outside the spec is built (no analytics entry, no windowing, no backfill). Pass.
- **II. Tested Rules (NON-NEGOTIABLE)**: every FR has a test written first (tasks list them before their
  code). The comparison of the two paths is stated as a mean over 384 team-games with its standard error,
  not an exact value. The bug-fix policy: the starter-over-backup, the touchdown rank, the kicker's rank,
  the roster scope and the no-credit-without-a-player-id tests each fail on the code before the change
  (revert check in tasks, Polish). Pass.
- **III. Code Organization**: new folders and files are `camelCase` and named for one job
  (`readCategoryLeaders.ts`, `ownLeader.ts`, `getStatLeaders.ts`, `leadersList.tsx`, `pinnedLeader.tsx`,
  `useRowOutOfView.ts`); types in `types.ts`; the 289-line `findTeamPlayerLeaders.ts` is deleted, not
  extended; the screen stays split so `playerPerformance.tsx` is at most 200 lines. No `index` file, no
  barrel. Pass.
- **IV. Server-Authoritative, Deterministic Simulation**: the screen renders the server's list and
  invents no number or play; the live loop is untouched. The one change to stats, removing the position
  fallback, removes a `Math.random()` from the stat path. Pass.
- **V. Isolated Environments and Versioned Data**: local database only; no migration; the measurement
  runs on PGlite. Pass.
- **VI. Measured Features**: no new event. The row click is already counted by `player_page_viewed`
  (`source: standings`) and `feature_used` `player.page`; the spec's Measurement section says so and
  defaults to no `standings.pinned_leader` entry. No `/sync-dashboards` run. Pass.

Post-design re-check: the design adds no dependency, storage or event; it adds one league service folder and
one hook. Still passes.

## Project Structure

### Documentation (this feature)

```text
specs/148-stat-leaders-list/
├── plan.md              # This file
├── research.md          # R1 the measurement and its verdict, R2 to R7 the decisions
├── data-model.md        # The category rule, the leader entry, the read, the pinned state
├── quickstart.md        # Automated commands and the walk-through in the Orca browser
├── contracts/
│   ├── statLeadersRead.md        # The league service and the website read
│   ├── standingsSearchParams.md  # The address: ?tab=players&subTab=<category>
│   └── leadersScreen.md          # PlayerPerformance, LeadersList, LeaderRow, PinnedLeader, PlayerPhoto, the hook
├── measure/             # The archived measurement scripts (.ts.txt), see research.md R1
├── checklists/
│   └── requirements.md
└── tasks.md             # Written by /speckit-tasks
```

### Source Code (repository root)

```text
packages/league/src/
├── domains/playerPage/
│   ├── leaderCategories.ts                    # + positionsOfLeaderCategory, leaderColumnOf
│   └── leaderCategories.test.ts               # + their tests
├── services/
│   ├── statLeaders/                           # NEW, replaces playerStatsTracker/findTeamPlayerLeaders.ts
│   │   ├── types.ts                           # LeaderEntry, LeaderTeam, StatLeaders
│   │   ├── readCategoryLeaders.ts             # one query: the ordered list of a category
│   │   ├── readCategoryLeaders.test.ts
│   │   ├── ownLeader.ts                       # the coach's player from the list; the added zero row
│   │   ├── readOwnFallback.ts                 # the coach's best own-position player when the list has none
│   │   ├── getStatLeaders.ts                  # the read the website calls: list, own player, teams
│   │   └── getStatLeaders.test.ts
│   ├── playerStatsTracker/
│   │   ├── findTeamPlayerLeaders.ts           # DELETED
│   │   └── careerLeaders.test.ts              # the findTeamPlayerLeaders case moves to getStatLeaders.test.ts
│   ├── stats/
│   │   ├── statsCalculators.ts                # - autoAssignPlayer, getPlayerByPosition(s), selectReceiverByWeight
│   │   ├── liveGameStatsService.ts            # uses the row's own ids only
│   │   └── liveGameStatsService.test.ts       # the auto-assign case becomes the no-credit case
│   └── gameFinalization/
│       └── seasonStatsMatchPlays.integration.test.ts   # NEW: season stats equal the plays
packages/website/
├── game/
│   ├── navigation/standingsSearchParams.ts    # + subTab (the twelve literals, default passingYards)
│   ├── __tests__/fakeIntersectionObserver.ts  # NEW test helper
│   ├── hooks/useRowOutOfView/
│   │   ├── useRowOutOfView.ts                 # NEW: is a row's place in view of its scroll box
│   │   └── useRowOutOfView.test.ts
│   ├── server/data/
│   │   ├── stats/getLeaders.ts                # calls getStatLeaders for one category
│   │   ├── stats/types.ts                     # StatLeadersRead is the new shape
│   │   ├── stats/getLeaders.test.ts
│   │   └── standings/readStandingsTab.ts      # passes search.subTab
│   └── components/
│       ├── roster/playerPhoto/                # + fallback: 'number' | 'initials'
│       └── standings/playerPerformance/
│           ├── playerPerformance.tsx          # the block, the chips, the pending state (rewritten)
│           ├── statCategories.ts              # key list from the address; statKey removed
│           ├── types.ts
│           ├── playerPerformance.test.tsx
│           └── components/
│               ├── leaderRow/                 # photo, logo, rank, value, per game (rewritten)
│               │   ├── leaderRow.tsx          # the list item
│               │   ├── leaderRowLink.tsx      # the link and its cells, shared with the pinned copy
│               │   ├── types.ts
│               │   └── leaderRow.test.tsx
│               ├── leadersList/               # NEW: the scroll box, the list, the spacer
│               │   ├── leadersList.tsx
│               │   ├── types.ts
│               │   └── leadersList.test.tsx
│               └── pinnedLeader/              # NEW: the bar at the box's bottom
│                   ├── pinnedLeader.tsx
│                   └── types.ts
└── (the other website tests that build the leaders shape: careerIsolation.test.ts,
    standingsAfterCleanup.test.ts, standingsScreen.test.tsx)
```

**Structure Decision**: the read and the stats rule are league code (Drizzle over the season roster,
reused by the player page's category map), the screen is website code. The website keeps only the thin
`getLeaders` that supplies the session's season and team. `getTopStatLeaders`, `findLeaders` and
`leaderRankOf` are not touched (other code and tests use them).

### Design source

The three RED-148 artboards on the canvas "Redzone Boss Admin" (spec, Design source). The plan reads their
structure from the spec; their pixel sizes (photo diameter, row height, bar height, the box height at 360,
390, 1280 and 1440 px, spacing) are copied into research.md R5 in the first task and the build follows them.
Where this plan states a size (56 px row, 40 px photo), it is a default the artboard may overrule, and the
walk-through lists any deviation with its reason.

### Validation limits (what the screen writes)

None: the screen only reads. The only input is `subTab` in the address, which is parsed against the twelve
category literals and falls back to `passingYards`, so it never reaches SQL as free text.

## Complexity Tracking

No Constitution Check violation. Three choices that look like extra work and are not:

| Choice                                                      | Why needed                                                                                                                | Simpler alternative rejected because                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `subTab` becomes a server search param                      | One category per read keeps the first load at today's size (R3)                                                           | Sending all twelve whole is 365 KB against today's 79.6 KB                                        |
| The bar is absolute outside the scrolling content           | A constant scroll height means showing or hiding the bar cannot move the list or flip the observer (R4)                   | A sticky bar inside the content changes the height and flips when the coach's row is the last one |
| `leaderCategories.ts` gains two functions, not a second map | The player page, the Standings list and the rank must agree on the stat column, the position filter and the own positions | A second map in `statLeaders` would drift from the player page's rank                             |
