# Research: Player trades

Read on `main` at `4ab44154` (RED-105 merged).

## 1. The trade window and the deadline

- **Decision**: `tradeWindow(status, currentWeek)`: `playoffs` is closed; `regular` is open while
  `currentWeek <= TRADE_DEADLINE_WEEK` (9) and closed after; `upcoming`, `preseason` and `completed`
  are open. `currentWeek` is the week being played: `advanceSeasonWeek` closing week 9 moves it to 10,
  which closes trades, so "the end of week 9" needs no stored deadline date. `closesThisWeek` is true
  in week 9, for the strip's "closes after this week's games".
- **Rationale**: the same inputs as `marketWindow` (RED-17), plus the week; the deadline is a named
  value (FR-009) and the spec's "offseason" is the `completed`, `upcoming` and `preseason` statuses.
- **Alternatives**: a deadline column on `league_rules` (no screen edits it; a named value is enough
  and tunable in one place).

## 2. Which payroll the cap check uses

- **Decision**: in `completed`, the coach's team is checked against next season's payroll
  (`nextSeasonPayroll`, RED-105: contracts with more than a year left plus pending renewals); the AI
  team against its current payroll, since its expiring contracts are decided only when the next season
  starts and counting them is the safe side. In every other status both teams use the current payroll
  (the sum of the salaries of their non-retired players, as `capSummary`). The missing amount is the
  payroll after the trade minus the cap.
- **Rationale**: it is the cap each team will play under when the traded contracts count, and it
  matches what the coach sees on the Renewals page in the offseason and on the Cap tab otherwise.
- A traded player's pending renewal (columns from RED-105) is cleared: the coach renewed him for his
  team, not for the AI's. A player the coach receives in `completed` with one year left counts zero
  next season until the coach renews him, as any expiring player.

## 3. Roster checks

- **Decision**: `rosterAfterTrade` removes the given players and adds the received ones: a received
  player keeps his status when it is `active` or `practice_squad` and there is room in it, otherwise
  he goes to the other one when there is room. The trade is invalid when a team would hold more than
  53 active or 16 practice squad players, fewer than `MINIMUM_ACTIVE` (46) active players, or no active
  QB, K or P (`weekOneShortfall`'s required positions). Injured reserve and other statuses are not
  counted, as in the free agency.
- **Rationale**: the spec's 53 plus 16 and the week 1 minimum (RED-17) are already the rules a team
  needs to play.
- **Refinement (implementation)**: a limit counts only when the trade makes it worse: a payroll above
  the cap that grows, an active or practice squad count above its limit that grows, an active count
  under 46 that falls, or a required position the team had and loses. In the offseason, unrenewed
  contracts can leave a team short already (RED-105), and it must still be able to trade toward a
  legal roster. Only `active` and `practice_squad` players can be traded.

## 4. Validation order and reasons

- **Decision**: `window_closed`, `game_in_progress`, `same_team` or `unknown_team`, `empty_side`,
  `too_many_players` (more than 10 a side), `duplicate_player`, `not_on_team` (a player not on the
  named team, or not `active` or `practice_squad`),
  `over_cap` (team, missing), `roster_over` (team), `roster_short` (team, lacking positions or the
  active count). The first failing check is returned; the AI is never asked when one fails.
- **Rationale**: FR-003/FR-004 and the artboard's banners (closed, over cap with the amount, roster
  limits) each map to one reason; the order puts the cheap checks first.

## 5. Player value and the AI's answer

- **Decision**: `playerValue(player, team) = worth × contract × need`:
  - `worth = max(0, overall − VALUE_BASE_OVERALL)² × POSITION_PRICE × ageCurve(age)`, with the free
    agency's position prices and age factor (1, 0.8 from 31, 0.6 from 34), plus a youth bonus for 25 and
    under (`YOUTH_BONUS`);
  - `contract = clamp(1 + CONTRACT_WEIGHT × (ask − salary) / ask, 0.5, 1.5)`, where `ask` is his
    `askingContract` salary: an underpaid player is worth more, an overpaid one less;
  - `need` from the receiving team's `rosterNeeds` before the trade: `week1` and `starter` raise it
    (`NEED_BONUS`), a player who would not start where the team is deep lowers it (`DEPTH_DISCOUNT`).

  The AI team accepts when the value it receives is at least the value it gives times
  `ACCEPT_MARGIN` (1.1, it wants to win the trade). A refusal is `close` when that ratio is at least
  `CLOSE_RATIO` (0.8), else `far`.

- **Rationale**: the spec's value inputs (rating, age, position, contract, need); the squared rating
  makes one star worth more than two average players, which keeps the coach from bundling depth for a
  star. Everything is pure and seedless, so the same trade in the same state gets the same answer
  (FR-006).
- **Alternatives**: a random acceptance (breaks FR-006); the free agency's `interest` score (it
  measures a player's interest in a team, not a team's gain).

## 6. Moving the players

- **Decision**: one transaction under `lockCareer`: each player's `team_id` becomes the other team, his
  status follows `rosterAfterTrade`, salary and contract years stay, `is_starter` false, pending renewal
  cleared, `depth_chart_position` null as a release leaves it (only the player details show it). Then
  `refillStarters` runs for both teams: for each starter who left, the best active non-starter at the
  same position becomes a starter. The trade row and its players are inserted, and every waiting
  proposal naming a moved player is set `expired`.
- **Rationale**: FR-007 and the edge cases; the game simulation already picks starters by rating
  (`determineStarters`), so the refill keeps the Roster and depth chart screens consistent with it.
- **Concurrency**: `lockCareer` (as `makeOffer`) and reading the players inside the transaction make
  the second of two requests with the same player fail `not_on_team`.

## 7. Games in progress

- **Decision**: refused with `game_in_progress` when a game of the career's current season with status
  `in_progress` has either team as home or away.
- **Rationale**: FR-010; a trade must not change a roster under a running simulation.

## 8. AI proposals

- **Decision**: `runWeekTrades(tx, seasonId, week)` runs in `advanceSeasonWeek` right after
  `runWeekMarket`, so the AI's signings of the week are in. It skips careers that are not active and
  seasons not in `regular`. It sets `expired` on waiting proposals whose `expires_after_week` is this
  week, and on all of them when this week is the deadline week. Before the deadline it plans with
  `createRandomGenerator(offseasonSeed('trade:<career>:<season>:<week>'))`:
  - teams in id order, skipping one with a waiting proposal, each acting with
    `AI_PROPOSES_CHANCE`, at most `AI_MAX_PROPOSALS_PER_WEEK` per week;
  - the team asks for the coach's best-value player at its weakest starter position (as
    `planAiSignings` ranks positions) who would start for it, not traded this week;
  - it offers the player of its own, outside its starter needs, with the highest value to the coach's
    team among those its own rule accepts (`tradeAnswer` accepts from its side) and that pass
    `validateTrade` for both teams;
  - the proposal expires after the next week (`expires_after_week = week + 1`, capped at the
    deadline).
- **Rationale**: FR-011 to FR-013; the same rule answers and proposes, so a proposal is always one the
  AI would accept if the coach sent it. The admin fast forward closes weeks through
  `advanceSeasonWeek`, so proposals appear and then expire there without the coach ever trading
  (FR-015).
- When a proposal is read, one whose players are no longer on their teams is hidden and set `expired`
  on the next write.

## 9. Page data and the preview

- **Decision**: `loadTradesPage(db, scope, partnerTeamId)` returns the window, the 31 teams (id, name,
  abbreviation, record), both rosters (name, position, rating, age, salary, years, status), both teams'
  payroll and counts, the cap and the waiting proposals with both players. The browser computes the
  "After the trade" table from those rows, as the renewals screen computes its cap impact. The value is
  never sent to the browser.
- **Rationale**: the artboard's live math; the server re-checks everything on send.

## 10. Left to tune by playing

- The weights, the margin, the close ratio and the proposal chance are named values in
  `tradeThresholds.ts`. Draft picks, AI to AI trades and multi player AI proposals are out of scope
  (spec Assumptions).
