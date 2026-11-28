# Research: AI Teams Start the Season with a Full Active Roster

Read on 2026-11-27 in `.worktrees/red-142` at `abc9e7b7`. Paths are under `packages/league/src/`.

## R0. Probe (throwaway, removed)

A temporary test ran `runOffseason` then `autoCompleteDraft` on one PGlite database for 6 careers x 5
consecutive offseasons (`team-gb` as the coach), on the code before this change, and printed per
offseason what the AI teams looked like after the draft. It was deleted after the run.

| Measure (per offseason, 30 offseasons)                                      | Observed                         |
| --------------------------------------------------------------------------- | -------------------------------- |
| AI teams below 46 active                                                    | 1 to 13 (most in year 1)         |
| Lowest active count                                                         | 37                               |
| Players missing to reach 46, summed over the league                         | 1 to 27                          |
| Practice squad size of those short teams                                    | 0 in all but one case (1 player) |
| AI teams over the cap after the draft                                       | 0                                |
| AI teams over the cap at career start (before any offseason)                | 3                                |
| Short teams that cannot afford their whole shortfall at the veteran minimum | 0 to 2 (1 in most offseasons)    |
| Free agents in the pool after the draft                                     | about 1,000 to 1,700             |
| Draft completion time                                                       | 140 to 200 ms                    |

Consequences for the design and the tests:

- The bug reproduces in every offseason, so the extended multi-offseason test fails with the fix
  reverted on every run, not by chance (unlike RED-119's 10 to 20% rate).
- In the real flow the short teams' practice squads are almost always empty, so promotions
  (FR-003) rarely act there; the rules test and the service test carry that path.
- About one team per offseason would be left short by its cap under the cap-only rule, so the league
  test would list around 30 to 70 teams over 60 offseasons. The owner answered this after the plan
  (R10): such a team goes over the cap with veteran-minimum signings, so the expected count is 0.
- Before this rule no AI team was over the cap after any draft; after it, a team the cap stopped can
  be, by the veteran-minimum signings only. The payroll check of FR-014 is built on that (R8).

## R1. Where the rule runs

**Decision**: a new step `fillMinimumActive(tx, careerId, rules, coachTeamId)` in
`services/draft/fillMinimumActive.ts`, called from `completeDraft` right after
`fillRequiredPositions(...)` and before the draft row is marked complete.

**Rationale**: FR-002 makes it the last roster step. After `trimTeams` every AI team is within its
limits, and after `fillRequiredPositions` the K and P are placed, so a release RED-119 made is counted
and refilled. The new step never releases and never moves a player down, so it cannot undo the K or P.

**Alternatives considered**:

- _Widen `fillRequiredPositions`_ (the spec allows it): rejected. Its planner is about required
  positions with releases; the minimum has no releases and shares the pool in rounds. Merging them
  would push the service and the planner over their size limits and mix two rules in one test file.
  The cost of a separate step is one more league read (R7).
- _Inside `runAiMarket` / `planAiSignings`_: rejected by the spec (the weekly market must stay as it
  is) and because it runs before the trim.
- _In `readyForWeekOne`_: rejected, it is the coach's gate and runs per action.

## R2. Pure planner plus thin service

**Decision**: `domains/market/planMinimumActive/planMinimumActive.ts` is pure; the service reads,
calls it and applies the plan with `activatePlayers` and `signPlayers`.

**Rationale**: the codebase splits rules this way (`planAiSignings`, `planRequiredPositions`,
`planTrim`), and FR-014 lists cases that are cheapest and most exact on one team at a time with no
database.

**Alternatives considered**: one service with queries and decisions: rejected, every case would need
a PGlite database and the file would pass 150 lines.

## R3. Practice squad first

**Decision**: per team in `teamId` order, when active `< minimumActive`, promote the practice squad
players with the highest overall (ties by `playerId`) until the team reaches the minimum or the
practice squad is empty. Promotions are planned for all teams before any signing round.

**Rationale**: FR-003 and US2. A promotion costs no cap space (the salary is already in the payroll)
and touches no shared resource, so doing all promotions first changes nothing for other teams and
keeps the rounds about free agents only. The player keeps his contract (`activatePlayers` only sets
`status`).

## R4. Which position a signing goes to

**Decision**: `positionsByNeed(active, poolPositions)` in its own file returns the team's positions
in this order, measured on the active players after promotions and after every planned signing:

1. positions with `missingStarters > 0` in `teamNeedDetails`, by its `score` descending, then
   position name;
2. positions with `missingBackups > 0`, by `score` descending, then name;
3. the remaining positions in the AI market's order, `positionsWeakestFirst` (weakest average of the
   top starters first; exported from `planAiSignings.ts` for this);
4. any other position present in the pool and not listed yet, by name.

At the first position in that order with an affordable candidate (R5), the team signs the best free
agent there: highest overall, ties by `playerId`. The veteran-minimum path (R10) walks the same order.

**Rationale**: FR-004 names the two tiers and the fallback. The `score` (missing starters x 20,
missing backups x 6, old starters x 4) is `teamNeedDetails`' own weight, so a position missing two
starters comes before one missing one; the name tie-break keeps it deterministic. Tier 4 matters:
`positionsWeakestFirst` covers only the 18 positions of `STARTERS_BY_POSITION` (no FB, MLB, LS), while
`teamNeedDetails` and the pool include them. Without tier 4 a team could be left short while an
affordable LS was in the pool, which the league test (FR-014) would count as a failure. Starters plus
one backup at each `teamNeedDetails` position is 49 players, so a team below 46 always has a tier 1 or
2 position; tiers 3 and 4 are reached only when nobody is affordable there.

**Alternatives considered**:

- _Order tiers by the market's strength only_: rejected, FR-004 puts missing starters before missing
  backups whatever the strength.
- _Copy the market's ranking_: rejected, two copies drift (Complexity Tracking).
- _Sign the best overall anywhere_: rejected by US3 (real holes would stay).

## R5. The cap and the reserve

**Decision** (revised 2026-11-28 after the code review): for a team with `space` and
`need = minimumActive - active`, the reserve is `(need - 1) x minimumSalary`. Each round the team signs,
in R4's need order:

1. the best free agent whose `askSalary <= space - reserve`, so the rest of the shortfall still fits
   under the cap at the veteran minimum;
2. otherwise R10's veteran-minimum path (`askSalary <= minimumSalary`, even over the cap);
3. otherwise, only when no free agent asks the minimum, the best one whose `askSalary <= space`, which
   never adds to an overage.

After a signing, `space -= askSalary`, `active += 1`, and the needs are measured again next round.

**Rationale**: FR-006, US3-2 and US3-3, and Clarification 5: a signing above the minimum fits the cap
with the reserve, and only veteran-minimum signings go over it. The first version lowered the reserve
(`t` from `floor(space / minimumSalary)` down to 1) when nobody fitted it; with space that was not an
exact multiple of the minimum it let a team sign one player above the minimum and then go further over
the cap with the rest (code review finding 1, test "signs nobody above the minimum when that would leave
the rest over the cap"). Step 3 keeps FR-014's league condition exact in the corner case of a pool with
no minimum ask, which with about 1,000 undrafted and veteran free agents at the minimum does not happen
in practice.

## R6. Sharing the pool in rounds

**Decision**: after the promotions, repeat rounds: every team still below the minimum, in `teamId`
order, signs at most one player (R4, R5, then R10); a signed free agent leaves the pool. Stop when a
round signs nobody. A team that finds no candidate in a round, within the cap or at the veteran
minimum, is skipped in later rounds.

**Rationale**: FR-005 and the "pool runs dry" edge case. With teams in id order and candidates sorted,
the result does not depend on the order of the database's rows (FR-009).

## R7. The service and its cost

**Decision**: `fillMinimumActive` reads `readLeaguePlayers` and `readFreeAgents` in parallel (as
`fillRequiredPositions` does), skips `teamId === null` and the coach's team, computes `space` as
`rules.salaryCap` minus every non-retired player's salary on the team (injured reserve included),
keeps active and practice squad players in `roster`, builds the pool with `askingPool` (the mapping
moved out of `fillRequiredPositions`), calls the planner with `rules.veteranMinimumSalary` and
`Math.min(MINIMUM_ACTIVE, rules.activeRosterLimit)`, then applies `activatePlayers` and
`signPlayers`. Returns the number of moves.

**Rationale**: the second read is needed because `fillRequiredPositions` has just changed the
rosters. At 140 to 200 ms per draft completion, one more read of this size and two batched writes are
expected to add a few tens of milliseconds per offseason, about 2 to 3 s over the 60 offseasons of the
league test, near SC-005's 10%. T001 and T011 measure it.

**Alternatives considered**: passing the in-memory result of `fillRequiredPositions` to the new step
to save the read: rejected, it couples the two steps' internals for a saving SC-005 does not need
unless the measurement says otherwise.

## R8. Extending the multi-offseason test

**Decision**: in `requiredPositionsAfterDraft.test.ts`, inside the existing loop, also collect per AI
team the active count and the payroll (`readLeaguePlayers` already returns `salary`). After each
draft:

- payroll `> rules.salaryCap`: before `autoCompleteDraft`, the test reads which players each team
  holds (`career_players.player_id` and `team_id` only). After it, the salaries of the players who
  joined the team during the draft's completion at exactly `rules.veteranMinimumSalary` are taken
  out of the payroll; if the rest is still over the cap, it is a failure (`<where> is over the cap
beyond its veteran-minimum newcomers`). This is SC-002 as the test can observe it: the rule signs
  above the minimum only within the cap, and every other step of the draft already kept AI payrolls
  under it in the probe (R0);
- active `< MINIMUM_ACTIVE`: read the free agents once for that offseason, price them with
  `askingContract` and `rules.veteranMinimumSalary`, and take the cheapest ask. If that ask is the
  veteran minimum or the team's space is at least that ask, it is a failure (`<where> has <n> active
with <space> of cap space; the cheapest free agent asks <ask>`); otherwise the line goes to a
  `short` report printed with `console.info` at the end, not a failure.

The `it` title grows to name the count and the cap; no second loop (SC-005).

**Rationale**: FR-014 and SC-001/SC-002. The free agents are read only in an offseason with a short
team, which after the fix is rare, so the check costs little. The roster read before the draft is one
narrow query per offseason.

## R10. Over the cap only at the veteran minimum (owner, 2026-11-27, after the plan)

**Decision**: per short team per round, after the promotions:

1. the cap path of R4 and R5 (best free agent at the first position in need order that fits the cap
   with the reserve);
2. if nobody fits, the veteran-minimum path: the first position in the same `positionsByNeed` order
   with an unused free agent whose `askSalary <= minimumSalary`, the best there by overall then
   `playerId`, signed on that ask (always exactly the minimum, since `askingContract` never asks
   less), even when the payroll is or goes over the cap;
3. if neither finds anyone, the team stays short and leaves the rounds.

No release in any path. No signing below or different from the ask.

**Rationale**: the probe (R0) showed the cap-only rule leaves about one AI team short per offseason,
and the owner's local career starts with many AI teams over the cap, which would sign nobody. The
owner chose to let those teams reach 46 at the cheapest price the league allows instead of leaving
them short or releasing anyone. Once the cap path fails for a team it keeps failing in later rounds
(its space only falls and the pool only shrinks), so every signing above the minimum comes before any
signing over the cap; that is what makes the league test's payroll check (R8) exact enough.

**Alternatives considered**:

- _Keep the cap absolute_ (the plan before this answer): rejected by the owner.
- _Release a non-starter to make room_: rejected, FR-007 stands.
- _Lower the reserve when nobody fits it_ (the first version of R5): dropped after the code review,
  because it could sign one player above the minimum and then take the team further over the cap
  with the rest, which Clarification 5 does not allow. An earlier note here said the owner asked to
  keep it; that was wrong, the owner gave no such answer.

## R9. What stays as it is

- `planAiSignings` behaviour, `runAiMarket`, `runWeekMarket` (only an export and a wider parameter
  type in `planAiSignings.ts`).
- `planRequiredPositions` and its tests; `fillRequiredPositions` behaviour (only the pool mapping
  moves to `askingPool`).
- `readyForWeekOne`, `weekOneShortfall` and the coach's team (FR-010).
- Seed rosters at career start and careers past the draft (FR-011).
- No news item, no event, no chart (spec Measurement).
