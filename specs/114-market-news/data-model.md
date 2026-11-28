# Data Model: News for Trades, Signings and Renewals

No table, column, index or migration changes. A market item is a row of the existing `league_news`
(`packages/database/src/schema/leagueNews.ts`); what changes is what the league writes into it and
what the shared type and the labels accept.

## Shared type (`packages/shared/src/types/news.ts`)

```ts
export const NEWS_TYPES = ['result', 'performance', 'record', 'playoffs', 'market'] as const;
```

`NewsType`, `NewsItem`, `HubNewsItem` and `NewsPage` follow with no other change. The order of the
tuple is the order of the filter chips (after "All"): Results, Performances, Records, Playoffs,
Market. `NEWS_TYPE_LABELS` and `NEWS_FILTER_LABELS` (`game/lib/news/newsTypeLabels.ts`) are
`Record<NewsType, string>`, so TypeScript fails until both have `market`.

## The row of a market item

| Column       | Value for `market`                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `id`         | random UUID, as every row                                                                                                   |
| `season_id`  | the season the move belongs to (research D1, D4)                                                                            |
| `week`       | the week of the move: 0 = "Offseason", else the week of the move (research D1)                                              |
| `type`       | `'market'`                                                                                                                  |
| `importance` | 1 to 3, from the highest `marketRating` among the players the item moves (below)                                            |
| `title`      | the headline; contains the full name of each player it links                                                                |
| `body`       | the text; names every player the move involves                                                                              |
| `team_ids`   | trade: `[coachTeamId, otherTeamId]`; signing and renewal: `[teamId]`. The "Your team" mark reads from it                    |
| `player_ids` | trade: `[bestForCoach, bestForOther, ...rest]`; signing and renewal: `[playerId]`. The headline's links read from its order |
| `game_id`    | null                                                                                                                        |
| `dedupe_key` | `<seasonId>:<week>:market:<subject>` (below)                                                                                |

### Subjects of the dedupe key

| Kind    | Subject                       | Note                                                                      |
| ------- | ----------------------------- | ------------------------------------------------------------------------- |
| Trade   | `trade:<careerTrades.id>`     | the saved trade for a coach's trade, the accepted proposal's id otherwise |
| Signing | `signing:<playerId>:<teamId>` | a signing repeated by the same team in the week is one item               |
| Renewal | `renewal:<playerId>`          | one per player per offseason                                              |

## Pure types (`packages/league/src/domains/news/marketNews/types.ts`)

```ts
export interface MarketTeam {
  id: string;
  city: string;
  name: string; // the nickname
}

export interface MarketPlayerFact {
  playerId: string;
  name: string;
  position: string;
  overall: number;
}

export interface SigningMove {
  playerId: string;
  teamId: string;
  position: string;
  overall: number;
  years: number;
  squad: 'active' | 'practice_squad';
}

export interface TradeSide {
  teamId: string;
  received: MarketPlayerFact[]; // what this team receives
}

export interface RenewalMove {
  playerId: string;
  teamId: string;
  position: string;
  ratingAfter: number;
  years: number;
  isStarter: boolean;
  retires: boolean;
  contractYears: number; // the contract's years left before the offseason
}
```

## Thresholds (`marketNewsThresholds.ts`)

| Constant             | Value | Rule                                                                            |
| -------------------- | ----- | ------------------------------------------------------------------------------- |
| `QUARTERBACK_STEP`   | 4     | added to a quarterback's overall to make his `marketRating`                     |
| `SIGNING_MIN_RATING` | 84    | a signing that would start is news from this `marketRating`                     |
| `RENEWAL_MIN_RATING` | 88    | a renewed starter is news from this `marketRating`                              |
| `IMPORTANCE_2_FROM`  | 88    | importance 2 from this `marketRating`                                           |
| `IMPORTANCE_3_FROM`  | 92    | importance 3 from this `marketRating`                                           |
| `MAX_SIGNING_NEWS`   | 6     | signing items one write (a week close or the draft) makes, highest rating first |
| `MAX_RENEWAL_NEWS`   | 12    | renewal items one offseason makes, highest rating first, ties by player id      |

`marketRating(position, overall) = overall + (position === 'QB' ? QUARTERBACK_STEP : 0)`.
`marketImportance(rating) = rating >= 92 ? 3 : rating >= 88 ? 2 : 1`. The importance of an item is
`marketImportance` of the highest `marketRating` among the players it moves (a trade: all of them).

## The week of a move

`weekOfMove({ status, currentWeek })`:

| Season status         | Stored `currentWeek` | Week of the move                                  | Visible                                    |
| --------------------- | -------------------- | ------------------------------------------------- | ------------------------------------------ |
| `regular`             | null, 0 or 1         | 0                                                 | at once (`0 <= currentWeek - 1` at week 1) |
| `regular`, `playoffs` | 2 or more            | `currentWeek`                                     | when that week closes                      |
| `completed`           | final week + 1       | `currentWeek` (held; carried to week 0 next year) | when the next season opens, as week 0      |

An AI signing at a week close takes the closing week it is called with; at the draft, 0.

## Held rows and the carry

A held row is a `market` row of a `completed` season with `week >= season.current_week`. When
`runOffseason` opens the next season it runs, in the same transaction:

```sql
update league_news
set season_id = :nextSeasonId,
    week = 0,
    dedupe_key = regexp_replace(dedupe_key, '^[^:]*:[^:]*:', :nextSeasonId || ':0:')
where season_id = :completedSeasonId and type = 'market' and week >= :completedCurrentWeek
```

No other row changes. The old season keeps every row it listed.

## State: what a market item goes through

```text
made (coach, week W >= 2) ---> row at week W, hidden ---> week W closes ---> listed
made (coach, week 0/1)    ---> row at week 0 ---------------------------------> listed at once
made (AI, week close W)   ---> row at week W ---> the close moves the week on -> listed at once
made (AI, draft; renewal) ---> row at week 0, next season ----------------------> listed at once
made (coach, season completed) ---> row held in the old season ---> next season opens ---> row at week 0 of the new season
```

## Validation (what the writes guarantee, and tests assert)

- `type` is `'market'`; `importance` is 1 to 3 (the table's check holds).
- every id in `player_ids` and `team_ids` exists; the order of `player_ids` puts the players the
  headline names first.
- a title contains the full name of its first one (signing, renewal) or two (trade) players.
- no `market` row has `game_id`.
