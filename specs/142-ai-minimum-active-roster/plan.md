# Implementation Plan: AI Teams Start the Season with a Full Active Roster

**Branch**: `lpansarini/red-142-mercado-time-da-ia-comeca-a-temporada-com` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/142-ai-minimum-active-roster/spec.md`

## Summary

After the offseason's draft completes, every AI team (every team but the coach's) below
`MINIMUM_ACTIVE` (46) active players is filled up to 46 before week 1, within its cap, or past it
only through veteran-minimum signings (research R10). The rule is a
new step, `fillMinimumActive`, called last in `completeDraft`, after `runAiMarket`, `trimTeams` and
RED-119's `fillRequiredPositions`, in the same transaction. Both the coach's draft and the fast
forward's `autoCompleteDraft` pass through it.

It follows RED-119's split:

- a **pure domain function** (`planMinimumActive`) takes each AI team's active and practice squad
  players, its cap space, the free agent pool and the veteran minimum salary, and returns promotions
  and signings. It never plans a release (FR-007), uses no random draw and sorts every input, so the
  same input gives the same plan whatever the order of the rows (FR-009);
- a **thin service** (`fillMinimumActive`) reads the league and the free agents, skips the coach's
  team, calls the planner and applies the plan with the repository functions RED-119 already uses
  (`activatePlayers`, `signPlayers`).

Per short team: first its practice squad moves up, best overall first (FR-003). Then free agents are
shared in rounds, one signing per short team per round in team id order (FR-005). Each signing goes
to the team's weakest position by `teamNeedDetails` (missing starter, then missing backup, then the AI
market's weakest starters), re-measured after every signing (FR-004). A signing must fit the cap and
keep enough space to sign the rest of the shortfall at the veteran minimum (FR-006). When nobody fits,
the team signs, in the same need order, a free agent whose ask is the veteran minimum, even over the
cap (the owner's answer of 2026-11-27, research R10); it stays short only when none is left. A team at 46 or
more is not touched (FR-012); the coach's team is never read or written (FR-010). The multi-offseason
test of RED-119 gains the 46-active and payroll checks (FR-014). No schema change, no analytics, no
screen.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node 22, ES modules

**Primary Dependencies**: Drizzle ORM over Postgres (PGlite in tests), Vitest; no new dependency

**Storage**: Supabase Postgres, table `career_players` (`status`, `team_id`, `salary`, `contract_years`). No schema change, no migration (FR-011)

**Testing**: Vitest in `packages/league` (`yarn workspace @endzone/league run test <path>`); PGlite database from `@endzone/database/testing/testDatabase`

**Target Platform**: server code in `@endzone/league`, run inside the site's Server Actions

**Project Type**: monorepo library package (no UI)

**Performance Goals**: one more league read (about 2,000 rostered rows and 1,000 to 1,700 free agents) and at most two batched writes per draft completion. A probe on 2026-11-27 measured the whole draft completion at 140 to 200 ms on PGlite before the change. SC-005: the multi-offseason test (about 30 s alone today) grows by no more than about 10%

**Constraints**: deterministic per career and year; never releases; stops at `min(MINIMUM_ACTIVE, rules.activeRosterLimit)` active; practice squad only shrinks; payroll at or under `rules.salaryCap` after every signing above the veteran minimum, and over it only through signings at the veteran minimum (research R10); every signing on the player's ask; services at most 150 lines; types in `types.ts`; no `index.ts`; no comment that narrates the change

**Scale/Scope**: 31 AI teams per career; in the probe, 1 to 13 short teams per offseason, short by 1 to 9 players (37 to 45 active)

## Constitution Check

_GATE: passed before research and re-checked after the design._

| Principle                                | Check                                                                                                                                                                                                                                                                                        | Result                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| I. Spec-driven from Linear               | Spec folder `142-ai-minimum-active-roster` carries the issue verbatim; every file in this plan maps to an FR (scope map below); the two small edits to existing files (an export, a shared pool mapping) serve FR-004 and FR-006 and are named in Complexity Tracking                        | Pass                  |
| II. Tested rules (non-negotiable)        | Pure rules test with every case FR-014 lists, a PGlite service test asserting persisted rows, and the multi-offseason test extended with the 46-active and payroll checks; each proven to fail with the fix reverted, one planner branch at a time (T021). Assertions read persisted rosters | Pass                  |
| III. Code organization                   | camelCase folders and files, no `index`, no barrel, types in `types.ts`, the position order in its own file, service under 150 lines, one responsibility per file. Comments only for a non-obvious why                                                                                       | Pass                  |
| IV. Server-authoritative, deterministic  | Computed on the server with no clock and no RNG; teams by id, candidates by overall then id; same career, year and rosters give the same plan                                                                                                                                                | Pass                  |
| V. Isolated environments, versioned data | No schema change, no migration, no data fix (FR-011); nothing reaches the real project                                                                                                                                                                                                       | Pass (N/A)            |
| VI. Measured features                    | The spec's Measurement section declares no event, feature or chart and says why (a roster fix inside the draft's completion that no player triggers). Nothing under `packages/website/lib/analytics` changes; `/sync-dashboards` not needed                                                  | Pass (justified none) |

Scope map (every hunk to a requirement), paths under `packages/league/src/`:

| File                                                                               | Requirement                                     |
| ---------------------------------------------------------------------------------- | ----------------------------------------------- |
| `domains/market/planMinimumActive/types.ts` (new)                                  | FR-003, 004, 005, 006                           |
| `domains/market/planMinimumActive/planMinimumActive.ts` (new)                      | FR-001, 003, 005, 006, 007, 008, 009, 012       |
| `domains/market/planMinimumActive/positionsByNeed.ts` (new)                        | FR-004                                          |
| `domains/market/planAiSignings/planAiSignings.ts` (export `positionsWeakestFirst`) | FR-004 ("as the AI market already ranks them")  |
| `services/draft/askingPool.ts` (new, moved from `fillRequiredPositions.ts`)        | FR-006 (the same asking contract in both steps) |
| `services/draft/fillRequiredPositions.ts` (uses `askingPool`)                      | FR-006                                          |
| `services/draft/fillMinimumActive.ts` (new)                                        | FR-001, 002, 008, 010                           |
| `services/draft/completeDraft.ts` (one import, one call)                           | FR-001, 002                                     |
| `domains/market/planMinimumActive/planMinimumActive.test.ts` (new)                 | FR-014                                          |
| `domains/market/planMinimumActive/planMinimumActiveSignings.test.ts` (new)         | FR-014 (needs, cap and veteran-minimum cases)   |
| `domains/market/planMinimumActive/minimumActiveForTest.ts` (new, test builders)    | FR-014                                          |
| `services/draft/fillMinimumActive.test.ts` (new)                                   | FR-010, 012, 013, 014                           |
| `services/draft/requiredPositionsAfterDraft.test.ts` (extended)                    | FR-001, 014; SC-001, 002, 005                   |

## Project Structure

### Documentation (this feature)

```text
specs/142-ai-minimum-active-roster/
├── spec.md
├── plan.md              # This file
├── research.md          # Decisions, alternatives and the 2026-11-27 probe
├── data-model.md        # No schema change; the planner's in-memory shapes
├── quickstart.md        # Automated commands, revert check, manual steps
├── contracts/
│   └── planMinimumActive.md   # The planner's and the service's interface
└── tasks.md             # /speckit-tasks output
```

### Source Code (repository root)

All paths are under `packages/league/src/`. `+` is a new file, `~` an existing one that changes.

```text
domains/market/
├── planAiSignings/planAiSignings.ts           ~ export positionsWeakestFirst (parameter widened to Pick<AiTeam, 'overallsByPosition'>)
└── planMinimumActive/
    ├── types.ts                               + MinimumActiveEntry, MinimumActiveTeam, MinimumActivePlan
    ├── positionsByNeed.ts                     + the team's positions, weakest first
    ├── planMinimumActive.ts                   + the pure planner
    └── planMinimumActive.test.ts              + rules test, no database
services/draft/
├── askingPool.ts                              + free agents to PoolPlayer with askingContract
├── fillRequiredPositions.ts                   ~ builds its pool with askingPool
├── fillMinimumActive.ts                       + reads the league, plans, applies
├── fillMinimumActive.test.ts                  + PGlite test with crafted rosters
├── completeDraft.ts                           ~ calls fillMinimumActive after fillRequiredPositions
└── requiredPositionsAfterDraft.test.ts        ~ adds the 46-active and payroll checks
```

Reused without change: `domains/draft/teamNeeds/teamNeeds.ts` (`teamNeedDetails`),
`domains/market/askingContract/askingContract.ts`, `domains/market/marketThresholds/marketThresholds.ts`
(`MINIMUM_ACTIVE`), `repositories/market/activatePlayers.ts`, `repositories/market/marketRows.ts`
(`readLeaguePlayers`, `readFreeAgents`, `signPlayers`), `league_rules.veteran_minimum_salary`,
`salary_cap`, `active_roster_limit`.

**Structure Decision**: same layering as RED-119. The rule lives in `domains/market` next to
`planRequiredPositions` and `planAiSignings`, persistence reuses `repositories/market`, and the
service sits in `services/draft` beside `fillRequiredPositions` because it is a step of the draft's
completion. The position order is its own file so the planner stays one responsibility and short.
Widening `fillRequiredPositions` instead of a new step was rejected (research R1).

## Complexity Tracking

No constitution violation. Two edits outside the new files are worth naming, both for reuse rather
than a second copy:

| Edit                                                                                                    | Why needed                                                                                           | Simpler alternative rejected because                                                                                                                          |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Export `positionsWeakestFirst` from `planAiSignings.ts`, parameter `Pick<AiTeam, 'overallsByPosition'>` | FR-004's last tier is "the position whose starters are weakest, as the AI market already ranks them" | A copy of the ranking in the new planner would drift from the market's; the type widening keeps the one existing call site unchanged and changes no behaviour |
| Move the pool mapping of `fillRequiredPositions.ts` into `askingPool.ts`                                | FR-006: the new step must price free agents exactly as the K and P step does                         | A third inline copy (after `runAiMarket` and `fillRequiredPositions`); `runAiMarket` is left as it is, since the spec keeps the AI market unchanged           |
