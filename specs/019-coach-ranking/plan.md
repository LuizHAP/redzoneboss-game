# Implementation Plan: Coach ranking

**Branch**: `lpansarini/red-19-ranking-de-tecnicos` | **Date**: 2026-11-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/019-coach-ranking/spec.md`

## Summary

When a game of a career's team is recorded, the weekly close (the same transaction as the job and the
press question) stores the points that game earned in a new table. A public page `/ranking` reads
those rows in one aggregated query and builds the three boards with pure functions (week, best
season, career, tie-break, change in places). A switch on the profile sets `users.show_in_ranking`.
Drawn on the Design canvas (v29).

## Technical Context

**Language/Version**: TypeScript (Node, React 19, Next.js App Router)

**Primary Dependencies**: Drizzle ORM over Supabase Postgres, Zod, the league services of RED-14/15

**Storage**: one new table `career_game_points` and one column `users.show_in_ranking` (default true)

**Testing**: Vitest on PGlite for the services, pure unit tests for the rules and the boards, a
simulated season for SC-001, Testing Library for the page

**Target Platform**: the site's Next app (a public Server Component page and one Server Action)

**Project Type**: monorepo web app (`packages/league`, `packages/website`)

**Performance Goals**: the page makes one aggregated read plus one for names (SC-004)

**Constraints**: deterministic, idempotent per game, named constants, nothing public beyond username,
team and points

**Scale/Scope**: 1 page (+ phone), 1 profile switch, 1 table, 1 column, ~8 league files, 2 events

## Constitution Check

- **I Spec-driven from Linear**: spec, branch and issue match; artboards drawn first. Pass.
- **II Tested rules**: points, bonus cap, week start, tie-break and change in places are pure
  functions tested in bands. Pass.
- **III Code organization**: camelCase, no index files, types apart, files under 150 lines. Pass.
- **IV Server-authoritative, deterministic**: the server computes and stores the points; a board is a
  function of the stored rows and the clock passed in. Pass.
- **V Isolated environments, versioned data**: a new table and a defaulted column only. Pass.
- **VI Measured features**: two events, one feature entry and charts. Pass.

## Project Structure

```text
packages/
├── database/src/schema/careerPoints.ts (+ users.showInRanking)
├── shared/src/types/ranking.ts
├── league/src/
│   ├── domains/ranking/
│   │   ├── rankingThresholds/rankingThresholds.ts   # base points, bonus cap, playoff multiplier
│   │   ├── gamePoints/gamePoints.ts                 # a game -> base, bonus, multiplier, points
│   │   ├── weekStart/weekStart.ts                   # the latest Monday 00:00 UTC
│   │   └── buildBoards/buildBoards.ts               # rows -> the three boards with change
│   ├── repositories/ranking/rankingRows.ts          # points rows, the aggregated read, visibility
│   └── services/ranking/
│       ├── recordWeekPoints.ts                      # the weekly close calls it
│       ├── loadTeamRatings.ts                       # rating of each team (lineup strength)
│       ├── loadRankingBoards.ts                     # the page's read
│       └── setRankingVisibility.ts
└── website/
    ├── app/ranking/page.tsx                         # public
    └── game/{screens/rankingScreen, components/profile/rankingSwitch, server/actions/setRankingVisibility.ts}
```

## Phases

Phase 0 [research.md](research.md); Phase 1 [data-model.md](data-model.md),
[contracts/ranking.md](contracts/ranking.md), [quickstart.md](quickstart.md).

## Post-design Constitution Check

Unchanged. The weekly close gains one insert and one rating read.
