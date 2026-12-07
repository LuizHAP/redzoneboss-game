# Data Model: Standings Players Tab

No table, column or migration changes. Everything below is a read shape. Paths are under `packages/`.

## Category rule (existing, extended)

`league/src/domains/playerPage/leaderCategories.ts` already holds, for each of the twelve `LeaderCategory`
keys (`LEADER_CATEGORIES` in `shared/src/types/playerPage.ts`):

| Field      | Meaning                                                          | Example (`fieldGoalsMade`) |
| ---------- | ---------------------------------------------------------------- | -------------------------- |
| `category` | the key, also the address value and the player page's `category` | `fieldGoalsMade`           |
| `column`   | the `player_stats` column, snake_case, from a fixed map          | `field_goals_made`         |
| `position` | when set, only that position is ever in the list                 | `K`                        |
| `tiebreak` | second sort column, descending, before the name                  | `field_goals_attempted`    |

Two additions, both derived from the same file so the page, the tab and the rank cannot drift:

- `leaderColumnOf(category): LeaderColumn`: the row above.
- `positionsOfLeaderCategory(category): string[]`: the positions that play the category, read from
  `BY_POSITION` (QB; RB, FB; WR, TE; the nine defenders; K; P). A category's **own positions** are these.

The stat read for the screen's key `interceptions` is the column `defensive_interceptions`; the screen's
`statKey` field disappears because a row now carries one `value`.

## Leader entry

One row of a category's list. Built by `readCategoryLeaders` (`league/src/services/statLeaders/types.ts`).

| Field         | Type           | Source                                 | Notes                                                    |
| ------------- | -------------- | -------------------------------------- | -------------------------------------------------------- |
| `playerId`    | string         | season roster                          | the row's key and the link target                        |
| `firstName`   | string         | season roster                          | the initials and the name                                |
| `lastName`    | string         | season roster                          |                                                          |
| `position`    | string         | season roster                          | shown in the sub line                                    |
| `teamId`      | string or null | season roster (`rosterOf` scope)       | null for a free agent; the row then shows no team        |
| `photoUrl`    | string or null | `players.photo_url`                    | requested resized by `playerPhotoUrl`                    |
| `gamesPlayed` | number         | `player_stats.games_played`            | 0 only on the added own row                              |
| `value`       | number         | the category's column                  | `coalesce(.., 0)`                                        |
| `rank`        | number or null | the row's position in the ordered list | 1-based, no shared ranks; null only on the added own row |

The sub line and the per game value are computed on screen (`gamesPlayed`, `value`); the per game value is
`(value / gamesPlayed).toFixed(1)`, `0.0` when `gamesPlayed` is 0.

## Leader team

One entry per team that appears in the list, keyed by team id, sent once: `{ city, name, abbreviation,
primaryColor, secondaryColor, logoUrl }` (`logoUrl` string or null). This is what `TeamMark` takes.

## Stat leaders (the read)

```text
StatLeaders = {
  category: LeaderCategory          // what the rows are of
  rows: LeaderEntry[]               // the whole list, in order
  teams: Record<string, LeaderTeam>
  ownPlayerId: string | null        // the coach's player of this category, in rows
}
```

The website's `StatLeadersRead` is this plus nothing; the page tab data is `leaders?: StatLeadersRead | null`
as today (`null` when the read finds no season).

### Membership and order (the rules the tests pin)

- A row is a season stat row (`player_stats` for the season) of a player on the season roster with
  `games_played >= 1` and either `value > 0` or the player's position among the category's own positions.
  For `fieldGoalsMade`, `extraPointsMade` and `puntYards` only K, K and P are ever eligible.
- Order: the stat descending, then `tiebreak` descending when the category has one, then last name, first
  name, player id. The same order as `getTopStatLeaders` and `leaderRankOf`.
- `rank` is the 1-based index in `rows`, so the same player has the same rank in the list and on the bar,
  and for any player with `value > 0` the same rank as the player page.
- The roster is the season's (`rosterOf(db, await rosterScopeOfSeason(db, seasonId))`), so a player's team in
  the list is the team he is on in the season's career.

### The coach's player (`ownPlayerId`)

1. The first row of `rows` whose `teamId` is the coach's team. Rows are ordered by value, so this is his
   team's highest-valued player in the category, with the list's tie-break deciding a tie. It does not depend
   on the order the database returns.
2. If there is none and the list has at least one row, the coach's team's best-rated active player at one of
   the category's own positions (rating descending, id), appended to the end of `rows` as
   `{ gamesPlayed: 0, value: 0, rank: null }` and named by `ownPlayerId`.
3. If his team has nobody at those positions, or the list is empty (no stats yet: the screen says there are
   no players and shows no bar), `ownPlayerId` is `null`.

## Pinned state (client only)

`outOfView: boolean | null` in `LeadersList`, from `useRowOutOfView`: `null` until the observer reports,
then true when the coach's row has no part inside the scrolling region minus one row at the bottom, false
otherwise. The bar shows only when it is `true`. It is never stored and resets with the list (the region
remounts on a category change, so the scroll is back at the top).

## Removed

`StatLeader` (the 28-field `PlayerSeasonStats` extension), `userTeamPlayer`, and the screen's `statKey`.
`findTeamPlayerLeaders` and its three sources (the first-row pick, `findLeaders` over the `players` table,
the per-stat-row roster query).
