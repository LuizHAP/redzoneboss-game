---
description: 'Task list for RED-110: league leaders open the player page'
---

# Tasks: League leaders open the player page

**Input**: Design documents from `specs/110-leaders-player-page/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/playerPageLinks.md](contracts/playerPageLinks.md)

**Tests**: required by the constitution (principle II): every rule ships with a test that fails
without it.

**Organization**: tasks are grouped by user story. Paths are relative to `packages/website/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies)
- **[Story]**: the user story the task belongs to (US1, US2)

## Phase 1: Setup

- [x] T001 Confirm the worktree has its dependencies and env files (`yarn install`, `.env`, `.env.development.local`) at the repository root of `.worktrees/red-110`

---

## Phase 2: Foundational (blocking prerequisites)

- [x] T002 Add `playerFromLeaders(playerId, category)` and `standingsLeadersOf(category)` to `game/navigation/gamePaths.ts`, building the addresses of [contracts/playerPageLinks.md](contracts/playerPageLinks.md) with `URLSearchParams`

**Checkpoint**: both paths exist; US1 and US2 can start.

---

## Phase 3: User Story 1 - Open a leader's page from the Standings (Priority: P1) 🎯 MVP

**Goal**: every top 10 row and the "Your player" row on the Players tab is a link to that player's page.

**Independent Test**: on the Players tab, each row is a link to `playerFromLeaders(id, category)`, and the links follow the category on screen.

### Tests for User Story 1

- [x] T003 [US1] Test in `game/components/standings/playerPerformance/playerPerformance.test.tsx`: the top 10 rows and the "Your player" row are links to `playerFromLeaders(id, 'passingYards')`; after picking Rushing Yards they carry `rushingYards`

### Implementation for User Story 1

- [x] T004 [US1] Render `LeaderRow` as a `next/link` `Link` with an `href` prop, keeping the hover and focus classes, and drop `onPlayerClick` in `game/components/standings/playerPerformance/components/leaderRow/leaderRow.tsx` and its `types.ts`
- [x] T005 [US1] Give each `LeaderRow`, the "Your player" row included, its `href` from `PlayerPerformance` and drop `onPlayerClick` in `game/components/standings/playerPerformance/playerPerformance.tsx` and its `types.ts`

**Checkpoint**: the rows link to the page, which still shows the news back link and counts `direct`.

---

## Phase 4: User Story 2 - Come back to the leaders and count the visit (Priority: P2)

**Goal**: a page opened from the Standings goes back to the same category with "← League leaders" and counts `source: 'standings'`.

**Independent Test**: from the Standings the back link reads "← League leaders" to the category and the event carries `source: 'standings'`; from the news nothing changes.

### Tests for User Story 2

- [x] T006 [P] [US2] Test in `game/lib/players/playerPageOrigin.test.ts`: every row of the contract's back link table, plus repeated (`string[]`) values
- [x] T007 [P] [US2] Test in `game/screens/playerScreen/playerScreen.test.tsx`: from the Standings the back link and `player_page_viewed { source: 'standings' }`; from the news the back link stays "← League news"

### Implementation for User Story 2

- [x] T008 [US2] Add `PlayerPageSource`, `PlayerPageOrigin` and `PlayerPageQuery` in `game/lib/players/types.ts` (data-model.md)
- [x] T009 [US2] Write `playerPageOriginOf(query)` in `game/lib/players/playerPageOrigin.ts`, checking the category against `STAT_CATEGORIES`
- [x] T010 [US2] `PlayerScreenProps` takes `origin`; the back link reads `origin.backLink`; the tracker's `source` type comes from `game/lib/players/types.ts`, in `game/screens/playerScreen/playerScreen.tsx`, `types.ts` and `components/playerViewTracker/types.ts`
- [x] T011 [US2] Pass `playerPageOriginOf(query)` to `PlayerScreen` in `app/play/players/[playerId]/page.tsx`
- [x] T012 [P] [US2] Analytics: `source` gains `'standings'` in `lib/analytics/eventProperties.ts`; the descriptions in `lib/analytics/eventCatalog.ts` and `lib/analytics/dashboards/engagementDashboard.ts` name the Standings

**Checkpoint**: both stories work on their own.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T013 Revert check: each new test fails with its change reverted and passes with it applied
- [x] T014 `yarn test:website`, the website typecheck, ESLint on the changed files and `prettier --check` on the changed files and `specs/110-leaders-player-page`
- [ ] T015 Run [quickstart.md](quickstart.md) in the Orca browser against the local stack, compared with the RED-110 artboards

---

## Dependencies & Execution Order

- Setup (T001) → Foundational (T002) → US1 and US2.
- US1 and US2 do not depend on each other.
- Inside US2: T008 before T009; T009 before T010 and T011.
- Polish after both stories.

## Parallel Example

```text
# US2, once T002 is done:
T006 playerPageOrigin.test.ts
T007 playerScreen.test.tsx
T012 analytics catalog and chart descriptions
```

## Implementation Strategy

1. MVP: Setup, Foundational and US1. The rows link to the page; validate on the Players tab.
2. US2: the back link, the origin and the event.
3. Polish: revert checks, the full website suite, the quickstart against the artboards.
