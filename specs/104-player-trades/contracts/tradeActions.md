# Contract: trade Server Actions and page data

Every action goes through `playerAction`, so a session, a career and an active coach are required; a
dismissed coach gets `not_allowed`. Results are `ActionResult<T>`; a refusal the screen explains is
part of the success value (`TradeResult`), as the Market's offer is.

## Actions (`packages/website/game/server/actions/trades/`)

| Action                | Input                                                          | Success                |
| --------------------- | -------------------------------------------------------------- | ---------------------- |
| `proposeTrade`        | `{ teamId: string, give: string[], receive: string[] }` (1–10) | `TradeResult`          |
| `answerTradeProposal` | `{ proposalId: uuid, answer: 'accept' \| 'decline' }`          | `ProposalAnswerResult` |

`proposeTrade` checks, in order: window, games in progress, the team (not the coach's, in the career),
a side empty, a player repeated, every player on his named team, both caps (`teamId`, `missing`), both
rosters over 53 or 16 (`teamId`), both rosters under 46 active or without a QB, K or P (`teamId`,
`lacking`). Then the other team answers: `{ accepted: true }`, or `{ accepted: false, reason:
'refused', gap }`. Nothing is written on a refusal.

`answerTradeProposal` returns a `ProposalAnswerResult`:

- `decline` sets the proposal `declined` and returns `{ answer: 'declined' }`.
- `accept` runs the same checks as `proposeTrade` but not the value (the AI already agreed), then
  moves the players and returns `{ answer: 'accepted' }`. A failing check sets the proposal
  `declined` and returns `{ answer: 'invalid', reason, teamId?, missing?, lacking? }`.
- A proposal that is not `pending` or not the career's returns `{ answer: 'invalid', reason:
'not_pending' }`.

## Read models (league services)

- `loadTradesPage(db, scope, partnerTeamId | null)` returns `TradesPage`; an unknown or missing
  partner falls back to the first other team by name.
- `loadTradeProposalsBlock(db, scope)` returns `TradeProposalsBlock`, or null when the window is
  closed or nothing waits; the hub snapshot carries it as `tradeProposals`.

## Week close

`advanceSeasonWeek` calls `runWeekTrades(tx, seasonId, week)` after `runWeekMarket`. It returns the
number of proposals made; its effects are the rows in `career_trades` (data-model.md).

## Page

`/play/market?tab=trades&team=<teamId>` (`app/play/market/page.tsx`). The server component loads
`getTradesPage` only for this tab; the client calls the actions and refreshes the route after each
answer, keeping the partner.

## Events

| Event                     | Where   | Properties                                                                                       |
| ------------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `trade_proposed`          | server  | `result`: `accepted`, `refused`, `invalid`; `reason`; `gap`; `players_given`, `players_received` |
| `trade_proposal_answered` | server  | `answer`: `accepted`, `declined`, `invalid`                                                      |
| `market_viewed`           | browser | `tab` gains `trades`                                                                             |

Features counted by `feature_used`: `market.trades` (the Trades tab link), `central.trade_proposals`
(the Central block's link).
