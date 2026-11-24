# Implementation Plan: A news story's player opens his page

**Branch**: `lpansarini/red-103-noticias-clicar-no-jogador-abre-os` | **Date**: 2026-11-23 | **Spec**:
[spec.md](spec.md)

## Summary

A new game page, `/play/players/[playerId]`, reads one player of the career's current season from
the league: who he is on the career's roster, his season stat line, his rank in each leader
category of his position group, and this season's news about him. The news page passes each
performance and record story's player (id and name) to its card, which links the name.

## Technical Context

TypeScript, Next.js App Router (Server Component page), Drizzle over Postgres (PGlite in tests),
Vitest and Testing Library. No migration: the news rows already hold `playerIds`, and every stat
the page shows is in `player_stats`.

## Constitution Check

- I: FR-001 to FR-008 map to the tasks; the artboards were approved on 2026-11-23.
- II: the rank, the page read, the news link and the screen each have tests that fail without them.
- III: one unit per file; services under 150 lines, components under 200.
- IV: the server decides; the page only shows what the league read.
- V: no migration.
- VI: `player_page_viewed` and the `player.page` feature, with a chart on the engagement dashboard.

No violation.

## Design

### League (`packages/league`)

- `domains/playerPage/leaderCategories.ts`: the leader categories of each position group, each
  with its `player_stats` column and, for kickers and punters, the position the leaders view filters
  on. QB: passing yards and touchdowns. RB, FB: rushing and receiving yards and touchdowns. WR, TE:
  receiving yards and touchdowns. Defense: tackles, sacks, interceptions. K: field goals and extra
  points. P: punt yards. Offensive line and long snapper: none.
- `repositories/stats/leaderRankOf.ts`: one query per category with window functions over the
  career's roster left-joined to the season's stats, in the leaders view's order (the stat
  descending, then last name, first name, id; field goals also by attempts): the player's row
  number, how many players have the stat, and the first row's name and value.
- `services/playerPage/loadPlayerPage.ts`: the season, the roster row and its team, the stat line,
  the ranks and the news (`league_news.player_ids @> [id]`, through the last played week, newest
  first). `null` for a player not on the career's roster.
- `services/news/loadNewsPage.ts`: also reads the names of the players its items name and passes
  them to `toHubNewsItem`, which sets `players` on the item.

### Shared (`packages/shared`)

- `types/playerPage.ts`: `PlayerPage`, `PlayerLeaderRank`, `PlayerStatLine`.
- `types/news.ts`: `NewsPlayer` and the optional `players` of `HubNewsItem`.

### Website (`packages/website`)

- `gamePaths.player(id, from?)`; `app/play/players/[playerId]/page.tsx` with `requireTeamPlayer`,
  `CareerHub` and `notFound()`.
- `game/server/data/players/getPlayerPage.ts`.
- `game/screens/playerScreen/`: the header (with `PlayerPhoto`), the rank cards, the stat blocks
  and the news list, as the artboards draw them; `game/lib/players/playerStatBlocks.ts` builds the
  headline and blocks of each position group; `ordinal.ts`.
- `newsCard` draws its title through `newsTitle`, which links the player's name (or the whole title
  when the name is not in it) to `gamePaths.player(id, 'news')`.
- Analytics: `player_page_viewed { source: 'news' | 'direct', position }`, feature `player.page`,
  chart `player_pages_by_source` on the engagement dashboard.

## Project Structure

```text
specs/103-news-player-page/{spec.md,plan.md,tasks.md,checklists/requirements.md}
packages/shared/src/types/{playerPage.ts,news.ts}
packages/league/src/domains/playerPage/leaderCategories.ts
packages/league/src/repositories/stats/leaderRankOf.ts
packages/league/src/services/playerPage/loadPlayerPage.ts
packages/league/src/services/news/{loadNewsPage.ts,toHubNewsItem.ts}
packages/website/app/play/players/[playerId]/page.tsx
packages/website/game/navigation/gamePaths.ts
packages/website/game/server/data/players/getPlayerPage.ts
packages/website/game/screens/playerScreen/
packages/website/game/lib/players/
packages/website/game/screens/newsScreen/components/newsCard/
packages/website/lib/analytics/{eventCatalog.ts,eventProperties.ts,featureCatalog.ts,dashboards/engagementDashboard.ts}
```
