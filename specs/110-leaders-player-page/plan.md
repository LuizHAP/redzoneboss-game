# Implementation Plan: League leaders open the player page

**Branch**: `lpansarini/red-110-standings-lideres-da-liga-abrem-a-pagina` | **Date**: 2026-11-25 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/110-leaders-player-page/spec.md`

## Summary

Every row of the Standings "Players" tab, the top 10 and the "Your player" row, becomes a real link
to the player page RED-103 built, as the RED-110 artboards draw it. The link carries where the coach
came from and the category on screen (`/play/players/<id>?from=standings&category=rushingYards`).
The player page reads both: its back link becomes "← League leaders" to the same category, and
`player_page_viewed` is sent with `source: 'standings'`. Decisions in [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5, React 19

**Primary Dependencies**: Next.js App Router (`next/link`), `nuqs` for the tab's query state

**Storage**: N/A (no league, shared or database change; the leaders read already has each player's
id)

**Testing**: Vitest and Testing Library (`|game|` and `|site|` projects)

**Target Platform**: the game in the browser, under `/play`

**Project Type**: web application (monorepo; only `packages/website` changes)

**Performance Goals**: no new request; the links are plain anchors

**Constraints**: the query values come from the address, so they are untrusted; the player page
stays a Server Component

**Scale/Scope**: 11 rows per category, 12 categories; one page reads two query values

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

- **I. Spec-Driven from Linear**: the spec copies RED-110 verbatim; FR-001 to FR-007 map to the
  tasks; the clarification was answered on 2026-11-25. The design source is the RED-110 artboards.
  Pass.
- **II. Tested Rules**: the links, the origin parsing, the back link and the event each get a test
  that fails without the change. Pass.
- **III. Code Organization**: one unit per file; new types in `game/lib/players/types.ts`;
  `leaderRow` and `playerScreen` stay under 200 lines. Pass.
- **IV. Server-Authoritative Simulation**: not touched. Pass.
- **V. Isolated Environments and Versioned Data**: no migration. Pass.
- **VI. Measured Features**: `player_page_viewed.source` gains `standings`; the catalog and the
  `player_pages_by_source` chart name it; `/sync-dashboards` after the merge. Pass.

Post-design re-check: the design adds no dependency, no storage and no server code. Still passes.

## Project Structure

### Documentation (this feature)

```text
specs/110-leaders-player-page/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── playerPageLinks.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/website/
├── app/play/players/[playerId]/page.tsx                 # passes the origin read from the address
├── game/navigation/gamePaths.ts                         # playerFromLeaders, standingsLeadersOf
├── game/lib/players/
│   ├── types.ts                                         # PlayerPageSource, PlayerPageOrigin, PlayerPageQuery
│   ├── playerPageOrigin.ts                              # playerPageOriginOf(query)
│   └── playerPageOrigin.test.ts
├── game/screens/playerScreen/
│   ├── playerScreen.tsx                                 # back link from the origin
│   ├── types.ts
│   ├── playerScreen.test.tsx
│   └── components/playerViewTracker/types.ts
├── game/components/standings/playerPerformance/
│   ├── playerPerformance.tsx                            # each row's href
│   ├── types.ts
│   ├── playerPerformance.test.tsx
│   └── components/leaderRow/{leaderRow.tsx,types.ts}    # the row is a Link
└── lib/analytics/
    ├── eventProperties.ts
    ├── eventCatalog.ts
    └── dashboards/engagementDashboard.ts
```

**Structure Decision**: a website-only change. The origin parsing is a pure function in
`game/lib/players/`, next to the player page's other helpers, so the page and its tests share it.

## Complexity Tracking

No violation to justify.
