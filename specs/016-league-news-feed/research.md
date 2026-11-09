# Research: League news feed

## What exists

- A week closes in `advanceSeasonWeek` (`packages/league/src/services/season/advanceSeasonWeek.ts`):
  it refuses to advance while a game of the week is not completed, finalizes the week's games, and
  runs the stage transition. Live games, background games and the fast-forward all go through it, so
  it is the one place where "a week was played" is true.
- `finalizeGame` records each game's score, the season records and the plays' stats; the plays of a
  game (`plays`) carry the player and the yards of each snap, which is where a game's player lines
  come from. `playerStats` holds season totals only.
- The Central's snapshot (`loadHubSnapshot`, `buildHubSnapshot`) is a server-built, typed object
  (`packages/shared/src/types/hub.ts`) that the Central renders; every block of the Central comes from
  it. The recap of a week (`buildWeekRecap`) is built from the same data.
- Game pages are Server Component pages under `packages/website/app/play/<name>/page.tsx`, each
  rendering a screen of `packages/website/game/screens/`; their addresses are in
  `game/navigation/gamePaths.ts`. Browser analytics go through `trackEvent`.
- Nothing injures a player (the status exists, nothing sets it), the market has no screen (RED-17), and
  coaches are not fired (RED-14): those events do not exist yet.

## Decisions

### 1. When news is made

- **Decision:** at the end of `advanceSeasonWeek`, inside its transaction, for the week it closed:
  `generateWeekNews(tx, seasonId, week)`. Never while a game is in progress.
- **Rationale:** every game of the week is final and the standings are current; both live and
  background games are covered; a failure rolls the week's advance back like the rest of it.
- **Alternatives rejected:** per game in `finalizeGame` (the standings and the week's other games are
  not final yet, so "widest margin of the week" and an upset cannot be told); a scheduled job
  (a second moving part, and the Central would show a week with no news for a while).

### 2. What makes news (the rules)

All rules are pure functions of the week's final games, the records before the week and the plays'
player lines, in `packages/league/src/domains/news/`:

- **Blowout** (result): a margin of 28 or more. Importance 2; 3 for the widest margin of the week when
  it is 35 or more.
- **Overtime win** (result): a game that went past the 4th quarter. Importance 2.
- **Upset** (result): a team with a win rate (before the week) at least 0.35 lower than its
  opponent's, with at least 4 games played each, wins. Importance 2; 3 when the gap is 0.5 or more.
- **Close finish** (result): a one-point game. Importance 1.
- **Performance**: a passer with 400 or more yards, a rusher with 150 or more, a receiver with 170 or
  more, or any player with 4 or more touchdowns in the game. Importance 2.
- **Record**: a performance that beats the season's best single-game number for that stat so far, with
  the thresholds above as the floor. Importance 3.
- **Playoff picture**: when the last week of the regular season closes, one item per division title
  and one for each conference's No. 1 seed. Importance 2; 3 for the No. 1 seeds. Mid-season clinch
  and elimination math is out of this release.
- **One item per fact**: a game that is a blowout and an upset makes one item with the higher
  importance; the number of items per week is capped at 12, highest importance first.
- The numbers are first values from the NFL's frequencies and are tuned like the calibration; the
  plan's tests hold the counts per season in a band.

### 3. Storage

- **Decision:** a table `league_news`: `id`, `season_id`, `week`, `type`, `importance` (1 to 3),
  `title`, `body`, `team_ids` jsonb, `player_ids` jsonb, `game_id` (nullable), `dedupe_key` (unique),
  `created_at`. `type` is text, not an enum, so a new type needs no migration.
- **Dedupe:** `dedupe_key` = `<seasonId>:<week>:<type>:<subject>`, inserted with `ON CONFLICT DO NOTHING`:
  generating a week twice adds nothing (FR-004, SC-005).
- **Old release:** a new table only; nothing the previous release reads changes (FR-013).
- **Text:** English templates filled with real names and numbers on the server; the title and body are
  stored as written, so a later name change leaves them (edge case).

### 4. Reading

- A repository reads news by season, newest week first then importance, filtered by type, with a
  cursor (`week`, `id`) for pages. The Central takes the first five by importance then recency,
  from the last played week and the one before.
- A career sees only the weeks it has played: news rows exist only for closed weeks, and a reader
  never asks past the career's current week.
- The Central's snapshot gains `news: HubNewsItem[]` and the page gets its own server read, with the
  type and the page in the address (`/play/news?type=result&page=2`).

### 5. Screens

Follow the artboards `HqNews` and `News` (and the phone versions) on the Design canvas:

- Central block: type, "Top story" chip for importance 3, "Your team" chip when the item involves the
  career's team, logos, headline, two lines of text, week or date, link to the page; empty state.
- Page: filter chips (All, Results, Performances, Records, Playoffs), week groups, three importance
  bars, "Show more", empty state of a filter. The page hangs off the HQ tab, with a "← HQ" link.

### 6. Measurement

`news_viewed` (`source`, `count`), `news_filtered` (`type`), `news_item_opened` (`type`,
`importance`) through `trackEvent`, a `news` entry in `featureCatalog.ts`, and a chart block on the
career dashboard. Each with a test; `catalogCoverage.test.ts` must stay green.

### 7. The recap (P3)

`buildWeekRecap` gains the week's importance 3 items, shown in the recap dialog above the results; a
week with none is unchanged.

## Found while building

- **Season bests without the plays**: the plays of other teams' games are deleted at each advance, so a
  later week cannot read an earlier week's player lines. Performance and record items carry their
  number in the dedupe key (`<seasonId>:<week>:<type>:<gameId>:<playerId>:<stat>:<value>`) and
  `seasonBestsBefore` reads the earlier weeks' keys. `generateWeekNews` therefore runs before
  `removeOtherGamesPlays`.
- **The playoff picture** fires when the season is `regular` and the closed week is the last one
  (week 17 of the 2026 schedule), from `StandingsCalculatorService`.
- **Touchdowns** in a "4 touchdowns" performance count rushing and receiving only, so the text stays
  true.
- **Performance thresholds look loose for this simulation**: a simulated week can make 6 performance
  items, and the cap of 12 can drop a one-point game. The thresholds are first values to tune like the
  calibration, from what the owner sees in play.
- **Records are easy early**: week 1 has no earlier best, so a 400-yard passer is a record; they get
  rarer as the season goes.
- **The date**: items say "Week N" because the data keeps the week, not a date.
- **Show more** is a server link to the next page; the page reads pages 1 to N and appends them.
- **Not covered by a test**: `app/play/news/page.tsx` as a whole; its parts are.
