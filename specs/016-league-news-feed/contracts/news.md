# Contract: league news

## Server

```ts
generateWeekNews(db, seasonId, week): Promise<{ written: number }>   // idempotent
listLeagueNews(db, { seasonId, throughWeek, type?, page, pageSize }): Promise<{ items, hasMore }>
loadHubSnapshot(...): HubSnapshot & { news: HubNewsItem[] }           // at most 5
buildNewsPage(...)                                                    // the page's data for a career
```

- `generateWeekNews` runs inside `advanceSeasonWeek`'s transaction for the week it closes. Calling it
  again for the same week writes nothing.
- `throughWeek` is the career's last played week, so a career never reads news of a week it has not
  played.

## Address

`/play/news` with optional `type` (`result`, `performance`, `record`, `playoffs`) and `page` (1 and up).
An unknown `type` shows all; a page past the end shows the last.

## Events (browser)

- `news_viewed`: `{ source: 'central' | 'menu', count: number }`, when the page opens.
- `news_filtered`: `{ type: NewsType | 'all' }`, when a chip is used.
- `news_item_opened`: `{ type: NewsType, importance: 1 | 2 | 3 }`, when a Central item is followed.

## Screens

The artboards `HqNews`, `News`, `HqNewsPhone` and `NewsPhone` of the Design canvas; the build matches
them at 1440 and 400 px.
