# Contract: The Coaching News Item and its Filter

One news item per firing, a row of `league_news` (spec FR-005 to FR-008). The type is plain text in
the table, so no migration.

## Shared type

`packages/shared/src/types/news.ts`:

```ts
export const NEWS_TYPES = ['result', 'performance', 'record', 'playoffs', 'coaching'] as const;
```

`NewsType` follows. `NEWS_TYPE_LABELS` gets `coaching: 'Coaching'` and `NEWS_FILTER_LABELS` gets
`coaching: 'Coaching'` in `packages/website/game/lib/news/newsTypeLabels.ts`; both are
`Record<NewsType, string>`, so the compiler lists any place that forgot it.

## The item

| Field        | AI team's firing                        | The player's own dismissal                             |
| ------------ | --------------------------------------- | ------------------------------------------------------ |
| `type`       | `coaching`                              | `coaching`                                             |
| `importance` | `2`                                     | `3`                                                    |
| `week`       | the week that closes the regular season | the week of the dismissal (mid-season or Black Monday) |
| `teamIds`    | `[teamId]`                              | `[career team id]`                                     |
| `playerIds`  | `[]`                                    | `[]`                                                   |
| `gameId`     | `null`                                  | `null`                                                 |
| `dedupeKey`  | `<seasonId>:<week>:coaching:<teamId>`   | same                                                   |

The player's item is `yours: true` on the Central and the news page: `toHubNewsItem` sets it from
`teamIds`. No coach is named in any item.

## Wording

`{Nickname}` is the team's name (`Panthers`), `{Full}` city and name (`Carolina Panthers`),
`{record}` `W-L` or `W-L-T` (`formatRecord`), `{goal}` the phrase of the goal:

| Goal        | Phrase                  |
| ----------- | ----------------------- |
| `contend`   | `contend for the title` |
| `playoffs`  | `make the playoffs`     |
| `above_500` | `finish above .500`     |
| `rebuild`   | `rebuild the roster`    |

Title, all cases: `{Nickname} fire their head coach`.

| Case                             | Body                                                                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| AI, reason `job_score`           | `{Full} finished {record}, short of the goal to {goal}. Trust in the head coach had run out across the building, and the team made a change.` |
| AI, reason `owner`               | `{Full} finished {record}, short of the goal to {goal}. The owner lost patience with the head coach and made a change.`                       |
| Player, Black Monday             | `{Full} finished {record}, short of the goal to {goal}. The head coach was let go on Black Monday.`                                           |
| Player, mid-season losing streak | `{Full} let the head coach go in week {week} at {record}, after a losing streak.`                                                             |

Tests assert the nickname, the record, the goal phrase (not for the streak case), the word `owner`
for the owner reason and the absence of any person's name, not the whole sentence.

## When it is written

| Situation                                                  | Result                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| The week that closes the regular season, n AI firings      | n items of importance 2, written after `recordWeekJob`, before the playoffs start |
| The same week closed again                                 | nothing (`dedupe_key` is unique; `insertNews` skips it)                           |
| The week already has the 12 items `buildWeekNews` allows   | the n items are still written: they do not pass through `buildWeekNews`           |
| The player is dismissed on that Black Monday or mid-season | one item of importance 3 for the career's team, and no AI item for it             |
| A season with no career                                    | nothing                                                                           |
| A season closed before this feature                        | nothing is written backwards                                                      |

## The news page filter

`/play/news?type=coaching` (`readNewsQuery` accepts any `NEWS_TYPES` value, so `coaching` works with
no change) lists only `coaching` items of the season through the current week, newest week first,
then importance. The chip "Coaching" is the last chip, drawn like the others; it is built from
`NEWS_TYPES` by `newsFilters.tsx`. A click sends the existing `news_filtered` event with
`type: 'coaching'`.
