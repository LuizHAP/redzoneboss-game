# Implementation Plan: Division tables ordered like the playoff seeds

**Branch**: `lpansarini/red-100-ordem-das-divisoes-ignora-empates-e-contradiz-os-seeds` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/100-division-order-ties/spec.md`

## Summary

The server already returns each division in the seeds' order (win percentage, head-to-head, points
for, season coin toss) and stamps `divisionRank` from it. Both division tables then re-sort that
list with `divisionOrder` (wins, then point differential), which is the bug. The fix removes the
re-sort: the Standings and the Central keep the server's order, so first place is the seed's
division winner by construction. `divisionOrder` and its test are deleted, since nothing else
uses them.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: existing `@endzone/league` standings service, React 19

**Storage**: none, no schema change

**Testing**: Vitest on PGlite (league), Testing Library (website)

**Target Platform**: the site's Next app and the local Express

**Project Type**: monorepo (shared, league, website)

**Performance Goals**: none; fewer operations than today

**Constraints**: none; no new data, same payloads

**Scale/Scope**: 8 division tables per screen

## Constitution Check

| Principle                | Check                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Issue copied verbatim; every task maps to an FR                                                               |
| II. Tested rules         | Bug-fix tests fail with the fix reverted: the issue's two cases at the Central, the Standings and the service |
| III. Code organization   | Only deletions and one-line changes; no new unit over the size limits                                         |
| IV. Server-authoritative | The order comes from the server's standings, the browser does not decide it                                   |
| V. Isolated environments | No migration, tests on PGlite                                                                                 |
| VI. Measured             | None, a fix with no new behavior (spec Measurement)                                                           |

Gate: pass, before and after design.

## Project Structure

```text
specs/100-division-order-ties/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
└── tasks.md
```

### Source Code

```text
packages/shared/src/utils/divisionOrder/        # deleted (helper and test)
packages/league/src/domains/hub/buildDivisionTable/
├── buildDivisionTable.ts                       # keeps the server order
└── buildDivisionTable.test.ts                  # the issue's cases
packages/league/src/domains/standings/          # a test: AFC East and NFC West cases keep seed order
packages/website/game/components/standings/divisionStandings/
├── divisionStandings.tsx                       # no re-sort
└── divisionStandings.test.tsx                  # the issue's cases
```

**Structure Decision**: no new files in the product code.
