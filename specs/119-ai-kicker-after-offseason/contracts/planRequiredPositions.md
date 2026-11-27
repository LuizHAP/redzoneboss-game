# Contract: `planRequiredPositions`

The feature has no route, URL, event or prop: no screen changes and nothing new is sent to PostHog. The
one interface it adds is the pure planner between the rule and its persistence. It is internal to
`@endzone/league`, and this file is what its tests and the service rely on.

Module: `packages/league/src/domains/market/planRequiredPositions/planRequiredPositions.ts`

```ts
export function planRequiredPositions(
  teams: RequiredPositionTeam[],
  pool: PoolPlayer[],
  limits: RosterLimits,
  positions: readonly string[] = AI_REQUIRED_POSITIONS
): RequiredPositionPlan;
```

Types are in `data-model.md`. `PoolPlayer` carries `askSalary` and `askYears`, computed by the service
with `askingContract` exactly as `runAiMarket` does. `limits` is
`{ active: rules.activeRosterLimit, practiceSquad: rules.practiceSquadLimit }`.

## Guarantees

- **Pure and deterministic**: no clock, no random source, no I/O; teams are handled in `teamId` order,
  candidates sorted by overall (descending) then `playerId`; shuffling `teams`, `pool` or any `roster`
  gives an equal plan.
- **Covered team**: a team with an active player at every required position produces no entry.
- **Per missing position**, in the order of `positions`: promotion of the best practice squad player at
  the position; else a signing of the best free agent whose `askSalary` fits `space`; else nothing.
- **Signing terms**: `salary = askSalary`, `years = askYears`, `squad = 'active'`.
- **Room**: when the active roster is at `limits.active`, the plan holds a release of the lowest-value
  eligible player before the promotion or signing, or no move for that position when none is eligible.
  An eligible release is also used to cover a cap gap (`space + salary >= askSalary`), and only when the
  roster is left with a place.
- **Eligible release**: not `isStarter`, not the best active player at a required position, not the
  player being promoted; value is `trimValue` from `planTrim.ts`, ties by `playerId`.
- **Limits**: applying the plan never leaves a team above `limits.active` or `limits.practiceSquad`, nor
  with a payroll the signing pushed over the cap.
- **One use per player**: a free agent appears in at most one signing; a player is released at most once.
- **Plan order for application**: releases first, then promotions and signings.

## Service contract

`fillRequiredPositions(tx: Database, careerId: string, rules: LeagueRules, coachTeamId: string): Promise<number>`
in `services/draft/fillRequiredPositions.ts`: reads the league and the free agents, skips the coach's
team, calls the planner, applies it with `freePlayers`, `activatePlayers` and `signPlayers`, and returns
the number of moves. Called once from `completeDraft` after `trimTeams`.
