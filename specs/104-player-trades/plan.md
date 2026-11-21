# Implementation Plan: Player trades

**Branch**: `lpansarini/red-104-mercado-trocas-com-os-outros-31-times` | **Date**: 2026-11-21 | **Spec**:
[spec.md](spec.md)

## Summary

The Market gets a third tab, Trades. The coach picks one of the other 31 teams, checks players on both
rosters and sends the trade. The server checks the deadline, the live games, both sides' players, both
caps and both rosters, then the other team answers by comparing the value of what it receives with what
it gives, to it. An accepted trade moves the players with their contracts in one transaction and
refills both depth charts. When a week closes before the deadline, some AI teams propose a one for one
trade to the coach; the proposals wait in the Trades tab and the Central until accepted, declined or
expired. The value rule reuses the free agency's position prices, age curve, asking contract and roster
needs from RED-17.

## Technical Context

TypeScript, Drizzle on Supabase Postgres (PGlite in tests), Next.js Server Actions, React 19, Vitest.
No new dependency. Two new tables (`career_trades`, `career_trade_players`), no column change. The
league's logic goes in `packages/league` (`domains/trade/*` pure, `services/trade/*` over the
database, `repositories/trade/tradeRows.ts`), the shared view types in
`packages/shared/src/types/trade.ts`, the screen in `packages/website/game`. Scale: one career at a
time, 32 teams of about 69 players; every read is one career's rows.

## Constitution Check

- I: every file below maps to an FR of the spec; nothing else in the Market changes.
- II: each rule is a pure function with a test: the trade window and deadline, the trade validation
  (sides, cap with the missing amount, 53 plus 16, 46 active, QB/K/P), the player value and the
  answer (accept, close, far), the depth chart refill and the AI proposal plan (same seed, same
  proposals). The service tests assert what is persisted (players on their new team with the same
  contract, nothing moved on a refusal, one trade under two concurrent requests). The tests for the
  cap, a roster limit, a value weight and the deadline are shown to fail with the rule changed (SC-005).
- III: files stay under the size limits (the propose service is split into context, check and apply);
  no `index`, no barrel; types in `types.ts`.
- IV: the server decides validity and the answer; the browser computes only the preview of both caps
  and rosters from the page data, and never the AI's value.
- V: one additive migration with two new tables, RLS on; the previous release ignores them.
- VI: two server events, two features and two charts in the engagement dashboard, in the polish
  phase; `market_viewed` gains the `trades` tab.

No violation, so no Complexity Tracking.

## Design

**Domain (pure, `packages/league/src/domains/trade/`)**

- `tradeThresholds/tradeThresholds.ts`: `TRADE_DEADLINE_WEEK = 9`, the value weights, the acceptance
  margin, the close ratio, the AI proposal chance and caps, named values to tune.
- `tradeWindow/tradeWindow.ts`: `open` or `closed` from the season status and current week, plus
  `deadlineWeek` and `closesThisWeek` for the strip.
- `validateTrade/validateTrade.ts`: the order of FR-003/FR-004 checks for both teams; returns a reason
  with `teamId`, and `missing` for the cap or `lacking` positions for the minimum roster.
- `rosterAfterTrade/rosterAfterTrade.ts`: each team's players after the trade, with the received
  players placed active when there is room, else on the practice squad; used by the check and the
  preview contract.
- `playerValue/playerValue.ts`: what a player is worth to a team (rating above the base, position
  price, age curve, contract surplus against his asking contract, need at his position).
- `tradeAnswer/tradeAnswer.ts`: received value against given value times the margin: `accept`, or a
  refusal with `gap` `close` or `far`.
- `refillStarters/refillStarters.ts`: the starter flags and depth order after a trade: received
  players last at their position, the best remaining active player takes a starter slot that left.
- `planTradeProposals/planTradeProposals.ts`: AI teams in id order, each with a fixed chance and no
  waiting proposal, ask for one coach player at their weakest starter position and offer one of
  theirs that their own value rule accepts and that passes `validateTrade`.

**Persistence**: `career_trades` and `career_trade_players` (data-model.md). A coach's accepted
trade and every AI proposal is a row; a refused coach trade is not saved.

**Services (`packages/league/src/services/trade/`)**

- `tradeContext.ts`: reads, in the transaction, the season (status, week), both teams' players, the
  rules, the coach's pending renewals and whether either team has a game in progress.
- `proposeTrade.ts`: `lockCareer`, context, `validateTrade`, `tradeAnswer`, then `applyTrade` on
  accept.
- `applyTrade.ts`: moves the players (team, status, depth, renewal columns cleared, contract kept),
  refills both depth charts, saves the trade and expires the proposals that named a moved player.
- `answerTradeProposal.ts`: accept (re-checks, then `applyTrade`) or decline a waiting proposal.
- `runWeekTrades.ts`: called by `advanceSeasonWeek` after `runWeekMarket`; expires the proposals due
  this week (all of them at the deadline week), then, before the deadline, plans new ones with
  `planTradeProposals` and a seed of career, season and week.
- `loadTradesPage.ts` and `loadTradeProposalsBlock.ts`: the tab's data and the Central's block.
- `repositories/trade/tradeRows.ts`: read waiting proposals with their players, insert a trade, set a
  status, move players, read the players traded in a week, find a team's game in progress.

**Hub**: `HubSnapshot` gains `tradeProposals: TradeProposalsBlock | null`, built like the renewals
block (null when the window is closed or nothing waits).

**Website (`packages/website`)**

- `MarketTab` and `MARKET_TABS` gain `trades`; the query gains `team` (the partner, defaulting to the
  first team by name). `marketAddress` keeps it.
- `game/server/actions/trades/proposeTrade.ts` and `answerTradeProposal.ts` through `playerAction`;
  data in `game/server/data/market/getTradesPage.ts`, loaded by `app/play/market/page.tsx` only for
  the trades tab.
- `game/screens/marketScreen/components/tradesTab/` with sub components `tradeDeadlineStrip`,
  `tradeProposalList`, `tradeBuilder` (team select and the two `rosterChecklist`), `tradeImpactTable`
  and `tradeAnswerBanner`, and a `useTradeBuilder` hook for the selection and the send.
- `game/components/hq/tradeProposalsBlock/` in `hqContent`, linking to `?tab=trades`.

**Analytics**: `trade_proposed` and `trade_proposal_answered` (server), features `market.trades` and
`central.trade_proposals`, two charts in `engagementDashboard.ts`.

## Project Structure

```text
specs/104-player-trades/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
└── contracts/tradeActions.md

packages/database/src/schema/careerTrades.ts                   (two tables) and schema.ts
supabase/migrations/<ts>_player_trades.sql                     (generated)
packages/shared/src/types/{trade.ts,hub.ts}
packages/league/src/domains/trade/*
packages/league/src/repositories/trade/tradeRows.ts
packages/league/src/services/{trade/*,season/advanceSeasonWeek.ts,hub/hubSnapshotService.ts}
packages/website/{app/play/market,game/screens/marketScreen,game/components/hq/tradeProposalsBlock,
  game/components/hq/hqPage,game/server/actions/trades,game/server/data/market,game/lib/market,
  lib/analytics}
```

**Structure Decision**: the existing monorepo layout; trades sit beside `market` and `renewal` in
each package.
