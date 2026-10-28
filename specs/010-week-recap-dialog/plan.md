# Implementation Plan: Week recap after advancing

**Branch**: `lpansarini/red-10-resumo-da-semana-depois-de-avancar` | **Date**: 2026-10-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/010-week-recap-dialog/spec.md`

## Summary

The Central's snapshot gains an optional recap of the week just closed, built from the season's
games it already loads, when the dashboard page is opened with `?recap=N` and `N` is the latest
closed week. Both advance paths (the Central's Advance and the live game's final continue) land on
that address after a successful advance; a dialog over the Central shows the team's result or why
it had none, every other game of the week, and CONTINUE, which drops the week from the address.
One browser event and one chart measure it.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next 16 (App Router, Server Components), React 19, Radix Dialog (the
game's `components/ui/dialog`), Tailwind, existing league hub domain

**Storage**: none new; reads `games` and `team_stats` the Central already loads

**Testing**: Vitest (league domain and service on PGlite; website components and hooks with
Testing Library; the dashboard page with the server test database)

**Target Platform**: the site's Next app (Vercel) and the local stack

**Project Type**: monorepo (shared, league, website)

**Performance Goals**: no extra query; the recap opens with the Central's render (SC-002)

**Constraints**: the address is untrusted (research D2); the old release keeps working (no schema
change); game copy in English

**Scale/Scope**: one dialog, at most 16 games

## Constitution Check

| Principle                | Check                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Spec holds the issue verbatim; every hunk maps to an FR or a task below.                                                                                       |
| II. Tested rules         | `buildWeekRecap` rules (valid week, off reasons) unit-tested; scores checked against saved games on PGlite; dialog, hook and both paths tested. Not a bug fix. |
| III. Code organization   | New domain function in its own folder; dialog split into the dialog, the team line and the hook; each under its limit.                                         |
| IV. Server-authoritative | The recap only reads saved results; the client never builds a score.                                                                                           |
| V. Isolated environments | No migration.                                                                                                                                                  |
| VI. Measured             | `week_recap_viewed` + a chart on the engagement dashboard (research D6).                                                                                       |

Gates pass; nothing in Complexity Tracking.

Post-design re-check: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/010-week-recap-dialog/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/weekRecap.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code

```text
packages/shared/src/types/hub.ts                         # HubWeekRecap, HubRecapOffReason, HubSnapshot.recap

packages/league/src/domains/hub/
├── buildWeekRecap/{buildWeekRecap.ts, types.ts, buildWeekRecap.test.ts}   # research D2, D3
└── buildHubSnapshot/{buildHubSnapshot.ts, types.ts}                       # recapWeek in, recap out
packages/league/src/services/hub/hubSnapshotService.ts                     # recapWeek parameter

packages/website/
├── app/play/dashboard/page.tsx                          # reads ?recap, passes it to getHub
├── game/server/data/hub/getHub.ts                       # recapWeek parameter
├── game/navigation/gamePaths.ts                         # dashboardRecap(week, from?)
├── game/components/hq/hqPage/hqPage.tsx                 # replace to the recap after Advance; renders the dialog
├── game/components/hq/weekRecap/
│   ├── weekRecap.tsx, types.ts, weekRecap.test.tsx      # the dialog
│   └── components/recapTeamLine/recapTeamLine.tsx       # the team's result or off reason
├── game/hooks/useWeekRecap/useWeekRecap.ts (+ test)     # open/close, address clean-up, the event
├── game/hooks/useLiveGameBroadcast/usePostGameAdvance.ts # recap address after an ok advance
├── game/__tests__/mocks/hubSnapshot.ts                  # recap: null
└── lib/analytics/{eventProperties.ts, eventCatalog.ts, dashboards/engagementDashboard.ts}
```

**Structure Decision**: the rules live in the league's hub domain next to `buildWeekCard`, so the
Central's one load carries them; the website only reads the address and draws.

## Spec amendments made while planning

- Measurement: the chart goes on the engagement dashboard ("Redzone · Engajamento"); the game has
  no Central dashboard (research D6).
- Edge cases: a closed week without games (the 2026 season's empty week 17, closed by "Start the
  playoffs") opens no recap (research D2).

## Complexity Tracking

None.
