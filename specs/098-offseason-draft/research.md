# Research: Offseason draft

Read on `main` at `9f531713`.

## 1. Where a prospect lives before the draft

- **Decision**: in `draft_prospects`, not as `players` rows. The `players` and `career_players` rows
  are inserted when he is drafted (same id) or, for the undrafted, when the draft completes and he
  becomes a free agent.
- **Rationale**: every market read (`readFreeAgents`, `runAiMarket`, the free agent tab) takes
  `status = 'free_agent'`. A prospect stored as a free agent with no team would appear in the pool
  with his real rating (SC-006) and the AI would sign him before the draft. A new status needs a
  check change the previous release does not know.
- **Alternatives**: a `prospect` status (breaks the previous release's reads, FR-014); prospect rows
  filtered out of every market query (a filter to forget in each reader).
- **Spec change**: the Assumption "Prospects are rows of the career like today's generated rookies"
  is amended to say this.

## 2. Class generation

- **Decision**: 260 prospects; position counts from a named table close to the NFL's draft (the shape
  is QB 16, RB 22, WR 38, TE 18, tackles 26, guards 22, C 8, DE 22, DT 20, NT 4, OLB 18, ILB 12,
  MLB 4, CB 28, FS 8, SS 8, K 3, P 3, LS 2, FB 2; the table is a constant tuned by playing). Rating
  `bellCurve(58, 7)` clamped to 45..78, as today's rookies are 45..75 around 58, slightly wider so the
  top of the class can start. Age `nextInt(21, 23)`. Build from the league's position averages with a
  small spread, college from the league's colleges. Potential grade from
  `PlayerDevelopmentService.calculatePotential(...).potentialCeiling` bucketed into A+ to D. Range
  width fixed (named constant), the real rating placed inside it at a random offset.
- **Rationale**: reuses what the old rookie generator and the development service already do, so the
  class feels like the league's players. Seed `offseasonSeed("draft-class:<careerId>:<year>")` makes
  it reproducible (FR-002, SC-003).
- **Names**: `freshName` is extracted from `generateRookie` unchanged; the class reads the career's
  taken names once and adds each new one (the duplicate-name edge case).

## 3. Order and strength of schedule

- **Decision**: from `team_stats.playoff_finish` (null for the 18 non-playoff teams) then record. Order
  of groups: non-playoff, `wild_card`, `divisional`, `conference`, `super_bowl`, `champion`; inside a
  group by win percentage ascending, then by the opponents' combined win percentage ascending (weaker
  schedule picks first), then by a draw seeded `draft-order:<careerId>:<year>`.
- **Rationale**: matches the NFL rule in the issue. There is no strength of schedule in the code
  today, so `readDraftOrderInputs` computes it from the completed season's games.

## 4. The pick function

- **Decision**: `value = midpoint(range) + POTENTIAL_BONUS[grade]`; `score = value + NEED_WEIGHT ×
need(position)`; need is the team's shortfall against the starters it fields at the position, plus
  a smaller term for old starters. Highest score wins; ties go to the better board rank, then the
  lower id. Everything named in `chooseProspect/weights.ts`.
- **Rationale**: pure and reproducible (FR-006); never reads the real rating, so the AI sees what the
  coach sees. After each pick the team's needs update in memory.
- **Pass rule**: a slot salary above the team's cap space passes the pick; for the AI and auto-pick
  nothing cheaper is tried, because the scale only falls and a later slot will fit.

## 5. Slot scale

- **Decision**: salary falls geometrically from `FIRST_PICK_SALARY` (11,000,000) at overall 1 to
  `SALARY_CAP.ROOKIE_MINIMUM` (795,000) at 224, rounded to 10,000; four years for every pick.
- **Rationale**: the shape is a guess to tune by playing, as the spec's Assumptions say.

## 6. Saving every pick and concurrency

- **Decision**: each action takes `lockCareer` and reads the `drafts` row `for update`. A pick
  action carries the `overall` the screen showed; a request whose `overall` is not the draft's
  `currentPick` is refused as stale, so two simultaneous requests make one pick (US2 scenario 5).
  Picks are written in the same transaction that advances `currentPick`.
- **Backstop**: the primary key `(draft_id, overall)` and a unique `prospect_id` per draft.

## 7. Performance of "sim to the end"

- **Decision**: `runDraftPicks` loads the board, position counts and payrolls once, loops the pure
  choice over memory, then inserts `players`, `career_players` and updates `draft_picks` and
  `draft_prospects` in batches of 1,000 (the batch size `recordOffseasonChanges` already uses).
- **Rationale**: 224 picks with a query each would be slow in one request (SC-004).

## 8. What leaves the offseason

- **Decision**: `runOffseason` no longer calls `replaceRetirees` or `runAiMarket`. Retirees become
  `retired`, no team, no depth slot. `releaseExpiring` stays. The AI market runs in `completeDraft`.
- **Rationale**: the AI teams would otherwise fill their holes with free agents before the draft and
  have no need left to draft for. During the draft the coach's free agency window stays open
  (`marketWindow` is `in_season` for a `regular` season, which the new year is), and the AI signs
  only afterwards.
- `offseason_player_changes.replaced_by` keeps being written as null; dropping the column is a later
  release (constitution V).

## 9. The gate

- **Decision**: `readyForWeekOne(tx, seasonId)`: no `drafts` row for the season, or a complete one,
  passes; an open one throws `ConflictError` with code `draft_open`. It is called from
  `advanceSeasonWeek`, `openWatchRound`, `kickoff` and `simulateGame`. A coverage test lists every
  call of the week advance and game start and fails when one skips the guard.
- **Admin fast forward**: `fastForwardWeek` calls `autoCompleteDraft` after `runOffseason`, since no
  coach is there to pick.
- **Tests that chain seasons** (`twoSeasons`, `playoffPaths`, `resetSeason`, fast forward) call
  `autoCompleteDraft` after each `runOffseason`.

## 10. Roster trim

- **Decision**: limits from the league rules the market uses (53 active, 16 practice squad). A team
  above releases its lowest-value non-starters until within; value weighs rating and potential
  ceiling. The coach's team is trimmed once, at the first week 1 entry, marked by `drafts.trimmedAt`,
  and only when still above the limits; the warning shows in the Central and the draft summary until
  then.
- **Released players** go to the free agent pool with `freePlayers`, as `releasePlayer` does.

## 11. Dismissed coach (RED-14)

- **Decision**: picks belong to a team. The coach's picks are the ones owned by the team of his
  career row now, so a coach who takes a new job picks with that team's slots and the old team's
  picks become the AI's. Every action keeps refusing a dismissed coach.

## 12. Left to tune by playing

- Position table, rating spread, weights and slot scale are named values.
- The artboards are read at build time; the plan does not copy them.
