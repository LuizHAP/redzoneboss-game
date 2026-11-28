# Contract: `planMinimumActive` and `fillMinimumActive`

The feature has no route, URL, event or prop: no screen changes and nothing new is sent to PostHog.
The interfaces it adds are internal to `@endzone/league`: the pure planner, its position order and
the service step `completeDraft` calls. This file is what their tests and callers rely on.

## Planner

Module: `packages/league/src/domains/market/planMinimumActive/planMinimumActive.ts`

```ts
export function planMinimumActive(
  teams: MinimumActiveTeam[],
  pool: PoolPlayer[],
  minimumSalary: number,
  minimumActive: number = MINIMUM_ACTIVE
): MinimumActivePlan;
```

Types are in `data-model.md`. `PoolPlayer.askSalary` and `askYears` come from `askingContract`
(`services/draft/askingPool.ts`). `minimumSalary` is `rules.veteranMinimumSalary`.

Guarantees:

- **Pure and deterministic**: no clock, no random source, no I/O. Teams in `teamId` order,
  candidates by overall descending then `playerId`. Shuffling `teams`, `pool` or any `roster` gives an
  equal plan.
- **Full team**: a team with `minimumActive` or more active entries produces no entry.
- **Promotions first**: a short team's practice squad entries move up, highest overall first (ties by
  `playerId`), until it reaches `minimumActive` or its practice squad is empty.
- **Signings in rounds**: then, round after round, every team still short signs at most one free agent,
  in `teamId` order, until no team signs anyone. A pool player appears in at most one signing.
- **Position**: the first position of `positionsByNeed` (below) with an affordable candidate; the
  candidate is the best by overall there (ties by `playerId`).
- **Affordable**: with `target = min(need, floor(space / minimumSalary))`, the first `t` from `target`
  down to 1 for which some candidate has `askSalary <= space - (t - 1) x minimumSalary`. A team with
  `space < minimumSalary` has no affordable candidate.
- **Veteran-minimum path**: when no candidate is affordable, the first position of `positionsByNeed`
  with an unused pool player whose `askSalary <= minimumSalary`, the best there by overall (ties by
  `playerId`), even if the team's payroll is or goes over the cap. When there is none either, the team
  signs nobody more.
- **Signing terms**: `salary = askSalary`, `years = askYears`, `squad = 'active'`; never another salary.
- **Never**: a release, a move down, a team above `minimumActive` active through this plan, or a
  payroll pushed over the cap by a signing whose ask is above `minimumSalary`.

## Position order

Module: `packages/league/src/domains/market/planMinimumActive/positionsByNeed.ts`

```ts
export function positionsByNeed(active: NeedPlayer[], poolPositions: readonly string[]): string[];
```

Order: positions missing a starter (`teamNeedDetails`, by `score` descending, then name); then
positions missing a backup (same order); then the remaining positions of `positionsWeakestFirst`
(exported from `domains/market/planAiSignings/planAiSignings.ts`); then any other position of
`poolPositions` by name. Each position appears once.

## Shared pool mapping

Module: `packages/league/src/services/draft/askingPool.ts`

```ts
export function askingPool(free: MarketPlayer[], minimumSalary: number): PoolPlayer[];
```

Maps free agents with `askingContract` exactly as `fillRequiredPositions` did inline; that service
uses it too.

## Service

`fillMinimumActive(tx: Database, careerId: string, rules: LeagueRules, coachTeamId: string): Promise<number>`
in `packages/league/src/services/draft/fillMinimumActive.ts`: reads the league and the free agents,
skips the coach's team and players with no team, builds each AI team's `roster` (active and practice
squad) and `space` (cap minus every non-retired player's salary), calls the planner with
`rules.veteranMinimumSalary` and `Math.min(MINIMUM_ACTIVE, rules.activeRosterLimit)`, applies
`promotions` with `activatePlayers` and `signings` with `signPlayers`, and returns the number of
moves. Called once from `completeDraft`, after `fillRequiredPositions` and before the draft is marked
complete, inside the same transaction.
