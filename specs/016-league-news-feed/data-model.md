# Data Model: League news feed

## Table `league_news`

| Column       | Type                   | Notes                                                              |
| ------------ | ---------------------- | ------------------------------------------------------------------ |
| `id`         | `text` primary key     | a UUID                                                             |
| `season_id`  | `text` not null        | references `seasons`, on delete cascade                            |
| `week`       | `integer` not null     | the week the news is about                                         |
| `type`       | `text` not null        | `result`, `performance`, `record`, `playoffs`; more later, no enum |
| `importance` | `integer` not null     | 1 to 3, checked                                                    |
| `title`      | `text` not null        | the headline as written                                            |
| `body`       | `text` not null        | the text as written                                                |
| `team_ids`   | `jsonb` not null       | array of team ids the item is about (may be empty)                 |
| `player_ids` | `jsonb` not null       | array of player ids (may be empty)                                 |
| `game_id`    | `text`                 | the game that made it, when one did                                |
| `dedupe_key` | `text` unique not null | `<seasonId>:<week>:<type>:<subject>`                               |
| `created_at` | `text` not null        | `now()::text`                                                      |

Index on (`season_id`, `week` desc, `importance` desc). RLS on, with no policy for players: the
site's server reads it.

## Types (`packages/shared/src/types/news.ts`)

- `NewsType`: `'result' | 'performance' | 'record' | 'playoffs'`.
- `NewsImportance`: `1 | 2 | 3`.
- `NewsItem`: `{ id, week, type, importance, title, body, teamIds: string[], playerIds: string[] }`.
- `HubNewsItem` (the Central): a `NewsItem` plus `yours: boolean` and the `teams` to draw
  (`HubTeamSummary[]`).
- `NewsPage`: `{ items: HubNewsItem[]; page: number; hasMore: boolean; type: NewsType | null }`.

## State

A week's news is written once, when it closes, and never edited. A reset or a new season writes its
own rows under its own season id.
