# Implementation Plan: Payroll rule for the real rosters

**Branch**: `lpansarini/red-13-folha-salarial-com-os-elencos-reais-o-que-conta-no-teto-e-no` | **Date**: 2026-11-03 | **Spec**: [spec.md](./spec.md)

## Summary

The payroll already sums the whole roster. The change adds the floor to the hub's roster summary,
makes the payroll bar say what it counts and warn below the floor, and shows that bar on the Roster
screen from the hub the page already loads. Tests pin the whole-roster rule and the warning.

## Technical Context

**Language/Version**: TypeScript 5, Node 24 · **Dependencies**: existing league rules and hub ·
**Storage**: none, no migration · **Testing**: Vitest (league), Testing Library (website)

## Constitution Check

| Principle                | Check                                                                    |
| ------------------------ | ------------------------------------------------------------------------ |
| I. Spec-driven           | Issue copied verbatim; decisions recorded; tasks map to FRs              |
| II. Tested rules         | Whole-roster sum and floor thresholds tested; reverted change fails them |
| III. Code organization   | Existing units, one new prop; components stay under 200 lines            |
| IV. Server-authoritative | Payroll, cap and floor computed on the server; the browser only formats  |
| V. Isolated environments | No migration; tests on PGlite                                            |
| VI. Measured             | None, spec Measurement explains                                          |

Gate: pass.

## Source Code

```text
packages/shared/src/types/hub.ts                         # HubRoster.salaryFloor
packages/league/src/domains/hub/summarizeRoster/         # takes the floor
packages/league/src/domains/hub/buildHubSnapshot/        # passes it
packages/league/src/services/hub/hubSnapshotService.ts   # reads it from the rules
packages/website/game/components/hq/rosterPulse/components/payrollBar/   # label + floor warning
packages/website/game/screens/rosterScreen/              # shows the bar
packages/website/app/play/roster/page.tsx                # passes the hub's roster
```
