# Implementation Plan: AI Teams Always Have a Kicker and a Punter After the Offseason

**Branch**: `lpansarini/red-119-mercado-time-da-ia-fica-sem-kicker-depois` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/119-ai-kicker-after-offseason/spec.md`

## Summary

After the offseason's draft completes, any AI team (every team but the coach's) that has no active K or
no active P gets one before week 1. The rule is a new step at the end of `completeDraft`, after
`runAiMarket` and `trimTeams`, so both the coach's draft and the fast forward's `autoCompleteDraft`
pass through it. It follows the split already used by `planAiSignings` and `planExpiringReleases`:

- a **pure domain function** (`planRequiredPositions`) takes each AI team's active and practice squad
  rosters, its cap space, the free agent pool and the roster limits, and returns a plan: promotions from
  the practice squad, signings of free agents, and releases that make room. It has no randomness, so the
  same input gives the same plan whatever the order of the database's rows (FR-007);
- a **thin service** (`fillRequiredPositions`) reads the league, calls the planner and applies the plan
  with the repository functions the market already uses (`signPlayers`, `freePlayers`) plus one new
  one (`activatePlayers`).

Order of preference per missing position (FR-003 to FR-006): promote the best practice squad player at
that position; else sign the best free agent the team can afford; when the active roster is full, first
release the lowest-value player who is not a starter and not the team's only K or P (value is the one
`planTrim` already uses). A team that already has both is not touched (FR-008). The coach's team is
never read or written (FR-009). No schema change, no analytics, no screen.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node 22, ES modules

**Primary Dependencies**: Drizzle ORM over Postgres (PGlite in tests), Vitest; no new dependency

**Storage**: Supabase Postgres, table `career_players` (`status`, `team_id`, `salary`, `contract_years`). No schema change, no migration

**Testing**: Vitest in `packages/league` (`yarn workspace @endzone/league run test <path>`); PGlite database from `@endzone/database/testing/testDatabase`

**Target Platform**: server code in `@endzone/league`, run inside the site's Server Actions

**Project Type**: monorepo library package (no UI)

**Performance Goals**: the step adds one league read and at most 62 small writes per offseason (31 teams x K and P, in practice a few); the whole draft completion stays under 1 s on PGlite (a probe measured 0.4 to 0.55 s for offseason plus draft before the change)

**Constraints**: deterministic per career and year; active roster at or under `rules.activeRosterLimit`, practice squad at or under `rules.practiceSquadLimit`, payroll at or under `rules.salaryCap` after every signing; services at most 150 lines; types in `types.ts`; no `index.ts`

**Scale/Scope**: 31 AI teams per career, 53 active and 16 practice squad players each; 2 required positions (K, P)

## Constitution Check

_GATE: passed before research and re-checked after the design._

| Principle                                | Check                                                                                                                                                                                                        | Result                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- |
| I. Spec-driven from Linear               | Spec folder `119-ai-kicker-after-offseason` carries the issue verbatim; every file in this plan maps to an FR (see the table below); no opportunistic edits                                                  | Pass                  |
| II. Tested rules (non-negotiable)        | A reproducing multi-offseason test on PGlite plus a pure rules test; each proven to fail with the fix reverted (T022). Tests assert persisted rosters, not intermediate state                                | Pass                  |
| III. Code organization                   | camelCase folders and files, no `index`, no barrel, types in `types.ts`, service well under 150 lines, one responsibility per file. Comments only for a non-obvious why                                      | Pass                  |
| IV. Server-authoritative, deterministic  | The plan is computed on the server, with no clock and no RNG; same career, year and rosters give the same plan                                                                                               | Pass                  |
| V. Isolated environments, versioned data | No schema change, no migration, nothing reaches the real project from a developer machine                                                                                                                    | Pass (N/A)            |
| VI. Measured features                    | Spec's Measurement section says: no new event, no chart (a roster fix inside the offseason). Checked against the catalog: nothing a player does triggers the rule, so there is no funnel or outcome to count | Pass (justified none) |

Scope map (every hunk to a requirement):

| File                                                                 | Requirement                               |
| -------------------------------------------------------------------- | ----------------------------------------- |
| `domains/market/planRequiredPositions/planRequiredPositions.ts`      | FR-001, 003, 004, 005, 006, 007, 008, 011 |
| `domains/market/planRequiredPositions/types.ts`                      | same                                      |
| `domains/market/marketThresholds/marketThresholds.ts` (one constant) | FR-001, 011                               |
| `domains/draft/rosterTrim/planTrim.ts` (export the value function)   | FR-005                                    |
| `repositories/market/activatePlayers.ts`                             | FR-003                                    |
| `services/draft/fillRequiredPositions.ts`                            | FR-001, 002, 009, 010                     |
| `services/draft/completeDraft.ts` (one call)                         | FR-001, 009                               |
| tests                                                                | FR-002, 014                               |

## Project Structure

### Documentation (this feature)

```text
specs/119-ai-kicker-after-offseason/
├── plan.md              # This file
├── research.md          # Decisions and alternatives
├── data-model.md        # No schema change; the planner's in-memory shapes
├── quickstart.md        # Automated commands and manual steps in the Orca browser
├── contracts/
│   └── planRequiredPositions.md   # The planner's input and output
└── tasks.md             # /speckit-tasks output
```

### Source Code (repository root)

All paths are under `packages/league/src/`. `+` is a new file, `~` an existing one that changes.

```text
domains/
├── draft/rosterTrim/
│   └── planTrim.ts                          ~ export the value function (as trimValue)
└── market/
    ├── marketThresholds/marketThresholds.ts ~ AI_REQUIRED_POSITIONS = ['K', 'P']
    └── planRequiredPositions/
        ├── types.ts                         + RequiredPositionTeam, RosterEntry, RequiredPositionPlan
        ├── planRequiredPositions.ts         + the pure planner
        └── planRequiredPositions.test.ts    + rules test, one team at a time
repositories/market/
└── activatePlayers.ts                       + moves practice squad players to active
services/draft/
├── fillRequiredPositions.ts                 + reads the league, plans, applies
├── fillRequiredPositions.test.ts            + PGlite test with crafted rosters
├── requiredPositionsAfterDraft.test.ts      + many careers x consecutive offseasons
└── completeDraft.ts                         ~ calls fillRequiredPositions after trimTeams
services/fastForward/fastForwardWeek/
└── fastForwardAfterStart.test.ts            ~ one assertion: no AI team lacks K or P
```

**Structure Decision**: domain rule in `domains/market` next to `planAiSignings`, persistence in
`repositories/market`, orchestration in `services/draft` next to `trimTeams` (it needs
`playerCeiling`, which lives there, and it is a step of the draft's completion). `services/market` was
rejected for the service because it would import from `services/draft`, the wrong direction.

## Complexity Tracking

No constitution violation to justify. One cross-folder import is worth naming: the planner imports
`trimValue` from `domains/draft/rosterTrim/planTrim.ts` so the release choice uses the exact value the
draft's trim uses (FR-005) instead of a second copy of the formula.
