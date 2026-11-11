# Implementation Plan: Market: cap, free agency and releases

**Branch**: `lpansarini/red-17-mercado-free-agency-trocas-draft` | **Date**: 2026-11-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/017-market-free-agency/spec.md`

## Summary

A career-scoped market over `career_players`. Pure rules in `domains/market` (asking contract,
interest, offer validation, cap summary, release rule, the AI's signing plan) feed three services:
`loadMarketPage` (cap tab and free agent list), `makeOffer` and `releasePlayer` (each one transaction
that locks the career row, so two offers cannot pass the cap). The weekly close and the offseason call
`runAiMarket` for the other 31 teams, seeded by career and week. The page `/play/market` has two tabs,
the Roster gets a release action with a confirmation, and the Central gets a block. Drawn on the Design
canvas (boards from x=21400, shown to and accepted by the owner on 2026-11-11).

## Technical Context

**Language/Version**: TypeScript (Node, React 19, Next.js App Router)

**Primary Dependencies**: Drizzle ORM over Supabase Postgres, Zod, the league services of RED-14/19

**Storage**: one column `career_players.unsigned_weeks integer not null default 0`; no new table

**Testing**: Vitest on PGlite for services, pure unit tests for the rules, a randomized sequence test
for SC-001, Testing Library for the screens

**Target Platform**: the site's Next app (Server Components and Server Actions)

**Project Type**: monorepo web app (`packages/league`, `packages/website`)

**Performance Goals**: the market of a week for 31 teams in a constant number of reads (SC-005)

**Constraints**: deterministic, named constants, cap and roster limits never passed, one transaction
per offer or release, nothing for a dismissed coach

**Scale/Scope**: 1 page with 2 tabs (+ phone), 1 roster action, 1 HQ block, 1 column, ~14 league
files, 3 events

## Constitution Check

- **I Spec-driven from Linear**: spec, branch and issue match; artboards drawn and accepted first. Pass.
- **II Tested rules**: interest, ask, validation, release rule and AI plan are pure functions tested
  with bands and a random-sequence invariant. Pass.
- **III Code organization**: camelCase, no index files, types apart, files under 150 lines. Pass.
- **IV Server-authoritative, deterministic**: every answer is computed on the server from stored rows;
  the AI uses a seeded generator. Pass.
- **V Isolated environments, versioned data**: one defaulted column in a new migration; the previous
  release ignores it. Pass.
- **VI Measured features**: three events, one feature entry and charts. Pass.

## Project Structure

```text
packages/
├── database/src/schema/careerPlayers.ts (+ unsignedWeeks)
├── shared/src/types/market.ts
├── league/src/
│   ├── domains/market/
│   │   ├── marketThresholds/marketThresholds.ts     # named values: minimums, years, interest weights
│   │   ├── askingContract/askingContract.ts         # rating, age, weeks unsigned -> salary and years
│   │   ├── interest/interest.ts                     # offer, player, team -> score, level, factors
│   │   ├── validateOffer/validateOffer.ts           # offer, cap state, roster counts -> reason or null
│   │   ├── capSummary/capSummary.ts                 # rows, rules -> payroll, space, expiring, top salaries
│   │   ├── releaseRule/releaseRule.ts               # roster after release -> allowed or reason
│   │   ├── marketWindow/marketWindow.ts             # season status -> open, in_season, closed
│   │   ├── planAiSignings/planAiSignings.ts         # teams, pool, random -> signings
│   │   └── planExpiringReleases/planExpiringReleases.ts  # offseason: AI teams' expiring bench players
│   ├── repositories/market/marketRows.ts            # career rosters, free agents, writes
│   └── services/market/
│       ├── loadMarketPage.ts
│       ├── makeOffer.ts
│       ├── releasePlayer.ts
│       ├── runAiMarket.ts                           # weekly close and offseason call it
│       └── releaseExpiring.ts                       # offseason step
└── website/
    ├── app/play/market/page.tsx
    └── game/
        ├── screens/marketScreen/                    # tabs, filters, offer panel, results
        ├── components/hq/marketBlock/               # the Central's block
        ├── components/roster/releaseDialog/         # confirmation from the Roster
        ├── server/actions/{makeOffer,releasePlayer}.ts
        └── server/data/market/getMarketPage.ts
```

## Phases

Phase 0 [research.md](research.md); Phase 1 [data-model.md](data-model.md),
[contracts/market.md](contracts/market.md), [quickstart.md](quickstart.md).

## Post-design Constitution Check

Unchanged. The weekly close gains one AI step and one counter update; the offseason gains one release
step and one AI step.
