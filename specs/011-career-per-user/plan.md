# Implementation Plan: One Career per Player

**Branch**: `lpansarini/red-11-uma-carreira-por-usuario` | **Date**: 2026-10-21 |
**Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-career-per-user/spec.md`

## Summary

Each player gets a career: a `careers` row with their team, a season of their own copied from the
league's base 2026 season (the real schedule) and a per-career copy of the rosters
(`career_players`). Seasons get an owner column; games, plays, live games, decided plays and every
stats table belong to the career through their season, so the site's queries and actions scope
everything by the career the session names and check that any game they are given is the career's.
Careers share no rows, which removes the deadlock between players' live games. When a career's
week advances, the play-by-play of the games its team did not play is deleted, keeping what the
standings screens show. The `users` table stops being readable by anyone. The base season and base
rosters stay for the Express (local only, until RED-32).

## Technical Context

**Language/Version**: TypeScript, Node 24

**Primary Dependencies**: Next 16.1.1 (App Router, Server Components, Server Actions), React 19.2,
Drizzle ORM 0.36 with `postgres` 3.4.9 (patched, RED-84), drizzle-kit for migrations, Vitest

**Storage**: Supabase Postgres (transaction pooler in production, the local Supabase in
development), PGlite from the migrations in tests. Schema change: two new tables, one new column on
`seasons`, the year's unique constraint replaced, one policy dropped (data-model.md).

**Testing**: Vitest on PGlite (league, site `server` project, database package); the Express's
suite unchanged on the base season; a real Supavisor for the concurrency check (quickstart §2)

**Target Platform**: Vercel functions (cle1) and the developer's machine

**Project Type**: web app in a yarn-workspaces monorepo (`packages/database`, `packages/league`,
`packages/website`, `packages/backend` local only)

**Performance Goals**: starting a career under 3 s (SC-003); four live games of four careers at once
with no deadlock (SC-002); per-snap numbers kept near RED-84's (p95 47–55 ms through the local
pooler), RED-85 measures and improves them afterwards

**Constraints**: the migration only adds and replaces (safe for the site deployed when it is
applied, D9); no backfill of the shared season into careers (clean start); `users.favorite_team_id`
stays as a column, unused; the Express keeps its tests green

**Scale/Scope**: about 30 roster-column references in league and site code, 6 site queries plus 3
league services on `resolveCurrentSeasonId`, 47 site server files (contracts/careerScope.md), about
16 site test files and 2 league test files that pick the seeded season's games; a whole season under
10 MB per career (SC-004)

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                | Check                                                                                                                                                                                                                                         | Result  |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| I. Spec-driven from Linear               | Started with `/start-issue RED-11`; the issue and its scope comment copied verbatim; the owner's three answers recorded (Clarifications); every task maps to an FR                                                                            | Pass    |
| II. Tested rules                         | Isolation test across every entry point (FR-012), each scope shown failing without it; standings before and after the cleanup (FR-015); `users` policy exercised as the `authenticated` role (FR-014); full suites of every touched workspace | Pass    |
| III. Code organization                   | New league services one per file (`startCareer`, `endCareer`, `rosterOf`, `careerGame`, the cleanup); the facade only changes where it loads rosters; types in their own files                                                                | Pass    |
| IV. Server-authoritative, deterministic  | No change to the engine or to seeded snaps; the server still decides every play, now on the career's rows                                                                                                                                     | Pass    |
| V. Isolated environments, versioned data | One new migration generated from the schema; no applied migration edited; no column dropped (`favorite_team_id` stays); the real project reached only through the push to main; checks on the local and spare stacks only                     | Pass    |
| Quality gates                            | Full suites, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; the running game checked with the owner (quickstart §1); OpenQodex review before the push; `yarn ci:local` on the PR's head                                            | Planned |

Re-checked after Phase 1: no violations; nothing for Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/011-career-per-user/
├── plan.md
├── research.md          # D1–D11
├── data-model.md        # careers, career_players, seasons.career_id, users policy, space
├── quickstart.md        # two careers in the game, four at once through the pooler, space
├── contracts/
│   └── careerScope.md   # every page query and action with its scope
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/database/src/schema/
├── careers.ts                          # new: careers, career_players
└── seasons.ts                          # career_id, unique per career

supabase/migrations/<timestamp>_careers.sql   # generated, plus the policy drop

packages/database/src/testing/supabasePlatformStubs.ts   # auth.uid() from the request settings

packages/league/src/
├── services/career/                    # new: startCareer, endCareer, readActiveCareer
├── repositories/roster/rosterOf.ts     # new: base or career roster source
├── services/season/                    # season-scoped: advanceSeasonWeek (+ cleanup), resetSeason,
│                                       #   resolveCurrentSeasonId (base seasons only)
├── services/season/removeOtherGamesPlays.ts   # new (D7)
├── services/hub/hubSnapshotService.ts  # career season and roster
├── services/roster/, repositories/player/, repositories/stats/,
│   services/playerStatsTracker/        # roster reads through rosterOf
└── services/backgroundGameSimulation/, instantGame/, gameFinalization/
                                        # roster scope from the game's season

packages/website/game/server/
├── session/verifyPlayer.ts, requirePlayer.ts, types.ts   # the active career
├── liveGame/careerGame.ts              # new: the one game ownership check
├── actions/                            # chooseTeam, leaveTeam, games/*, roster/*, season/*
├── data/                               # every query of contracts/careerScope.md
└── testing/                            # careerForTest; existing helpers on careers

packages/website/game/components/standings/teamStatistics.tsx   # no "No plays" for other teams' games
```

**Structure Decision**: the existing monorepo layout; the career logic lives in `packages/league`
next to the season services it scopes, the site keeps only the session, the ownership check and the
pages and actions that call it. The Express is not changed beyond what a changed league signature
forces.

## Complexity Tracking

None.
