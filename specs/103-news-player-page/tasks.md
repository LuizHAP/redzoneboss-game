# Tasks: A news story's player opens his page

**Input**: `specs/103-news-player-page/` (spec.md, plan.md)

**Tests**: required by the constitution (II); each is shown to fail without its change.

## Phase 1: Foundation

- [x] T001 Shared types `PlayerPage`, `PlayerLeaderRank`, `PlayerStatLine` in `packages/shared/src/types/playerPage.ts`; `NewsPlayer` and `HubNewsItem.players` in `types/news.ts`
- [x] T002 Leader categories per position group in `packages/league/src/domains/playerPage/leaderCategories.ts`, with a test

## Phase 2: User Story 2 - The player page (P1)

- [x] T003 [US2] `leaderRankOf` in `packages/league/src/repositories/stats/leaderRankOf.ts`; test: the rank and the leader match `getTopStatLeaders` for a player with stats, ties in name order, the count of players with the stat
- [x] T004 [US2] `loadPlayerPage` in `packages/league/src/services/playerPage/loadPlayerPage.ts`; test: identity and team from the career's roster, the stat line, the ranks of the position group, this season's news newest first, `null` for an unknown player, no ranks or stats for a player without stats
- [x] T005 [US2] `gamePaths.player`, `getPlayerPage`, `app/play/players/[playerId]/page.tsx` (not found for an unknown player)
- [x] T006 [US2] `playerStatBlocks` and `ordinal` in `packages/website/game/lib/players/`, with tests
- [x] T007 [US2] `PlayerScreen` and its components in `packages/website/game/screens/playerScreen/`; test: header, rank cards, stat blocks, news, the no-stats state

## Phase 3: User Story 1 - Open a player from a news story (P1)

- [x] T008 [US1] `loadNewsPage` reads the named players' names into `players`; test in the league
- [x] T009 [US1] `newsTitle` links the player's name in `newsCard`; test: a performance story links the name only, a result story has no link, a title without the name links whole

## Phase 4: Measurement

- [x] T010 `player_page_viewed` and `player.page` in the catalogs, sent once by `playerViewTracker`; chart `player_pages_by_source` on the engagement dashboard; tests

## Phase 5: Polish

- [ ] T011 Full suite, typecheck, lint, prettier; quickstart in the browser on the local stack; commit, push, PR `RED-103: Notícias: clicar no jogador abre os standings dele`, `yarn ci:local`
