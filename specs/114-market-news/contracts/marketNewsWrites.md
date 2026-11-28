# Contract: Market News Writes (league package)

The functions the market, the trade and the offseason call to write market news, and what each
promises. All run inside the caller's transaction (`tx`), so a rolled-back move leaves no news.
Paths are under `packages/league/src/`.

## Pure rules (`domains/news/marketNews/`)

```ts
marketRating(position: string, overall: number): number
marketImportance(rating: number): NewsImportance
weekOfMove(clock: { status: string; currentWeek: number | null }): number

tradeNews(input: {
  seasonId: string; week: number; tradeId: string;
  coachTeamId: string; otherTeamId: string;
  coach: TradeSide; other: TradeSide;           // what each side receives
  teams: Map<string, MarketTeam>;
}): BuiltNews | null                             // null only when a team name is missing

signingNews(input: {
  seasonId: string; week: number;
  moves: SigningMove[];                          // in the order they were made
  activeBefore: Map<string, Record<string, number[]>>; // team -> position -> active ratings, before the first move
  players: Map<string, string>;                  // id -> full name
  teams: Map<string, MarketTeam>;
}): BuiltNews[]                                  // relevant ones only, at most MAX_SIGNING_NEWS, best first

renewalNews(input: {
  seasonId: string;                              // the new season
  moves: RenewalMove[];
  freed: ReadonlySet<string>;                    // the coach's players who left
  players: Map<string, string>;
  teams: Map<string, MarketTeam>;
}): BuiltNews[]                                  // relevant ones only, at most MAX_RENEWAL_NEWS, best first
```

Guarantees:

- `signingNews` replays the moves per team in order, adding each active signing to the team's
  ratings before the next one, and tests each with `startsAtPosition`.
- Pure: the same input gives the same output; ties break by player id.
- A missing name (player or team) drops that item, never throws.

## Services (`services/news/`)

```ts
recordTradeNews(tx, scope: MarketScope, input: {
  tradeId: string; context: TradeContext; given: TradeNamedPlayer[]; received: TradeNamedPlayer[];
}): Promise<void>

recordSigningNews(tx, input: {
  seasonId: string; week: number; moves: SigningMove[];
  activeBefore: Map<string, Record<string, number[]>>;
}): Promise<void>

recordRenewalNews(tx, input: {
  seasonId: string; changes: PlayerChange[]; freed: string[];
}): Promise<void>

carryHeldMarketNews(tx, completed: Season, nextSeasonId: string): Promise<number>   // rows moved
```

Each loads the names it needs (`loadTeamNames`, `loadPlayerNames`), runs its rule and writes with
`insertNews(tx, seasonId, week, items)`: one batched insert, `onConflictDoNothing` on `dedupe_key`.
Writing the same move twice adds nothing.

## Call sites

| Where                                | Change                                                                                                                                                     |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `services/trade/applyTrade.ts`       | after the move, `recordTradeNews` with `tradeId = deal.proposalId ?? insertTrade(...)`'s id                                                                |
| `services/market/makeOffer.ts`       | after `signPlayer`, when `squad` is active: `recordSigningNews` with the week of `readSeasonClock`                                                         |
| `services/market/runAiMarket.ts`     | signature gains `news: { seasonId: string; week: number }`; after `signPlayers`, `recordSigningNews`                                                       |
| `services/market/runWeekMarket.ts`   | passes `{ seasonId, week }`                                                                                                                                |
| `services/draft/completeDraft.ts`    | passes `{ seasonId: draft.seasonId, week: 0 }`                                                                                                             |
| `services/offseason/runOffseason.ts` | after `scheduleSeason` and `createDraft`: `recordRenewalNews(tx, { seasonId: next.id, changes, freed })` and `carryHeldMarketNews(tx, completed, next.id)` |

`runAiMarket` still returns the number of signings it made. The seven calls to it in
`services/market/market.test.ts` pass the new argument; no assertion changes.

## Repository (`repositories/`)

```ts
readSeasonClock(db, seasonId): Promise<{ status: string; currentWeek: number | null }>   // market/readSeasonClock.ts
carryHeldNews(tx, args: { completedSeasonId: string; completedCurrentWeek: number; nextSeasonId: string }): Promise<number>  // news/carryHeldNews.ts
```

## Not changed

`insertNews`, `selectNewsRows`, `selectPlayerNewsRows`, `selectTopNewsRows`,
`selectWeekHighlightRows`, `loadNewsPage`, `loadPlayerPage`, `generateWeekNews`, `planAiSignings`,
`validateOffer`, `interest` and the trade validation.
