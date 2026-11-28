# Contract: The News Page with Market News

The interface the feature exposes to the player. Design source: boards "News · mercado"
(`NewsMarket`) and "News · mercado (phone)" on the "Redzone Boss Admin" canvas, page "Carreira",
with `News`, `NewsPhone` and `News · jogador como link (RED-103)`. Paths are under
`packages/website/` and `packages/shared/`.

## Address

`/play/news?type=market` (and `&page=n`). `newsAddress({ type: 'market' })` builds it;
`readNewsQuery` accepts `market` because it reads `NEWS_TYPES`. Any other value reads as All.

## Filter row (FR-012)

`NewsFilters` renders from `NEWS_TYPES`, so the row reads: All, Results, Performances, Records,
Playoffs, Market. The Market chip is drawn like the others and sends
`trackEvent('news_filtered', { type: 'market' })` on click. `aria-current="page"` marks it while
chosen.

| Where                                  | Copy                                                         |
| -------------------------------------- | ------------------------------------------------------------ |
| `NEWS_FILTER_LABELS.market`            | `Market`                                                     |
| `NEWS_TYPE_LABELS.market` (card label) | `Market`                                                     |
| Empty state with Market chosen         | `No news of this type yet.` (the existing text for a filter) |

## Week label (FR-010)

`weekLabel(week)` (`game/lib/news/weekLabel.ts`): `0` gives `Offseason`, any other number
`Week {n}`. Used by:

| Where                                           | Before     | After          |
| ----------------------------------------------- | ---------- | -------------- |
| News page group `<h2>` and its `aria-label`     | `Week {n}` | `weekLabel(n)` |
| `NewsCard`, the week at the card's right        | `Week {n}` | `weekLabel(n)` |
| `PlayerNews` ("In the news" on the player page) | `Week {n}` | `weekLabel(n)` |

The Offseason group is the last one of the page (newest first). The recap shows no week 0 item (a
week 0 has no closed game, so no recap).

## Headline links (FR-007, SC-003)

`NewsTitle({ title, players })` links every player of `players` whose full name is in `title`, each
to `gamePaths.player(id, 'news')`; the rest of the title is text. Players are the item's
`playerIds`, in order, with their names; a name that is not in the title (a trade's other players)
is not linked there. When no name is in the title, the whole title is one link to the first player
(unchanged from RED-103). A title with one player renders as today.

`splitTitleByPlayers(title, players): Segment[]` is the pure part:

```ts
type Segment = { kind: 'text'; text: string } | { kind: 'player'; text: string; playerId: string };
```

Names are searched in order from the end of the previous match, so two players with the same name
each get their own occurrence.

## Card

A market card is a card like the others: team logos (both teams for a trade), the type label
"Market", the "Your team" chip when `yours`, the headline, the body, the week label, the importance
bars. No new component.

## Event

`news_filtered` `{ type: 'market' }`: no new property, no new event. Charted by
`news_filters_by_type` (engagement dashboard) with no change.

## Previous release

A `market` row opened in the previous release shows with an empty type label (and "Week 0" for a
week 0 item) and breaks nothing. See research D7.
