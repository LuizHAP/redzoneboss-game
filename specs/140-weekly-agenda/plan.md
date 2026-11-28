# Implementation Plan: This Week's Agenda on the Central

**Branch**: `lpansarini/red-140-pauta-da-semana-lista-do-que-exige` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/140-weekly-agenda/spec.md`

## Summary

The Central's "Your decisions" strip becomes the week's agenda: one card, "This week", at the top of
the Central on the phone and the desktop, listing at most five items in a fixed urgency order: item
0 "Play your first game" or the week's game, the press conference, trade offers, renewals, the
draft, the roster over the limit and the job. Each row has a title, a one-line reason and a link to
the screen that exists. The press conference still opens in place. Empty, it reads "Nothing
pending. Advance the week."

Technical approach (details in `research.md`):

- The list moves from the browser (`buildDecisionRows`) to the server. A pure builder walks an
  ordered array of rules, keeps what is pending, counts it and cuts to five. `getHub` attaches the
  result after `loadHubSnapshot`, so the Central's one server read returns it (R1 to R3).
- One rule covers the week's game and item 0: it shows only while the coach's game can be played or
  resumed now, and it is item 0 when the account never finished a game (R4).
- "Finished a game" is one league `exists` query over the account's careers, ended ones included,
  matching the career's current team or any team in `career_season_goals` for that season. It runs
  only when the game is playable and the season has no result yet, on every page that reads the
  hub, until the season's first game is finished (R5).
- The dashboard page hands the agenda and a per-read id to the Central. In Next 16.4.6 with
  `cacheComponents`, the back button shows the old Central from a hidden `<Activity>`. A read id
  already shown triggers one `router.refresh()` behind the skeleton (R6, R7).
- Two browser events, `agenda_shown` and `agenda_item_opened`, and four charts on "Redzone ·
  Engajamento". The five existing `central.*` `feature_used` names stay (R10, R11).

No migration, no new table or column.

## Answers to the points the spec left to the plan

1. **The "finished a game" query across careers whose team changed** (FR-007): R5. The
   career's current team or any `career_season_goals` team for the same career and season,
   completed games only, every career of the account. `career_job_standings` was rejected: it is
   written only when the week closes, and is empty before 2026-11-10.
2. **Does the browser's back button show a cached Central in Next 16?** (FR-013): yes. Next keeps
   the last three segments mounted in hidden `<Activity>` boundaries when `cacheComponents` is on
   (`MAX_BF_CACHE_ENTRIES`, `layout-router.js`). The fix is in R7: a read id per page render, a
   registry of the ids shown, one refresh behind the skeleton when an old id comes back.
3. **Five rows at 360 × 640** (FR-010): about 477 px of 640 with the header, the two-row career bar,
   the padding, the heading and five 52 px rows; about 449 of 720 on the desktop (R9). Checked by
   eye in the quickstart; tests check the order and the row classes.
4. **The analytics snapshot**: RED-130's `existingDashboards.test.ts` snapshot locks
   Engajamento's queries. The four new charts update it on purpose, on that file only, and the diff
   must hold only them (R11).

## Technical Context

**Language/Version**: TypeScript 5.9.3

**Primary Dependencies**: Next.js 16.4.6 (App Router, `cacheComponents: true`), React 19.2.3,
Tailwind CSS, Drizzle ORM 0.45.4, posthog-js through `trackEvent`

**Storage**: Supabase Postgres, read only (`games`, `seasons`, `careers`, `career_season_goals`).
No schema change.

**Testing**: Vitest 3.2.7; PGlite test databases built from the migrations
(`createTestDatabase`, `openServerTestDatabase`); Testing Library with the mocked `trackEvent` and
`next/navigation`; the dashboards' catalog and snapshot tests

**Target Platform**: The game under `/play` in the site's Next app, in phone and desktop browsers

**Project Type**: Web application in a Yarn monorepo (`packages/website`, `packages/league`)

**Performance Goals**: no added query on the Central's read except item 0's `exists`, which runs
only when the week's game is playable and the season has no completed game of the team

**Constraints**: five items visible with no scroll at 360 × 640 and 1280 × 720 (FR-010); tap
targets of 44 px on a phone (FR-009); no full page reload to clear a resolved item (FR-012,
FR-013); copy in English (FR-015); no choice, order or cut of items in the browser (FR-003)

**Scale/Scope**: 8 item types, one card, one server read, 2 events, 4 charts; about 30 files
touched or added, 6 deleted

### Validation limits

The card writes nothing new. The only write it reaches is the press answer, through the existing
`answerPress` action and its schema, unchanged.

### Contract status

Everything is in this repository. No external backend. `getHub`, `readAgenda`, the rules and the
league read are built here (`contracts/agendaRead.md`).

### States

| State                       | Where it is defined                            | Shown                                                 |
| --------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Loading                     | `HqSkeleton` (FR-016)                          | agenda placeholder first, then the week card          |
| Restored by the back button | research R7                                    | `HqSkeleton` until the refresh brings a fresh read    |
| Empty                       | FR-014, board "Central · pauta vazia"          | "Nothing pending. Advance the week." with "All clear" |
| Error                       | `HqError` (unchanged)                          | no agenda, no event                                   |
| No season                   | `HqNoSeason` (unchanged)                       | no agenda, no event                                   |
| No permission               | the Central requires a team player (unchanged) | no agenda                                             |

### Copy

All English (FR-015). New strings: "This week", "N pending", "All clear", "Nothing pending.
Advance the week.", "Play your first game", "Week N game", "Wild Card game", "Divisional game",
"Conference Championship", "Super Bowl", "In progress · Q3 8:12", "Lions at Lambeau Field, 1:00 PM",
"Play", "Resume", "Answer". Every other row keeps the strip's text.

### Design source

The published canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz),
page "Carreira": "Central · pauta da semana (RED-140)", "…, celular", "Central · pauta vazia
(RED-140)" desktop and phone, "Central · primeira partida (RED-140)". Components: `CentralAgenda`
(the card: rows 46 px desktop and 52 px phone, phone on two lines, pill colors, CTA 44 px),
`CentralAgendaWeekCard`, `CentralAgendaScreen` (agenda above the week card in the left column, team
card and division table on the right, unchanged). The optional board of the press item opened in
place was not drawn; the in-place press block is RED-128's, unchanged.

Deviations the build makes on purpose: none planned. The artboards do not show the draft, roster,
renewals or playoff rows; those follow R4 and FR-005's "as today".

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                   | Check                                                                                                                                                                                                                                                                                                                                                                                                                           | Result                            |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| I. Spec-Driven from Linear                  | The spec copies RED-140 verbatim. Every file below maps to an FR (see Project Structure). The strip's deletion is FR-001. The `featureCatalog.ts` descriptions change only because the strip they name is gone (FR-001, FR-018). The spec's clarifications were decided unattended; the owner confirms them before `/speckit-implement`.                                                                                        | Pass (owner confirmation pending) |
| II. Tested Rules (NON-NEGOTIABLE)           | Tests come first in every story: order, cap and module rules of the builder; each rule's copy; the "finished a game" read on PGlite; `getHub` with the agenda; the card (items, empty, press answer, unknown type); the Central's order; the back-button hook; both events; the charts. Each test is shown to fail with its change reverted. Full suites of the league and website workspaces in Polish. No statistical output. | Pass                              |
| III. Code Organization                      | camelCase folders and files named for what they do; no `index` files; no barrels. `hubSnapshotService.ts` (already 192 lines) is not touched. Rules split in three files to stay under 100 lines each. The charts go in their own file so `engagementDashboard.ts` grows by one line. Components under 200 lines, hooks under 100, types in `types.ts`.                                                                         | Pass                              |
| IV. Server-Authoritative, Deterministic     | The server chooses, orders and cuts the items (FR-003). The builder has no clock and no randomness. The browser only renders, keeps an answered press in place and refreshes a stale read.                                                                                                                                                                                                                                      | Pass                              |
| V. Isolated Environments and Versioned Data | No schema change, no migration. Manual checks on the local Supabase only (quickstart).                                                                                                                                                                                                                                                                                                                                          | Pass                              |
| VI. Measured Features                       | `agenda_shown` and `agenda_item_opened` in `eventProperties.ts` and `eventCatalog.ts`, sent through `trackEvent`; four charts on Engajamento; `catalogCoverage.test.ts` passes; `/sync-dashboards` after the merge. No account id or email in the events.                                                                                                                                                                       | Pass                              |

Re-check after Phase 1 design: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/140-weekly-agenda/
├── spec.md
├── plan.md              # This file
├── research.md          # R1–R13
├── data-model.md        # Agenda, items, rules, the finished-game read, browser state
├── quickstart.md        # Automated checks and the manual scenarios in the Orca browser
├── contracts/
│   ├── agendaRead.md    # getHub, readAgenda, buildAgenda, rules, hasFinishedCareerGame, routes
│   ├── agendaCard.md    # Props down the Central, the card, rows, hooks, layout
│   └── events.md        # agenda_shown, agenda_item_opened, feature_used, charts
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/league/src/services/career/
├── hasFinishedCareerGame.ts            # new: the "finished a game" read (FR-007)
└── hasFinishedCareerGame.test.ts       # new (PGlite)

packages/website/app/play/dashboard/
└── page.tsx                            # changed: agenda and readId to DashboardScreen (FR-001, FR-013)

packages/website/game/server/data/hub/
├── getHub.ts                           # changed: returns HubRead with the agenda (FR-003)
├── getHub.test.ts                      # unchanged, still passes with the agenda in the read
├── getHubAgenda.test.ts                # new (PGlite): the agenda in the Central's read (US1, US2, US3)
├── types.ts                            # new: HubRead
└── agenda/                             # new
    ├── types.ts                        # Agenda, AgendaItem, AgendaSource, AgendaRule
    ├── buildAgenda.ts                  # the ordered walk, the count and the cut (FR-003, FR-004)
    ├── buildAgenda.test.ts
    ├── agendaRules.ts                  # AGENDA_RULES in urgency order (FR-004, FR-011)
    ├── weekGamePlayable.ts             # the game can be played or resumed now (FR-005)
    ├── weekGameItem.ts                 # first_game or game (FR-005, FR-006)
    ├── weekGameItem.test.ts
    ├── decisionItems.ts                # press, trades, renewals, job, as today (FR-002, FR-005)
    ├── decisionItems.test.ts
    ├── draftItems.ts                   # draft, roster cut, as today (FR-002, FR-005)
    ├── draftItems.test.ts
    ├── readAgenda.ts                   # server-only: item 0's read and the build (FR-003, FR-007)
    └── readAgenda.test.ts              # PGlite

packages/website/game/screens/dashboardScreen/
├── dashboardScreen.tsx, types.ts       # changed: agenda and readId props
├── dashboardScreen.test.tsx            # changed: props; the strip's link test moves to the agenda test
├── dashboardScreenAgenda.test.tsx      # new: the agenda's rows open their screens, at the top of the Central
└── dashboardScreenStates.test.tsx      # changed: props; a restored read shows the skeleton and refreshes

packages/website/game/components/hq/
├── agendaCard/                         # new (FR-001, FR-002, FR-008 to FR-012, FR-014, FR-015, FR-017, FR-018)
│   ├── agendaCard.tsx
│   ├── agendaCard.constants.ts         # tone dots, row classes
│   ├── types.ts
│   ├── agendaCard.test.tsx             # items, counter, empty, unknown type
│   ├── agendaCardPress.test.tsx        # press answered in place
│   ├── hooks/
│   │   ├── useAgendaShown.ts
│   │   └── useAgendaShown.test.tsx
│   └── components/
│       ├── agendaLinkRow/agendaLinkRow.tsx, types.ts, agendaLinkRow.test.tsx
│       └── agendaPressRow/agendaPressRow.tsx, types.ts, agendaPressRow.test.tsx
├── hqPage/hqPage.tsx, types.ts         # changed: props, useFreshCentral, skeleton while restored
├── hqPage/components/hqContent/hqContent.tsx, types.ts      # changed: agenda first (FR-001)
├── hqPage/components/hqContent/hqContent.test.tsx           # changed: order, four blocks
├── hqPage/components/hqContent/hqContentDemoLeague.test.tsx # changed: agenda built from the city-only snapshot
├── hqPage/components/hqContent/hqContentPhases.test.tsx     # changed: props
├── hqPage/components/hqSkeleton/hqSkeleton.tsx, hqSkeleton.test.tsx  # changed: order (FR-016)
└── decisionsStrip/                     # deleted (FR-001)

packages/website/game/hooks/useFreshCentral/   # new (FR-013)
├── useFreshCentral.ts
├── shownReads.ts
└── useFreshCentral.test.tsx

packages/website/game/lib/career/decisionRows/  # deleted (FR-003): buildDecisionRows.ts, its test, types.ts

packages/website/game/__tests__/mocks/
└── agenda.ts                           # new: makeAgenda, agenda items for the card and content tests

packages/website/lib/analytics/
├── eventProperties.ts                  # changed: AgendaItemType, agenda_shown, agenda_item_opened (FR-019)
├── eventCatalog.ts                     # changed: both entries (FR-019)
├── featureCatalog.ts                   # changed: five central.* descriptions say "agenda row" (FR-018)
└── dashboards/
    ├── agendaCharts.ts                 # new: the four charts (Measurement)
    ├── agendaCharts.test.ts            # new
    ├── engagementDashboard.ts          # changed: spreads AGENDA_CHARTS; central clicks description
    └── __snapshots__/existingDashboards.test.ts.snap   # updated on purpose
```

**Structure Decision**: the server half lives next to `getHub` in `game/server/data/hub/agenda/`
(R1), the one league read beside the other career reads (`readActiveCareer.ts`), the card beside
the other Central blocks in `game/components/hq/`, and the back-button hook in `game/hooks/`.

## Complexity Tracking

No violation to justify. `hubSnapshotService.ts` (192 lines) and `engagementDashboard.ts` (514
lines) are already over the size limits. This plan adds nothing to the first and one line to the
second.

## Risks and open questions for the owner

1. **Clarifications decided unattended** (spec, Session 2026-11-28): replace the strip, keep the
   roster and job rows, the new order, item 0 in the game's place, no game item while the draft is
   open, the press answer's behavior, English copy, the cap with no "more" link, the kept
   `feature_used` names. The plan builds them as written. The owner confirms before the build.
2. **Item 0 comes back after "Restart from zero", "Change Team" or "Reset Season"**: these delete
   every career of the account, and FR-007 reads saved games. Their dialog already says "You will
   start over as a brand-new account". Proposed: keep it.
3. **Draft row reason** (R12): FR-005 says "as today", and the clarification says the draft item
   "says that week 1 waits for it". Today's text says so only when no pick is known. Proposed: keep
   today's text.
4. **Playoff titles** (R4): "Wild Card game", "Divisional game", "Conference Championship", "Super
   Bowl", not drawn on the canvas. Proposed as written.
5. **The back-button fix** (R7) relies on Next 16.4.6 internals (hidden `<Activity>` for the last
   three segments). The read id works whether Next restores from an Activity or from its router
   cache. In development, React's StrictMode can cause one extra refresh on a fresh visit if the
   macrotask guard is removed; the hook's test covers the guard.
6. **The first-game funnel's last step**: `game_finished` is not sent for a game finished by instant
   simulation (advancing the week), so those first games do not reach the funnel's third step.
7. **A roster short of a position** still blocks week 1 (`draftClosedGuard`'s `roster_short`) while
   the game row shows Play, as the week card does today. Out of scope.
