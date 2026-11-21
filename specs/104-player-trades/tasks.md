# Tasks: Player trades

**Input**: `specs/104-player-trades/` (spec.md, plan.md, research.md, data-model.md, contracts/tradeActions.md, quickstart.md)

**Tests**: required by the constitution (II): every rule ships with a test, listed with its task. The tests for the cap, a roster limit, a value weight and the deadline are each shown to fail with the rule changed (SC-005).

**Format**: `- [ ] T### [P] [US#] Description with file path`. `[P]` means a different file with no dependency on an unfinished task.

## Phase 1: Setup

- [x] T001 Create `packages/database/src/schema/careerTrades.ts` with `careerTrades` and `careerTradePlayers` per data-model.md (enum checks with `enumCheck`, the `coach` implies `accepted` check, the (`career_id`, `status`) index, RLS enabled), export it from `packages/database/src/schema/schema.ts`, then run `yarn db:generate` to write `supabase/migrations/<ts>_player_trades.sql`, its snapshot and the journal entry
- [x] T002 [P] Create `packages/shared/src/types/trade.ts` with `TradeWindow`, `TradePlayerRow`, `TradeTeamSide`, `TradePartner`, `TradeProposalView`, `TradesPage`, `TradeProposalsBlock`, `TradeReason`, `TradeResult`, `ProposalAnswerResult` per data-model.md, and add `tradeProposals: TradeProposalsBlock | null` to `HubSnapshot` in `packages/shared/src/types/hub.ts`
- [x] T003 [P] Create `packages/league/src/domains/trade/tradeThresholds/tradeThresholds.ts`: `TRADE_DEADLINE_WEEK = 9`, `VALUE_BASE_OVERALL`, `YOUTH_BONUS`, `CONTRACT_WEIGHT`, `NEED_BONUS` (`week1`, `starter`), `DEPTH_DISCOUNT`, `ACCEPT_MARGIN = 1.1`, `CLOSE_RATIO = 0.8`, `AI_PROPOSES_CHANCE`, `AI_MAX_PROPOSALS_PER_WEEK`, `MAX_PLAYERS_PER_SIDE = 10`

## Phase 2: Foundational (blocks every story)

- [x] T004 [P] Create `packages/league/src/domains/trade/rosterAfterTrade/rosterAfterTrade.ts` and its test: given players are removed, received players keep `active` or `practice_squad` when there is room, else go to the other squad, else stay over the limit for `validateTrade` to catch
- [x] T005 Create `packages/league/src/repositories/trade/tradeRows.ts`: `readTradeTeams` (the career's teams with name, abbreviation and record), `teamsInLiveGame(db, seasonId, teamIds)`, `insertTrade` (trade and its players), `setTradeStatus`, `readPendingProposals(careerId)` with both players, `movePlayers(tx, careerId, moves)` (team, status, `is_starter` false, depth after the last at his position, renewal columns cleared, salary and years kept), `setStarters(tx, careerId, playerIds)`, `playersTradedInWeek(careerId, seasonId, week)`, `expireProposalsWith(tx, careerId, playerIds)`
- [x] T006 Create `packages/league/src/services/trade/tradeContext.ts`: reads, in the given transaction, the season status and current week, the rules, both teams' players (`readTeamPlayers`), the coach's pending renewals (`readRenewalStates`) and whether either team is in a live game; computes each team's payroll per research.md §2 (coach on `nextSeasonPayroll` in `completed`, otherwise current payroll)

## Phase 3: User Story 1 - Propose a trade and close it (P1) MVP

**Goal**: the coach sends a trade and the other team accepts or refuses by value; an accepted trade moves the players.
**Independent test**: a clearly favourable trade is accepted and both rosters show the players with the same contracts; a poor one is refused as `far`, a near one as `close`, and nothing moves; the same trade in the same state gets the same answer.

- [x] T007 [P] [US1] Create `packages/league/src/domains/trade/playerValue/playerValue.ts` and its test per research.md §5: rating above the base squared, position price, age curve and youth bonus, contract surplus against `askingContract`, need from `rosterNeeds` (week 1 and starter raise it, a non-starter where the team is deep lowers it); one test per factor that fails when its weight changes
- [x] T008 [P] [US1] Create `packages/league/src/domains/trade/tradeAnswer/tradeAnswer.ts` and its test: accept at received ≥ given × `ACCEPT_MARGIN`, `close` from `CLOSE_RATIO`, else `far`; a given side of zero value and a received side of zero value; a test that fails when the margin changes
- [x] T009 [P] [US1] Create `packages/league/src/domains/trade/refillStarters/refillStarters.ts` and its test: for each starter who left, the best active non-starter at his position becomes a starter; received players are never made starters by the trade
- [x] T010 [US1] Create `packages/league/src/services/trade/applyTrade.ts`: `rosterAfterTrade` statuses, `movePlayers`, `refillStarters` for both teams then `setStarters`, `insertTrade`, `expireProposalsWith` the moved players
- [x] T011 [US1] Create `packages/league/src/services/trade/proposeTrade.ts`: transaction with `lockCareer`, `tradeContext`, `validateTrade` (stub from T016 if US2 is not done yet: window and sides only), `playerValue` of both sides to the AI team, `tradeAnswer`, `applyTrade` on accept; returns `TradeResult`
- [x] T012 [US1] Add `packages/league/src/services/trade/trade.test.ts` (PGlite): accepted trade moves every player with salary and years unchanged and refills the depth charts; refused trade writes nothing; `far` and `close`; the same trade twice gets the same answer; a received player goes to the practice squad when the active roster is full; a pending renewal of a traded player is cleared; two concurrent trades of the same player save one
- [x] T013 [P] [US1] Create `packages/league/src/services/trade/loadTradesPage.ts` returning `TradesPage` (window, cap, coach and partner sides with payroll and counts, the 31 partners by name, waiting proposals); an unknown partner falls back to the first by name; tests in `trade.test.ts`
- [x] T014 [US1] Create `packages/website/game/server/actions/trades/proposeTrade.ts` through `playerAction` (zod input `teamId`, `give`, `receive` with 1 to `MAX_PLAYERS_PER_SIDE` ids) and `proposeTrade.test.ts` (accepted, refused with gap, invalid with reason, dismissed coach, no career)
- [x] T015 [US1] Market screen per the `Market · Trades` artboard: `trades` in `MarketTab` (`packages/website/lib/analytics/eventProperties.ts`), `MARKET_TABS` and a `team` param in `packages/website/game/lib/market/marketQuery.ts` and `marketAddress.ts` (with their tests), the `Trades` tab in `marketTabs.tsx`; `packages/website/game/server/data/market/getTradesPage.ts` loaded by `packages/website/app/play/market/page.tsx` only for the trades tab; `packages/website/game/screens/marketScreen/components/tradesTab/` with `tradesTab.tsx`, `types.ts`, `useTradeBuilder.ts` and components `tradeBuilder` (team select, two `rosterChecklist`), `tradeImpactTable` (both teams' payroll, cap space and active count after the trade, computed from the page rows) and `tradeAnswerBanner` (accepted, refused close, refused far, with copy in `packages/website/game/lib/market/tradeOutcome.ts` and its test); tests in `marketScreen.test.tsx`

## Phase 4: User Story 2 - Neither team breaks the cap or the roster (P1)

**Goal**: an invalid trade is refused before the other team is asked, naming the team and the reason.
**Independent test**: a trade that takes the other team over the cap is refused with its missing amount even when the value would be accepted.

- [x] T016 [US2] Create `packages/league/src/domains/trade/validateTrade/validateTrade.ts` and its test in the order of research.md §4: `same_team`, `unknown_team`, `empty_side`, `duplicate_player`, `not_on_team`, `over_cap` (team, missing) for each team, `roster_over` (53 or 16), `roster_short` (under `MINIMUM_ACTIVE` or no active QB, K or P, with `lacking`); window and `game_in_progress` come from the caller; tests that fail when the cap check or a roster limit changes
- [x] T017 [US2] Wire the full `validateTrade` into `proposeTrade.ts` and add the cap and roster cases to `trade.test.ts` (over cap on either side never asks the AI, the coach's next season payroll in `completed`, under 46, the only K)
- [x] T018 [US2] In `tradeImpactTable` and `tradeAnswerBanner` show the over cap amount and the roster limit banners before sending and disable Send when a side is empty or the preview breaks a limit; map every `TradeReason` in `tradeOutcome.ts`; tests in `marketScreen.test.tsx`

## Phase 5: User Story 3 - The trade deadline (P1)

**Goal**: trades open in the offseason and through week 9, closed after it and in the playoffs, and never during a live game.
**Independent test**: after week 9 a trade is refused as closed and the tab says so.

- [x] T019 [P] [US3] Create `packages/league/src/domains/trade/tradeWindow/tradeWindow.ts` and its test: `playoffs` closed, `regular` open through `TRADE_DEADLINE_WEEK` with `closesThisWeek` in week 9 and `weeksLeft`, closed from week 10, `upcoming`, `preseason` and `completed` open; a test that fails when the deadline changes
- [x] T020 [US3] Check the window and `game_in_progress` first in `proposeTrade.ts`; cases in `trade.test.ts` (week 10, playoffs, completed open, a live game of either team)
- [x] T021 [US3] Create `tradeDeadlineStrip` in `packages/website/game/screens/marketScreen/components/tradesTab/components/` (open with weeks left, closes after this week's games, closed until the season ends) and disable Send when closed; tests in `marketScreen.test.tsx`

## Phase 6: User Story 4 - The AI proposes trades (P2)

**Goal**: AI teams propose one for one trades after a week; the coach accepts or declines; the Central shows the count.
**Independent test**: a seed that makes a team propose shows the proposal; accept moves the players; decline removes it; it expires after the next week or at the deadline.

- [x] T022 [US4] Create `packages/league/src/domains/trade/planTradeProposals/planTradeProposals.ts` and its test per research.md §8: teams in id order with `AI_PROPOSES_CHANCE`, skip a team with a waiting proposal, cap per week, ask for the coach's best value player at the team's weakest starter position who would start there and was not traded this week, offer the own player outside its starter needs with the highest value to the coach that its own `tradeAnswer` accepts and `validateTrade` passes; the same seed plans the same proposals
- [x] T023 [US4] Create `packages/league/src/services/trade/runWeekTrades.ts` (active career and `regular` season only; expire proposals due this week, all at the deadline week; plan with the `trade:<career>:<season>:<week>` seed; insert with `expires_after_week = week + 1` capped at the deadline) and call it in `packages/league/src/services/season/advanceSeasonWeek.ts` after `runWeekMarket`; tests in `trade.test.ts`, including the admin fast forward making no trade for the coach
- [x] T024 [US4] Create `packages/league/src/services/trade/answerTradeProposal.ts`: decline sets `declined`; accept re-runs `tradeWindow`, live game and `validateTrade` (not the value) then `applyTrade`, a failing check sets `declined` and returns `invalid`; not pending returns `not_pending`; a proposal whose players moved is hidden by `readPendingProposals`; tests in `trade.test.ts`
- [x] T025 [US4] Create `packages/website/game/server/actions/trades/answerTradeProposal.ts` through `playerAction` (zod `proposalId` uuid, `answer`) and its test; add `tradeProposalList` (Accept trade, Decline, cap after, expiry) to `tradesTab`; tests in `marketScreen.test.tsx`
- [x] T026 [P] [US4] Create `packages/league/src/services/trade/loadTradeProposalsBlock.ts` and wire it into `services/hub/hubSnapshotService.ts` and `domains/hub/buildHubSnapshot/{types,buildHubSnapshot}.ts`; update `packages/website/__tests__/mocks/hubSnapshot.ts` with `tradeProposals: null`; test in `trade.test.ts`
- [x] T027 [P] [US4] Create `packages/website/game/components/hq/tradeProposalsBlock/` (`tradeProposalsBlock.tsx`, `types.ts`, test) per the `HQ · propostas de troca` artboard, linking to the Trades tab, and add it to `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.tsx`

## Phase 7: Polish and cross-cutting

- [x] T028 Measurement: `trade_proposed` and `trade_proposal_answered` (server) in `packages/website/lib/analytics/eventProperties.ts` and `eventCatalog.ts`, the features `market.trades` and `central.trade_proposals` in `featureCatalog.ts`; send them from both actions, the Trades tab link and the Central block link; two charts in `lib/analytics/dashboards/engagementDashboard.ts` and its test; `catalogCoverage.test.ts` green
- [x] T029 [P] Confirm `yarn db:generate` leaves no diff and every new file is under the style guide's size limits
- [x] T030 Run the `quickstart.md` Automated block and fix what fails: `yarn test` of every touched workspace, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [x] T031 Run the `quickstart.md` By hand steps in the Orca browser against the local Supabase and the site the owner already runs (never start the dev server); compare with the four artboards at 1280px and 390px. Done on 2026-11-21 in the offseason: an accepted trade, a far refusal, the over cap banner, an AI proposal in the Central and the Trades tab accepted; the AI proposals' week close and the deadline weeks are covered by `tradeProposals.test.ts`. The Market subtitle now names trades, as the artboard does
- [ ] T032 Push, open the pull request titled `RED-104: Mercado: trocas com os outros 31 times`, and run `yarn ci:local` on its head (only when the owner asks to commit and push)

## Dependencies and order

- T001 to T003 first; T004 needs T003; T005 needs T001; T006 needs T005.
- US1 (T007 to T015) needs Phase 2. US2 (T016 to T018) completes the checks US1 stubs; T017 needs T011. US3 (T019 to T021) needs T011. US4 needs US1's `applyTrade`, T016 and T019.
- Suggested MVP: Phases 1 to 5 (US1 to US3, all P1): the issue's "done" needs the value answer, both checks and the deadline. US4 follows.

## Parallel examples

- T002 and T003 together; T007, T008 and T009 together; T013 with T014 once T011 exists; T019 alongside US2; T026 and T027 together.
