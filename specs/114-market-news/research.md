# Research: News for Trades, Signings and Renewals

Code read on 2026-11-28 in the worktree `.worktrees/red-114` (branch
`lpansarini/red-114-noticias-trocas-contratacoes-e-renovacoes`, `origin/main` `24f934d0` plus the
spec commit `23fc8d23`). Paths are under `packages/`. One measurement run was made on PGlite with the
real 2026 league (D2, D3); its script was a throwaway and is not in the tree.

**Measurement run.** A career on `team-kc`; for each of five offseasons: the season marked
completed, `runOffseason` (automatic renewals), `autoCompleteDraft`, then `runAiMarket` for weeks 1
to 22 of the new season, recording what `planAiSignings` returned and the players' ratings. It
stands for the real game's market, minus the games. The spec's own count (about 830 starters) held in
the first offseasons: 832, 807, 774.

The spec named five points for the plan (thresholds and cap, the capture point and week 0, idempotency,
the old release, `NewsTitle`). D1 to D8 settle them; D9 and D10 cover what the code forced besides.

---

## D1. Where a move is captured, and the week it carries

**Decision**: the news is written at the move, in the move's own transaction, by one `record*News`
service per kind, and every row carries the week of the move:

| Move                                                 | Written by                                                                        | Week                                             |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------ |
| Trade (coach's, or an AI proposal the coach accepts) | `applyTrade` (`services/trade/applyTrade.ts`), the one function both paths end in | `weekOfMove(context.seasonStatus, context.week)` |
| Signing, coach                                       | `makeOffer`, after `signPlayer`                                                   | `weekOfMove` of the season's clock               |
| Signing, AI, at a week close                         | `runAiMarket`, called by `runWeekMarket(seasonId, week)`                          | the closing week `week`                          |
| Signing, AI, at the draft                            | `runAiMarket`, called by `completeDraft`                                          | 0, in `draft.seasonId` (already the next season) |
| Renewal                                              | `runOffseason`, after the changes are applied and the next season is open         | 0, in the next season                            |

`weekOfMove(status, currentWeek)` is a pure function:

- `status === 'completed'` gives `currentWeek` itself (research D4: held);
- otherwise a `currentWeek` of 0, 1 or null gives **0**, and any later week gives `currentWeek`.

So the coach's moves while the stored week is 1 (the draft, the days before the first kickoff, and
the first week itself) are "Offseason", and from week 2 they carry the week being played and show when
it closes. An AI signing at the week-1 close carries 1, because `runWeekMarket` names the week it
closes.

**Rationale**:

- No signing log exists, and none is needed: `runAiMarket` has the plan in hand (`AiSigning[]`, the
  pool with positions and ratings, the teams' active ratings per position) and `makeOffer` has the
  target and the answer. Reading them where they are made is cheaper and exact; reconstructing them
  later from `career_players` is impossible (`signPlayers` overwrites the row and sets `isStarter`
  false).
- `applyTrade` is already the single place both coach paths end in (`proposeTrade`,
  `answerTradeProposal`), and it holds both rosters, named, in `TradeContext`. The AI's teams never
  trade with each other (`runWeekTrades` only proposes to the coach), so every trade is the coach's.
- Writing in the same transaction means a rolled-back move leaves no news and a committed one cannot
  lose it (SC-001).
- The News page already lists `week <= currentWeek - 1` (`loadNewsPage`, `loadPlayerPage`,
  `loadHubNews`), so an item of the week being played is invisible until the week closes without any
  new rule (FR-008).

**Owner to confirm**: the coach's moves of week 1 are "Offseason". The spec says a move "outside a
played week (after the season's last game, or before week 1 closes)" carries week 0, and the stored
week cannot tell "before the first kickoff" from "after it, in week 1" (both are `regular`,
`currentWeek` 1). Reading the spec literally, as above, avoids a new flag. The alternative is week 1
for a move after the first kickoff, which needs the draft's and the team game's state.

**Alternatives considered**:

- A new `market_moves` table, written at each move and read at the close: a migration, a delete
  path for careers, and a second source of truth for what `league_news` already says. Rejected.
- Deriving trades from `career_trades` at the close: `career_trades` has week and players but not
  the status of the season when the trade was made, and signings still need the log. Rejected.
- Writing news from a scan of `career_players` before and after the week close: loses the contract
  and the team a player was signed to when he moves again. Rejected.

## D2. Rating thresholds for a signing, and importance

**Decision**: constants in `domains/news/marketNews/marketNewsThresholds.ts`.

- **Weighted rating**: `marketRating(position, overall) = overall + 4` for a quarterback, the
  overall otherwise. Four points is one importance band (below), so a quarterback is "one step
  higher", as the spec asks, in relevance and in importance with one rule.
- **A signing is news** when all hold: it is an active-roster signing, `startsAtPosition(position,
overall, the team's active ratings at that position before him)` is true (the market's own rule,
  with `STARTERS_BY_POSITION`), and `marketRating >= 84`. The coach's `makeOffer` already computes
  the same `startsAtPosition` for `interest`; the AI's replay uses the same function on the plan's
  own state.
- **Importance** of any market item, from the highest `marketRating` among the players it moves:
  3 when `>= 92`, 2 when `>= 88`, otherwise 1.

**Rationale**: what the data says (measurement run; `n` is signings of the active roster):

| Offseason                                      | 1   | 2   | 3   | 4   | 5   |
| ---------------------------------------------- | --- | --- | --- | --- | --- |
| Median rating of the league's starters         | 82  | 83  | 83  | -   | -   |
| 90th percentile of starters                    | 87  | 89  | 90  | -   | -   |
| Starters rated 90 or more                      | 12  | 54  | 89  | 108 | 122 |
| AI signings at the draft (all)                 | 32  | 30  | 17  | 24  | 30  |
| ... rated 80 or more                           | 15  | 18  | 3   | 11  | 14  |
| ... rated 84 or more                           | 1   | 3   | 2   | 9   | 10  |
| Week 1 close, signings rated 84 or more        | 1   | 5   | 2   | 4   | 7   |
| Week 1 close, signings rated 80 or more        | 6   | 9   | 4   | 6   | 12  |
| Busiest later week (2 to 22), rated 84 or more | 0   | 0   | 2   | 2   | 7   |

- The free pool of a career is its cuts and its undrafted rookies, so the AI's signings are good
  players (median 78 to 84), and `planAiSignings` only signs a player who beats the team's weakest
  starter at his position (`bestFor`: `overall > bar`). Every active AI signing therefore "would
  start"; the starter test costs nothing for the AI and the rating threshold is what makes a signing
  relevant. A depth signing cannot happen in the AI's market; `startsAtPosition` stays in the rule
  because it is what the coach's offers need and what keeps the two paths one rule.
- At 80 the draft makes up to 18 items and a week 1 close up to 12: "dozens". At 84, 1 to 10 items
  at the draft and 1 to 7 at a week 1 close, and later weeks 0 to 7. The bands are fixed on the weighted
  rating, so a quarterback of 80 counts as 84.
- Ratings inflate across seasons in this simulation (starters at 90 or more, in the table), so a fixed threshold gets busier over the years; the cap in D3 holds the count, and the band test
  (D11) runs over four offseasons to see it.
- The importance bands put the top story at 92 (a rare rating: 12 to 122 starters of 800), and the bottom at the relevance floor. An item of
  importance 3 is also a "week highlight" in the recap, so it must stay rare.

**Alternatives considered**:

- Percentiles of the team's own position group: more faithful to "relevant" but needs the league's
  ratings at every write and moves with the roster. Rejected for a constant the owner can read and
  change.
- Thresholds per position group (QB 78, K/P 70): the league's ratings are not position-balanced in
  the real data and the owner only asked for the quarterback step. Rejected.
- Starter flag (`isStarter`): saved false by `signPlayer` and `signPlayers`; unusable (spec,
  Clarifications).

## D3. Renewal threshold, the cap per offseason, and a cap per signing write

**Decision**:

- **A renewal is news** when the player is a starter at the moment the offseason runs (`isStarter`),
  is not retiring, had `contractYears === 1`, stays on his team, and
  `marketRating(position, ratingAfter) >= 88`. The rating is the one the player carries into the new
  season (`ratingAfter`), the one the page will show.
- **Cap**: the 12 highest `marketRating`, ties by player id, `MAX_RENEWAL_NEWS = 12` per offseason.
- **Cap on signings per write**: `MAX_SIGNING_NEWS = 6` per `runAiMarket` call (a week close or the
  draft), the highest `marketRating` first. **Owner to confirm**: FR-003 reads "MUST make an item when
  it is relevant", and SC-002 asks for "a handful per week, never dozens". The measured worst
  case at 84 is 7 in a call, so the cap trims one item at most in the sample; it exists so the count
  stays bounded when the pool is richer (it grows with the ratings, D2). Without it, the
  band in SC-002 is a hope, not a rule; the game news already caps itself the same way
  (`MAX_NEWS_PER_WEEK`).

**Rationale** (renewed starters, by rating after the offseason; the starters' flag is what the
offseason sees, `OffseasonPlayer.isStarter`):

| Offseason              | 1   | 2   | 3   | 4   | 5   |
| ---------------------- | --- | --- | --- | --- | --- |
| Starters renewed (all) | 271 | 268 | 289 | -   | -   |
| ... rated 86 or more   | 34  | 81  | 90  | 101 | 70  |
| ... rated 88 or more   | 11  | 55  | 64  | 71  | 49  |
| ... rated 90 or more   | 6   | 26  | 35  | 48  | 33  |

- A renewal is the common case (a third of the starters renew every year), so the filter is the
  rating, and the count at 88 swings from 11 to 71: the cap, not the threshold, bounds it. 12 keeps the
  Offseason group readable beside 6 draft signings and the coach's own moves.
- The AI renews only its starters. `planExpiringReleases` frees its bench players whose contract
  ends (`!isStarter`), so the spec's finding "the AI renews every expiring contract" is wrong for
  the AI and right for the coach's team in `automatic` mode. The rule needs no extra guard: a
  starter is never in `planExpiringReleases`.
- In `decided` mode a coach's starter whose contract ends and has no agreed renewal is in `freed`
  and leaves; he is not news. A retiring player is not news.

**Alternatives considered**: no cap with a high threshold (90: 6 to 48, still unbounded as ratings
inflate); a percentile of the starters (moves with the league); one item per team ("Packers keep 3
starters"): breaks "players linked to their page" and the one-move-one-item rule.

## D4. Moves after the final and at the draft: how they reach next season's feed (FR-009)

**Decision**: no table and no migration; the existing visibility rule holds the item.

- The stored `current_week` of a season is the week to play. When a season completes it is
  `finalWeek + 1` (`SeasonManagementService.advanceWeek` sets `currentWeek + 1` before
  `closePlayoffRound` completes the season). The page shows `week <= currentWeek - 1`, so a row of
  that finished season with `week >= season.current_week` is never listed.
- A coach's move while the season is `completed` is written like any other, in that season, with
  `week = currentWeek` (D1). It is **held**: hidden by the rule that hides every item of an unclosed
  week, and invisible to every reader (`selectNewsRows`, `selectPlayerNewsRows`,
  `selectTopNewsRows` and `selectWeekHighlightRows` all bound the week; the highlights read one
  closed week).
- `runOffseason`, once the next season is open and only when it opened it (the existing
  `existing`-season guard returns before this code, so a second start moves nothing), runs
  `carryHeldMarketNews`: one `UPDATE` of the `market` rows of the finished season with
  `week >= current_week`, setting `season_id` to the new season, `week` to 0 and the
  `dedupe_key` to the new season's key (`regexp_replace` on the prefix, the subject kept).
- A move the AI makes at the draft is written straight into the next season at week 0
  (`completeDraft` already runs in it); a renewal too. Those need no hold.
- What the coach does in the next season before week 2 carries week 0 (D1) and shows at once.

**Rationale**: the spec's own words ("listed as soon as the season it belongs to is open") match
what the rule does; a held row is a normal row. The one fact the plan depends on, that a completed
season's stored week is past every closed week, is asserted by a test (`runOffseasonNews.test.ts`),
so a future change to the completion step fails loudly instead of leaking the row.

**Alternatives considered**:

- A `held_news` table (migration, RLS, a delete path in `deleteSeasonRows`, a second place to read):
  heavier for the same effect. Rejected.
- A sentinel `week` (such as 999): readers bound the week by `<=`, so it hides too, but it is an
  invented number the next reader has to know; `current_week` is the meaning that already exists.
- Deriving the trades from `career_trades` and writing them at `runOffseason`: does not cover the
  signings (no log). Rejected.
- Keeping the item in the finished season at week 0: it would show in the finished season's feed
  immediately, and the next season's would not have it. Contradicts FR-009.

## D5. Idempotency (FR-011, SC-005)

**Decision**: `insertNews` already writes with `onConflictDoNothing` on `dedupeKey`. Each market row's
key is `<seasonId>:<week>:market:<subject>` with a subject built from the move's own identity:

| Kind    | Subject                       |
| ------- | ----------------------------- |
| Trade   | `trade:<careerTrades.id>`     |
| Signing | `signing:<playerId>:<teamId>` |
| Renewal | `renewal:<playerId>`          |

A held row keeps its subject when carried (`<newSeasonId>:0:market:<subject>`).

**Rationale**: the trade row's id exists in both paths (`insertTrade` returns it; an AI proposal is
`proposalId`). A player can be signed, released and signed again by the same team in a week: the
second is the same subject and adds nothing, and that is the right count for a reader. A player
signed by A and then B has two keys, so "one item for each move" holds (spec edge case). The
renewal subject has no team because a player has one contract to renew per offseason.

Every write runs through the market's own transactions, so a retry of a request repeats the same
move at most once: `runOffseason` returns early for a season that already opened, `advanceSeasonWeek`
refuses a closed week, and `completeDraft` runs only for an open draft. The dedupe key is the second
line of defence, tested directly by writing the same items twice.

## D6. What is not news

- **Fillers.** `fillRequiredPositions` and `fillMinimumActive` sign through `signPlayers` without
  `runAiMarket`, so nothing records them; a test fills a roster and asserts no news.
- **Depth and practice squad signings.** `squad === 'practice_squad'` is never news, nor a signing
  that does not pass `startsAtPosition`.
- **Released players, the draft, waived players, declined or expired proposals**: out of scope in
  the spec; they have no write path.
- **A trade is always news**, whatever the ratings, because FR-002 says every completed trade. Only
  its importance follows the ratings.

## D7. The release running before the deploy (FR-014)

The previous release has no `market` in `NEWS_TYPES`. Every reader of the type, checked on this tree:

| Reader                                                        | How it uses the type                                                | With an unknown `market`                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- |
| `league/services/news/toHubNewsItem.ts`                       | `row.type as NewsType`                                              | a cast; no check, no throw                         |
| `league/services/playerPage/loadPlayerPage.ts`                | same cast                                                           | same                                               |
| `website/game/server/data/news/readNewsQuery.ts`              | `NEWS_TYPES.find(known => known === type) ?? null`                  | `?type=market` reads as `null`: the page shows All |
| `news/newsScreen/components/newsCard/newsCard.tsx`            | `NEWS_TYPE_LABELS[item.type]`                                       | `undefined`, which React renders as nothing        |
| `playerScreen/components/playerNews/playerNews.tsx`           | same                                                                | same                                               |
| `hq/weekRecap/components/recapHighlights/recapHighlights.tsx` | same                                                                | same                                               |
| `newsFilters.tsx`, `newsAddress.ts`, `eventProperties.ts`     | chips and address from `NEWS_TYPES`; a TypeScript union only        | no chip, no change                                 |
| `repositories/news/newsRows.ts`                               | `type` only in `inArray` (performance keys) and the optional filter | a `market` row is outside both                     |
| `groupNewsByWeek.ts`                                          | groups by the week number                                           | a week 0 group; "Week 0" printed                   |

Nothing throws; the old page shows a market row with an empty type label, and "Week 0" for a week 0
row. That is the whole effect, and it lasts the deploy. The sequence (`yarn ship`) merges, applies
migrations (none here) and publishes; both releases are only live together for in-flight requests.

The same tolerance is kept in the new release for the next unknown type: three new tests render a
`market`-like unknown type through the card, the player page and the recap and expect no throw and an
empty label. They are guards, not a change: they pass on the current code and fail if a lookup is
ever written as `NEWS_TYPE_LABELS[item.type].toUpperCase()`. The Polish revert check does that.

**Alternatives considered**: ship the reader tolerance a release before the writer: not needed, the
readers already tolerate; it would split one spec into two merges for nothing.

## D8. `NewsTitle` and several linked players (FR-007)

**Decision**: a pure `splitTitleByPlayers(title, players)` returns the headline as segments, text or
player. It looks for each player's full name in order, from the end of the previous match, so two
players with the same name each take their own occurrence; players whose name is not in the headline
are skipped (a trade's body names the rest). When none is found it returns the whole title as one
link to the first player, as today (`news` test "links the whole title when the name is no longer in
it"). `NewsTitle` renders the segments. A headline of one player gives the same output as today.

**Rationale**: `toHubNewsItem` builds `players` in `playerIds` order, so a trade writes
`playerIds = [bestOfSideOne, bestOfSideTwo, ...rest]`; the headline names the first two, the body
lists everyone, and only the headline links (FR-007: "the text MUST name the rest"). One function
works for one name (RED-103) and several (this spec).

**Alternatives considered**: link by markup in the title (`[[id|name]]`): stores markup in the row
and breaks the old release's plain title. Rejected.

## D9. The "Offseason" label (FR-010)

`weekLabel(week)` returns "Offseason" for 0 and `Week ${week}` otherwise, used where the three
screens print the week: the News page's group heading and its `aria-label` (`newsScreen.tsx`),
`newsCard.tsx` and `playerNews.tsx`. The readers that assume a week of 1 or more were checked
(spec Assumptions): the recap (`buildWeekRecap.isClosed` finds no completed game in week 0 and
returns null), `selectWeekHighlightRows` (an equality on a closed week), `groupNewsByWeek` (keys by
number; week 0 sorts last because the list is newest first) and `loadHubNews`. None breaks. The
"Offseason" group at the bottom of the page is the oldest content of the season, as it should be.

## D10. The text of a market item

Templates filled from real names and numbers, as the rest of the feed (spec Assumptions). They are
proposals until the boards "News · mercado" and "News · mercado (phone)" are read; every string is
in `contracts/marketNewsRows.md`. Rules held by the code, not by the boards:

- a headline contains the full name of every player it links, and at most two players (the best
  each side receives, by `marketRating`, ties by player id);
- the body of a trade lists every player received, by side, with position and overall;
- team names are the nickname in the headline and the full name in the body, as the game news does
  (`teamNickname`, `teamFullName`);
- the type label is "Market" and the filter label is "Market".

## D11. The band test (FR-013, SC-002)

`services/news/marketNews.simulation.test.ts` builds three careers (`team-kc`, `team-gb`, `team-sf`)
and runs four offseasons each with the real functions: `runOffseason`, `autoCompleteDraft` and
`runWeekMarket` for weeks 1 to 22. It reads the `market` rows and asserts:

- per closed week at most 6 signing items; per offseason at most 12 renewals and at most 6 draft
  signings, so at most 18 items of week 0 with no coach move;
- at least one renewal and one signing item in the whole sample, and at least one renewal in every
  offseason (the threshold is reachable);
- no key twice; every signing item names a player who is on that team, active, right after the call;
  every renewal item names a starter who is on that team with the years written; importance 3 items
  at most 18 per offseason;
- the sample takes about 30 s on PGlite (measured: five offseasons in 11 s).

Trades are not in the sample (the AI does not trade with itself); SC-001's "exactly one item per
completed trade" has its own test over coach trades and AI proposals (`tradeNews.test.ts`).

## D12. Migration, analytics, files not touched

- **Migration: none.** `league_news.type` is text, the check constraint is on importance only, and
  D4 needs no table.
- **Analytics: no new event, no dashboard change** (spec Measurement). `news_filtered` has
  `type: NewsType | 'all'`, so it takes `market` with the type set; `news_filters_by_type` breaks the
  property down already. A test asserts the event with `market`.
- **Not touched**: `generateWeekNews` and the game news rules, `planAiSignings`, `validateOffer`, the
  trade rules, the simulation and its seeds, `eventCatalog.ts`, the dashboards.
