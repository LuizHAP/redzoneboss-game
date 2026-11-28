# Contract: Market News Rows

What the league writes into `league_news` for a move. The page and the player page read these rows
with no new query. The strings follow the boards (_board_); they were proposals until the boards "News · mercado"
(`NewsMarket`) and "News · mercado (phone)" on the "Redzone Boss Admin" canvas, page "Carreira", are
read; the first build task compares them and changes the templates here, never the rules. English,
like the rest of the feed.

## Trade (FR-002, FR-007)

One row for each completed trade: the coach's, or an AI proposal the coach accepted. A declined, a
refused or an expired proposal writes nothing.

- `team_ids`: `[coachTeamId, otherTeamId]`.
- `player_ids`: `[X, Y, ...rest]`, where X is the player the coach's team receives with the highest
  `marketRating` (ties by player id), Y the same for the other team, and `rest` every other player
  moved, in the order received by the coach then by the other team.
- `importance`: `marketImportance` of the highest `marketRating` among all players moved.
- `week`: `weekOfMove`.
- Title _(board "News · mercado")_: `{coachNickname} and {otherNickname} swap stars: {coachCity} gets {X}, {otherCity} gets {Y}`
  - e.g. `Chiefs and Packers swap stars: Kansas City gets Marcus Hill, Green Bay gets Dan Lowe`
- Body _(proposal)_: `{coachFullName} receive {list}. {otherFullName} receive {list}.`
  - `{list}`: each player as `{name} ({position}, {overall})`, in `player_ids` order for that side,
    joined by a comma and the last by the word "and".
  - e.g. `Kansas City Chiefs receive Marcus Hill (WR, 84) and Tom Roe (CB, 79). Green Bay Packers receive Dan Lowe (QB, 82).`
- A trade with one player on each side names both and has a body that repeats them with position
  and overall.

## Signing (FR-003)

One row for a free agent signing that is relevant: an active-roster signing, `startsAtPosition` true,
`marketRating >= 84`. A practice squad signing, a depth signing and the roster fillers of the draft
(`fillRequiredPositions`, `fillMinimumActive`) write nothing. An AI write keeps at most 6 rows, the
highest `marketRating` first.

- `team_ids`: `[teamId]`. `player_ids`: `[playerId]`.
- Title _(board)_: `{nickname} sign free agent {name}`
  - e.g. `Giants sign free agent Tee Higgins`
- Body _(board)_: `{position}, {overall} OVR, signed for {years} {year|years}.`
  - e.g. `WR, 84 OVR, signed for 4 years.`
- A coach's signing reads the same and carries the "Your team" mark (the page adds it from
  `team_ids`).

## Renewal (FR-004)

One row for a starter whose contract ended and was renewed when the next season opened: `isStarter`,
not retiring, `contractYears` was 1, on his team after the offseason, `marketRating(ratingAfter) >=
88`. At most 12 rows an offseason, highest first. A bench player, a player who left for free agency
(the coach's starter with no agreed renewal) and a retiring player write nothing.

- `week`: 0, in the next season. `team_ids`: `[teamId]`. `player_ids`: `[playerId]`.
- Title _(board)_: `{nickname} re-sign {name}`
  - e.g. `Steelers re-sign T.J. Watt`
- Body _(board)_: `{position}, {ratingAfter} OVR, renewed for {years} more {year|years}.`
  - e.g. `OLB, 92 OVR, renewed for 4 more years.`

## Importance

`marketImportance(marketRating)`: 3 from 92, 2 from 88, otherwise 1, over the highest
`marketRating` among the players the item moves; `marketRating` is the overall, plus 4 for a
quarterback.

## Held items

A coach's move while the season is `completed` is written in that season with
`week = season.current_week` and is not listed there. When the next season opens, the row moves to
it with `week = 0` and the dedupe key of the new season. See `data-model.md`.

## Compatibility with the previous release (FR-014)

The previous release reads a `market` row without failing: `NEWS_TYPE_LABELS[item.type]` is
`undefined` and renders as nothing, `readNewsQuery` maps `?type=market` to All, the rest casts. See
research D7 for every reader.
