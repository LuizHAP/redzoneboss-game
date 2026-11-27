# Research: AI Teams Always Have a Kicker and a Punter After the Offseason

Read on 2026-11-27 in `.worktrees/red-119`. Paths are under `packages/league/src/`.

## R1. Where the guarantee runs

**Decision**: a new step, `fillRequiredPositions`, called from `services/draft/completeDraft.ts` right
after `trimTeams(...)` and before the draft row is marked complete.

**Rationale**: `completeDraft` is the single exit of both the coach's draft (`simDraft`, `makeCoachPick`
through `runDraftPicks`) and the fast forward's `autoCompleteDraft`, and it runs before week 1
(`readyForWeekOne` refuses week 1 while the draft is open). It must run after `trimTeams`: the trim
releases the lowest-value non-starters above the roster limit, and a K or P signed earlier carries
`is_starter = false` (every signing does), so a trim that ran afterwards could release the specialist
that was just placed. After the trim every AI team is at or under its limits, so the step knows exactly
how much room it has.

**Alternatives considered**:

- _Inside `runAiMarket` / `planAiSignings`_: rejected. That market also runs every week of the season
  (`runWeekMarket`), acts with a 50% chance per team and has a 2 signing cap; a "guarantee" there would
  either break those properties or be skipped by the dice. It also runs before the trim.
- _In `runOffseason`, when the draft opens_: rejected. The rookies are not on the rosters yet (the draft
  may fill the hole by itself) and `runAiMarket` has not run, so the step would sign players the market
  or the draft would have supplied.
- _In `readyForWeekOne`_: rejected. It is called per coach action and only for the coach's team; making
  it touch 31 other teams would add a write to a read-ish gate and run it more than once.

## R2. Pure planner plus thin service

**Decision**: `domains/market/planRequiredPositions/planRequiredPositions.ts` is a pure function; the
service only reads, calls it and applies the plan.

**Rationale**: the codebase already splits this way (`planAiSignings` with `runAiMarket`,
`planExpiringReleases` with `releaseExpiring`, `planTrim` with `trimTeams`), and the rules (practice
squad first, cap, full roster, nobody available) are exactly the cases the spec's FR-014 wants tested on
one team at a time, without a database.

**Alternatives considered**: one service doing queries and decisions together: rejected, the rule cases
would each need a PGlite database (slow, ~1 s each to build) and the service would pass 150 lines.

## R3. Order of preference and how a free agent is chosen

**Decision**, per team, positions in the order K then P, teams in id order:

1. If the team has an active player at the position: nothing.
2. Else if a practice squad player holds the position: promote the one with the highest overall (ties
   broken by player id). If the active roster is full, first release a victim (R4).
3. Else sign the best free agent at the position: highest overall, ties by id, whose asking salary
   (`askingContract`, already computed by `runAiMarket`'s pool mapping) fits the team's cap space. First
   try without releasing anyone (possible only when the active roster has room). If that finds nobody,
   try with a victim (R4) whose salary, added to the cap space, covers the ask and whose release leaves
   a place on the active roster.
4. Else leave the team as it is. The emergency kicker in `determineStarters` covers the games.

A free agent goes to at most one team: the pool shrinks as signings are planned, in team id order.

**Rationale**: FR-003 puts the practice squad first (no new contract, keeps the team's player), FR-004
the best affordable free agent second. Trying "no release" before "with a release" avoids letting a
useful player go just to sign a marginally better kicker. "Best affordable" is by overall, as
`planAiSignings.bestFor` does. A kicker's overall matters little to the team's strength compared with
having one, and a deterministic rule is simpler to test than a weighted one.

**Alternatives considered**:

- _Sign the cheapest K/P_: rejected, K and P are priced at 0.3 of the base (`POSITION_PRICE`) so the
  best one is nearly as cheap, and the spec says "best".
- _Randomise among the top few_: rejected, the rule is a guarantee, not a market; randomness would only
  make the test harder to reason about (FR-007 is easier to hold with none).
- _Compare the best free agent with the practice squad player and take the better_: rejected, FR-003
  says the practice squad moves up first.

## R4. Who is let go when the active roster is full or the cap is short

**Decision**: the victim is the lowest-value player among the team's active and practice squad players
who is not a starter (`isStarter`) and is not protected. Protected: the best active player at each
required position (so the team's only K or P) and the player being promoted. When the reason is a full
active roster, the victim must be active. When the reason is cap space only, any squad qualifies, and the
victim is the lowest-value one whose salary closes the gap. Value is the one `planTrim` uses:
`overall + 0.5 x max(0, ceiling - overall)`, ceiling from `playerCeiling`; ties by player id. The
released player becomes a free agent through the existing `freePlayers`.

**Rationale**: FR-005 asks for "the same value the draft's roster trim already uses"; exporting that
function from `planTrim.ts` (`trimValue`) keeps one formula. The cap rule is the spec's second edge case:
making room by a release is allowed only when it keeps the team under the cap and the limits.

**Alternatives considered**:

- _Reuse `planTrim` whole, marking the K and P as starters_: rejected, it chooses by squad excess only
  and cannot take a salary into account.
- _Release the highest-salary player to make cap room_: rejected, it throws away value to free money
  the team does not need; the lowest-value feasible victim costs the team least.

## R5. What "non-starter" means for AI teams

**Finding**: `career_players.is_starter` is set when a career starts (copied from the seed) and by the
coach's trades and roster screen. The AI market's signings and the draft leave it `false`. So for AI
teams the flag is the seed's starters, kept stale. `determineStarters` does not read it: the game
picks the best overall at each position every time.

**Decision**: follow the spec and the trim (`isStarter` is the protection), and do not try to refresh
the flag. Newly placed specialists keep `is_starter = false`, as every signing does.

**Rationale**: refreshing starters is a different change (it would alter `planExpiringReleases` and the
trim for every team) and no requirement asks for it. The consequence is that a signed K with a one-year
contract can leave in the next offseason's `planExpiringReleases` (it frees non-starters with
`contractYears === 1`); the guarantee runs again at that draft, so the hole is covered each year.

## R6. Why the tests need several consecutive offseasons

**Finding**: a probe on 2026-11-27 (throwaway, removed) ran `runOffseason` then `autoCompleteDraft` for
4 careers x 5 offseasons on one PGlite database: 2 of 20 offseasons ended with an AI team without a K
or a P (`team-den` K in career 3 year 5, `team-ind` P in career 4 year 2). The spec's own probe saw about
a fifth over 60. So a per-offseason failure rate of roughly 10 to 20 percent. Each offseason plus draft
took 0.40 to 0.55 s; the PGlite database built in about 0.3 s.

**Decision**: the reproducing test runs 12 careers x 5 consecutive offseasons (60 offseasons, about 30
s alone and 70 s inside the full league suite) on one database. It started at 20 careers (49 s) and was
cut because the pre-push hook runs the whole suite. Observed without the fix: 11 of 20 careers failed,
then 3 of 12; from those per-career rates the chance that all 12 pass without the fix is roughly
0.01% to 3%, so reverting the fix fails the test almost always but not with certainty. The test prints the career, year, team and position of every failure.

**Rationale**: the spec's success criterion SC-001 asks for at least 12 careers and 5 offseasons.
Career ids are random UUIDs (`startCareer`), so the seeds differ on each run: the test is a statistical
guard, not one fixed seed, and that is why it is large. The pure planner test covers the exact cases
deterministically, so a rare flake cannot hide a logic regression.

**Alternatives considered**: fewer careers (cheaper): 12 x 5 = 60 offseasons is about 28 s but leaves a
0.2% chance of passing by luck without the fix at a 10% rate; rejected against SC-001. Mocking the
offseason to force a missing K: rejected, it would not prove the real flow has the hole.

## R7. Analytics and news

**Decision**: none. The spec's Measurement section declares no event, feature or chart, and
constitution VI is satisfied by saying why. The roster fix writes no news item: the spec does not ask
for one, and the offseason summary reads `offseason_player_changes`, which this rule does not write
(FR-012: no screen change).

## R8. What stays as it is

- `determineStarters` and `emergencyKicker.test.ts` (FR-010).
- `readyForWeekOne` and `weekOneShortfall` for the coach's team (FR-009).
- `planAiSignings`, `runAiMarket`, `runWeekMarket` (the weekly market and the draft's market are not
  changed).
- Long snapper and QB: not in the rule (FR-011). The planner takes the list of positions as a
  parameter defaulting to `AI_REQUIRED_POSITIONS`, so widening later is one constant, with no new
  mechanism.
- Careers past the draft are not repaired (FR-013): the step runs only at draft completion.
