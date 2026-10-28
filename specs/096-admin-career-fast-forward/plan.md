# Implementation Plan: Admin fast-forwards a career through real weeks

**Branch**: `lpansarini/red-96-admin-avancar-uma-carreira-simulando-as-semanas-de-verdade` | **Date**: 2026-10-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/096-admin-career-fast-forward/spec.md`

## Summary

An admin page loops one server call per week. Each call plays one step of the career through the
same functions a player reaches (kickoff + Sim to End for the team's game, the week advance, the
offseason), while a mark on the career, refreshed every step and lapsing after 3 minutes, makes
every game action of the owner refuse and every game page show a waiting screen. The run is
recorded as one admin event in PostHog.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next 16 (App Router, Server Actions), Drizzle, existing league services

**Storage**: Supabase Postgres; one nullable jsonb column `careers.fast_forward` (data-model.md)

**Testing**: Vitest on PGlite (league services, website server actions), Testing Library for the
admin panel

**Target Platform**: the site's Next app on Vercel (Fluid compute, 300 s per function)

**Project Type**: monorepo (database, league, website)

**Performance Goals**: one step well under 100 s (SC-003); measured in the league test (research D5)

**Constraints**: the old release keeps working on the new schema; the owner's player events are not
sent for fast-forwarded weeks (research D6)

**Scale/Scope**: one run at a time per career; a full season is about 22 steps

## Constitution Check

| Principle                | Check                                                                                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Issue copied verbatim; owner's three answers recorded in the spec; every task maps to an FR                                                                 |
| II. Tested rules         | Each FR gets a test: step kinds, target reached, mark taken/refused/lapsed, owner refused, failure leaves the last closed week, event sent once             |
| III. Code organization   | New units in their own folders (`league/services/fastForward/*`, `admin/screens/careerFastForwardScreen/*`), services under 150 lines, components under 200 |
| IV. Server-authoritative | All game changes stay on the server; the browser only asks for the next step                                                                                |
| V. Isolated environments | One additive migration, applied by drizzle-kit; tests on PGlite                                                                                             |
| VI. Measured             | `admin_career_fast_forwarded` in the catalog, `offDashboard` with its reason                                                                                |

Gate: pass, before and after design.

## Project Structure

### Documentation (this feature)

```text
specs/096-admin-career-fast-forward/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/adminFastForward.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
packages/database/src/schema/careers.ts                 # fast_forward column
supabase/migrations/<timestamp>_career_fast_forward.sql # generated

packages/league/src/services/fastForward/
├── types.ts                       # FastForwardTarget, FastForwardMark, FastForwardStep
├── fastForwardMark/               # take, touch, clear, isHeld (lapse)
├── targetReached/                 # target vs season state, refused targets
├── fastForwardWeek/               # one step (research D1)
└── listCareers/                   # careers for the admin list
packages/league/src/services/career/readActiveCareer.ts # + fastForwarding

packages/website/game/server/actions/playerAction.ts    # career_busy refusal
packages/website/game/server/actions/types.ts           # career_busy code
packages/website/game/server/session/requirePlayer.ts   # redirect to /play/updating
packages/website/game/screens/careerUpdatingScreen/     # waiting screen
packages/website/app/play/updating/page.tsx

packages/website/admin/server/actions/careers/          # start, step, cancel
packages/website/admin/screens/careersScreen/           # list
packages/website/admin/screens/careerFastForwardScreen/ # run panel (client loop)
packages/website/app/admin/careers/page.tsx
packages/website/app/admin/careers/[careerId]/page.tsx
packages/website/admin/lib/adminPaths.ts                # + careers
packages/website/admin/components/adminSidebar/         # + Careers link

packages/website/lib/analytics/eventProperties.ts       # admin_career_fast_forwarded
packages/website/lib/analytics/eventCatalog.ts          # its description, offDashboard
```

**Structure Decision**: league owns the rules (mark, target, step); the website owns the admin
actions, the screens and the owner's refusal.

## Complexity Tracking

None.
