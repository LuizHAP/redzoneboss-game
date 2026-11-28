# Data Model: AI Teams Start the Season with a Full Active Roster

## Schema

**No schema change and no migration.** Everything the rule reads or writes already exists in
`career_players` (`packages/database/src/schema/careerPlayers.ts`) and `league_rules`.

| Column                                                                     | Read                                                                         | Written                                                                                                |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `career_players.team_id`                                                   | yes                                                                          | set on a signing                                                                                       |
| `career_players.status`                                                    | yes (`active`, `practice_squad`, `injured_reserve`, `free_agent`, `retired`) | `active` on a promotion or a signing                                                                   |
| `career_players.salary`, `contract_years`                                  | salary yes                                                                   | on a signing: the asking contract (`askingContract`), also when over the cap; untouched on a promotion |
| `career_players.is_starter`, `unsigned_weeks`                              | no                                                                           | `false` and `0` on a signing (as `signPlayers` does); untouched on a promotion                         |
| `career_players.overall_rating`, `age`; `players.position`                 | yes                                                                          | no                                                                                                     |
| `league_rules.salary_cap`, `active_roster_limit`, `veteran_minimum_salary` | yes                                                                          | no                                                                                                     |

Nothing is ever released or moved down (FR-007). A player on injured reserve is not in the roster the
planner sees and does not count toward the 46, but his salary is in the payroll: `space` is
`salary_cap` minus the salary of every non-retired player of the team, as `runAiMarket` and
`fillRequiredPositions` compute it.

## In-memory shapes (new, in `domains/market/planMinimumActive/types.ts`)

```ts
interface MinimumActiveEntry {
  playerId: string;
  position: string;
  squad: 'active' | 'practice_squad';
  overall: number;
  age: number;
}

interface MinimumActiveTeam {
  teamId: string;
  space: number;
  roster: MinimumActiveEntry[];
}

interface MinimumActivePlan {
  promotions: { teamId: string; playerId: string }[];
  signings: AiSigning[];
}
```

`age` is there because `teamNeedDetails` takes `NeedPlayer` (`position`, `overall`, `age`); the
planner passes the active entries to it directly. `AiSigning` and `PoolPlayer` are the existing types
of `domains/market/planAiSignings/planAiSignings.ts`; a signing here always has `squad: 'active'`.
`roster` holds only the team's active and practice squad players. The plan has no `releases`, so the
type itself rules out FR-007 breaches.

## State transitions

```
practice_squad --promotion--> active   (contract kept)
free_agent     --signing----> active   (team_id set, salary and years from askingContract)
```

## Invariants after the step (what the tests assert)

1. Every team but the coach's has at least `min(46, active_roster_limit)` active players, unless no
   free agent asking the veteran minimum remains and its cap space is below the cheapest remaining
   ask (then it is reported, not failed).
2. A team that had at least 46 active players: no row changed.
3. The coach's team: no row changed.
4. Active players at most `active_roster_limit`; practice squad at most `practice_squad_limit` (it
   only shrinks).
5. Payroll at most `salary_cap` for every AI team after the draft, or, when over it, over only by
   players signed at `veteran_minimum_salary` (the owner's answer of 2026-11-27, research R10). A
   signing above the minimum never adds to an overage; the 2026-11-27 probe found no AI team over the
   cap after any draft before the change.
6. Every AI team still has an active K and P (nothing is released or moved down).
7. Same career, same year, same starting rosters: same plan.
