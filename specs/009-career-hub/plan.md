# Implementation Plan: Career Bar and HQ

**Branch**: `lpansarini/red-9-barra-da-carreira-e-central-hq` | **Date**: 2026-10-08 | **Spec**:
[spec.md](spec.md)

**Input**: Feature specification from `specs/009-career-hub/spec.md`

## Summary

HQ replaces the dashboard at `/dashboard` and loads in one request. A career bar with the team, the
moment of the season and four tabs sits under the header on HQ, Roster, Schedule and Standings.

- **Backend**: a new `GET /api/hub/:teamId` assembles the whole snapshot from existing tables. Its
  rules are pure, tested functions:
  - the current week, extracted from `getCurrentSeason` so Schedule and HQ share one rule;
  - the four states of the week's game card;
  - lineup strength from the game's starters;
  - the division table in the Standings screen's order, through a comparator moved to `shared`.
- **Advance**: `POST /api/schedule/advance-week` accepts the week to close. It refuses a week with
  unfinished games and is idempotent for a repeated week.
- **Frontend**:
  - a `CareerProvider` loads the snapshot for the bar and HQ;
  - the bar renders from the root layout on the four career routes;
  - HQ is built from small blocks in three columns, one column on narrow screens;
  - the advance flow after a live game is reused, started from a week number, so it works in a bye;
  - the old dashboard and the components only it used are removed.

Two scope points were settled with the user on 2026-10-08 (spec Clarifications):

- Resume reopens the game, which the live game restarts as today (research R12).
- The frontend is built now with the current tokens, and a visual pass against the approved design
  comes before the pull request (R13).

## Technical Context

**Language/Version**: TypeScript 5.3 on Node 24.18 (`.nvmrc`)

**Primary Dependencies**:

- Backend: Express 4, Drizzle ORM 0.36 on Supabase Postgres 17.
- Frontend: React 18, TanStack Router 1.93 (file routes), Tailwind 3.4, Radix Tabs, lucide-react,
  nuqs. No TanStack Query, and none is added.
- Shared: plain TypeScript interfaces for the response types; zod stays shared-only.

**Storage**: the existing tables, read only (see [data-model.md](data-model.md)). No migration.

**Testing**:

- Backend: Vitest on PGlite 0.4.6 through `initTestDatabase({ seed: false, referenceData: true })`
  with each suite's own season and games; supertest against the hub router.
- Frontend: Vitest, Testing Library and MSW, which fails unhandled requests.
- Playwright specs keep finding `dashboard-page`. The quickstart covers the running app.

**Target Platform**: the browser at `localhost:5173` (desktop and about 400 px wide) and the Express
API at `localhost:3001`. The desktop app is retired.

**Project Type**: web application. Yarn workspaces: `packages/backend`, `packages/frontend`,
`packages/shared`.

**Performance Goals**: HQ fully shown within 2 s of opening on the local setup (SC-003).

- The hub makes about ten queries, with no per-game query.
- All 32 teams and all games of the season (about 272 rows) are loaded once each.

**Constraints**:

- One request for HQ, one moment (FR-018).
- The current week rule is the Schedule screen's (FR-017).
- The division order is the Standings screen's (FR-015).
- The servers are never started by an agent.
- Shared world, no auth (RED-7 and RED-11 come later).
- Files: components ≤ 200 lines, services ≤ 150, hooks ≤ 100, camelCase, no index or barrel.

**Scale/Scope**:

- 1 new endpoint and 1 changed endpoint.
- About 9 backend modules and 1 shared utility.
- About 20 frontend components, 1 provider and 1 service; 1 hook reworked.
- 8 files removed.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                    | Check                                                                                                                                                                                                                    | Result |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| I. Spec-Driven from Linear   | The spec holds RED-9 verbatim; Linear's branch name. Every planned file maps to an FR (Project Structure). Open scope points (Resume, design source) are questions in R12 and R13, not code. Defaults are marked pending | Pass   |
| II. Tested Rules             | Each rule ships with a test written to fail first: current week, card states, bye, lineup strength fallback, division order, advance by week (409, idempotent). Tests assert the response or what the coach sees         | Pass   |
| III. Code Organization       | camelCase folders and files named for what they do, `types.ts` per unit, no index or barrel. Services split into a loader and pure builders to stay under 150 lines; HQ split into blocks under 200                      | Pass   |
| IV. Deterministic simulation | No engine rule changes. `determineStarters` only has its parameter type widened. The server still decides every game; HQ only reads and triggers the existing simulate and advance requests                              | Pass   |
| V. Isolated environments     | No migration. Quickstart SQL runs on the local database only and ends with `yarn db:reset`                                                                                                                               | Pass   |
| Quality gates                | `yarn test`, `yarn typecheck`, frontend `npx tsc --noEmit -p .`, `yarn lint`, `yarn prettier --check .`, `yarn lint:arch`, and the quickstart in the running app                                                         | Pass   |

Post-design re-check:

- The design adds no table, no dependency and no new layer.
- The two edits outside HQ each serve an FR and change no behavior beyond it:
  - the `getCurrentSeason` extraction (FR-017);
  - the Standings comparator moved to `shared` (FR-015).
- Still passes.

## Project Structure

### Documentation (this feature)

```text
specs/009-career-hub/
├── plan.md              # This file
├── research.md          # R1–R16
├── data-model.md        # HubSnapshot and its parts, advance-week input, frontend state
├── quickstart.md        # Validation steps 1–12
├── contracts/
│   ├── hub-api.md       # GET /api/hub/:teamId, POST /api/schedule/advance-week, client flow
│   └── career-ui.md     # Career bar, HQ states, blocks, card states, test ids
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/shared/src/
├── types/hub.ts                                   # HubSnapshot and parts (FR-007–FR-018)
└── utils/divisionOrder/
    ├── divisionOrder.ts                           # Standings screen comparator (FR-015)
    └── divisionOrder.test.ts

packages/backend/src/
├── routes/
│   ├── hub.ts                                     # GET /:teamId (FR-018)
│   └── routes.ts                                  # + mount /hub
├── controllers/
│   ├── hubController/
│   │   ├── hubController.ts                       # 404 on unknown team, envelope (FR-018)
│   │   └── hubController.integration.test.ts      # snapshot on PGlite: states, bye, playoffs, no season
│   └── scheduleController/
│       ├── scheduleController.ts                  # getCurrentSeason uses findCurrentWeek (FR-017);
│       │                                          # advanceWeek accepts week (FR-011, FR-012)
│       └── advanceWeekByNumber.integration.test.ts
├── services/hub/
│   ├── hubSnapshotService.ts                      # loads team, season, games, stats, rosters, cap
│   └── types.ts
├── domains/
│   ├── season/findCurrentWeek/
│   │   ├── findCurrentWeek.ts                     # FR-017
│   │   └── findCurrentWeek.test.ts
│   └── hub/
│       ├── buildWeekCard/                         # FR-009 (+ test)
│       ├── lineupStrength/                        # FR-009 (+ test)
│       ├── summarizeRoster/                       # FR-008 (+ test)
│       ├── toHubGame/                             # FR-013, FR-014, FR-016 (+ test)
│       ├── buildDivisionTable/                    # FR-007, FR-015 (+ test)
│       └── buildHubSnapshot/                      # FR-018 (+ test)
└── simulation/roster/starterSelector.ts           # parameter type widened (FR-009)

packages/frontend/src/
├── routes/
│   ├── __root.tsx                                 # CareerProvider + CareerBar on career routes (FR-001, FR-004)
│   ├── dashboard.tsx                              # renders HQ; no-team redirect (FR-006, FR-022)
│   └── dashboard.test.tsx                         # rewritten for HQ
├── lib/career/
│   ├── careerProvider.tsx                         # snapshot, status, reload (FR-018)
│   ├── careerProvider.test.tsx
│   └── types.ts
├── services/hubApi/
│   ├── hubApi.ts                                  # GET /hub/:teamId (FR-018)
│   └── hubApi.test.ts
├── components/
│   ├── team/teamMark/                             # logo or abbreviation in team colors (FR-002, FR-007)
│   ├── career/careerBar/                          # bar, tabs, phase label (FR-001–FR-005)
│   │   └── components/careerTabs/
│   ├── hq/
│   │   ├── hqPage/                                # page states and layout (FR-019–FR-024)
│   │   │   └── components/{hqSkeleton,hqError,hqNoSeason,hqDevTools}/
│   │   ├── weekGameCard/                          # four states, Play, Resume, Advance (FR-009–FR-012)
│   │   │   └── components/{gameDayView,weekDoneView,noGamesView,strengthBar}/
│   │   ├── teamCard/                              # FR-007
│   │   ├── rosterPulse/                           # FR-008
│   │   ├── aroundTheLeague/                       # FR-013
│   │   ├── recentResults/                         # FR-014
│   │   ├── divisionTable/                         # FR-015
│   │   └── teamCalendar/                          # FR-016
│   └── standings/divisionStandings.tsx            # sort through shared divisionOrder (FR-015)
├── hooks/
│   ├── useAdvanceToNextWeek/
│   │   ├── useAdvanceToNextWeek.ts                # week or game, re-entry guard, result (FR-011, FR-012)
│   │   ├── advanceWeekFlow.ts                     # starts from a week; returns ok or failure
│   │   ├── advanceSeasonWeek.ts                   # sends { week }; reports failure
│   │   └── *.test.ts
│   └── useLiveGameBroadcast/usePostGameAdvance.ts # keeps going to HQ after the game (FR-011)
└── (removed, FR-025)
    ├── components/dashboard/{franchiseOverview,quickActions,rosterSummary,salaryCapStatus,seasonProgress}.tsx
    ├── hooks/useSalaryCap/useSalaryCap.ts
    └── components/onboarding/contextualTooltip.tsx + __tests__/contextualTooltip.test.tsx

eslint-legacy-debt.json                            # entries of the removed files dropped (FR-025)
```

**Structure Decision**:

- **Backend**: the hub follows the backend's existing layering, so P-RED-3 can port it context by
  context. The loader (`services/hub`) is the only part that touches the database. Every rule sits
  in a pure function under `domains/hub` or `domains/season`, and the integration test exercises the
  whole route on PGlite.
- **Frontend**: the bar and the snapshot live in the root layout, because four routes share them.
  HQ's blocks are separate units under `components/hq`, each reading its slice of the snapshot.
- **Shared code**: `teamMark` is new, because HQ and the bar need it. The pages that copy the mark
  inline keep their copies (no opportunistic refactor). The Standings comparator moves to `shared`,
  because FR-015 needs the screen and HQ to sort with the same code.

## Follow-up issues (out of scope)

| Finding                                                               | Research |
| --------------------------------------------------------------------- | -------- |
| True resume of a live game left in progress                           | R12      |
| No per-team bye in the generated schedule (weeks 1–16 full, 17 empty) | R5       |
| The Standings screen's division PCT counts a tie as zero              | R6       |
| `determineStarters` picks WR1 again as WR3                            | R7       |

The visual pass against the approved design (R13) is a task group of RED-9, gated on the design
link.

## Complexity Tracking

No violations.
