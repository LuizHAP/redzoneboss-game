# Data Model: AI Teams Always Have a Kicker and a Punter After the Offseason

## Schema

**No schema change and no migration.** Everything the rule reads or writes already exists in
`career_players` (`packages/database/src/schema/careerPlayers.ts`) and `league_rules`.

| Column                                                                                             | Read                                                              | Written                                                                                     |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `career_players.team_id`                                                                           | yes                                                               | set on a signing, cleared on a release                                                      |
| `career_players.status`                                                                            | yes (`active`, `practice_squad`, `free_agent`, `injured_reserve`) | `active` on a promotion or signing, `free_agent` on a release                               |
| `career_players.salary`, `contract_years`                                                          | salary yes                                                        | on a signing: the asking contract; on a release: years 0 (as `freePlayers` does)            |
| `career_players.is_starter`                                                                        | yes                                                               | `false` on a signing and a release (as the existing functions do); untouched on a promotion |
| `career_players.overall_rating`, `age`                                                             | yes                                                               | no                                                                                          |
| `league_rules.salary_cap`, `active_roster_limit`, `practice_squad_limit`, `veteran_minimum_salary` | yes                                                               | no                                                                                          |

A player on injured reserve is not active and does not count as the team's K or P. His salary still
counts in the team's payroll (the cap space is `salaryCap` minus the sum of every non-retired player's
salary on the team, as `runAiMarket` computes it).

## In-memory shapes (new, in `domains/market/planRequiredPositions/types.ts`)

```ts
interface RosterEntry {
  playerId: string;
  position: string;
  squad: 'active' | 'practice_squad';
  overall: number;
  ceiling: number;
  isStarter: boolean;
  salary: number;
}

interface RequiredPositionTeam {
  teamId: string;
  space: number;
  roster: RosterEntry[];
}

interface RequiredPositionPlan {
  promotions: { teamId: string; playerId: string }[];
  signings: AiSigning[];
  releases: string[];
}
```

`AiSigning` and `PoolPlayer` are the existing types from `planAiSignings.ts`; a signing here always has
`squad: 'active'`. `RosterLimits` is the existing type from `planTrim.ts`. `roster` holds only active and
practice squad players of one AI team; injured reserve players are left out (they are only in `space`).

## State transitions

```
practice_squad --promotion--> active
free_agent     --signing---> active           (team_id set, salary and years from askingContract)
active|practice_squad --release--> free_agent (team_id cleared, years 0)
```

A release appears in a plan only together with a promotion or a signing for the same team.

## Invariants after the step (what the tests assert)

1. Every team other than the coach's has an active K and an active P, unless no player at that position
   could be placed (nobody available or affordable).
2. Active players per team at most `active_roster_limit`; practice squad at most `practice_squad_limit`.
3. A team's payroll after a signing at most `salary_cap` (a team already over the cap before the step
   gets no signing it cannot afford; the step never adds to an overage).
4. A team that had a K and a P: no row changed.
5. The coach's team: no row changed.
6. Same career, same year, same starting rosters: same plan.
