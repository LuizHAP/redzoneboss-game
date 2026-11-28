# Quickstart: News for Trades, Signings and Renewals

How to check RED-114 once it is built. Automated checks first, then the manual scenarios in the Orca
browser, so the owner can watch. Commands are literal and run from the worktree root,
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-114`.

## Before you start

1. The worktree has its own dependencies and env files. When `node_modules` is missing:

   ```bash
   yarn install
   ```

2. The local Supabase is running (`yarn db:start`, once). The game's flag is on:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"
   ```

   (Use the `DATABASE_URL` from `.env.development.local` if its port differs.)

3. Never start a dev server. Find the one serving this worktree:

   ```bash
   lsof -iTCP -sTCP:LISTEN -n -P | grep node
   lsof -a -p <pid> -d cwd
   ```

   The scenarios below say `http://localhost:3000`. Use the worktree's port when it is not 3000.

4. No migration comes with this feature, so `yarn db:reset` is not needed.

## Automated checks

Targeted files while building:

```bash
yarn workspace @endzone/league run test src/domains/news/marketNews
yarn workspace @endzone/league run test src/services/market/marketNews.test.ts
yarn workspace @endzone/league run test src/services/trade/tradeNews.test.ts
yarn workspace @endzone/league run test src/services/offseason/runOffseasonNews.test.ts
yarn workspace @endzone/league run test src/services/news/marketNews.simulation.test.ts
yarn workspace @endzone/website run test game/lib/news
yarn workspace @endzone/website run test game/screens/newsScreen
yarn workspace @endzone/website run test game/screens/playerScreen
yarn workspace @endzone/website run test game/components/hq/weekRecap
```

The existing tests that call `runAiMarket` must stay green with the new argument:

```bash
yarn workspace @endzone/league run test src/services/market/market.test.ts
```

Leftovers (expect no output; `NEWS_TYPE_LABELS` and `NEWS_FILTER_LABELS` must both have `market`,
and nothing prints "Week 0"):

```bash
grep -rn "Week {item.week}\|Week {group.week}" packages/website/game --include="*.tsx" | grep -v test
```

Before the PR, once, the full gates:

```bash
yarn test:league
yarn test:website
yarn typecheck
yarn lint
yarn prettier --check .
```

## Reading the rows

Every scenario can be checked in the database as well as on the page:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select week, importance, title, team_ids, player_ids from league_news where type = 'market' order by week desc, importance desc"
```

## Manual scenarios in the Orca browser

Sign in at `http://localhost:3000/play/login` with the local account (`LOCAL_ACCOUNT_EMAIL`).
Use a new career, or the admin fast-forward (`/admin/careers/<id>`, RED-96) to reach a state. For
phone checks, set the Orca browser's viewport to 360 × 640. For desktop, 1280 × 720. Screenshot each
scenario beside the boards "News · mercado" and "News · mercado (phone)".

### S1. A trade makes news (US1, FR-002, FR-007, SC-003)

1. Play to week 2 (or fast-forward to it). Open `/play/market?tab=trades` and complete a trade with
   a team: one player each way, or two for one.
2. Open `/play/news`. Before the week closes, the trade is not listed.
3. Play the game and close the week. Open `/play/news`.

Expect: one Market card, both team logos, the "Your team" chip, a headline naming the best player
each side received, each name a link; the body lists every player with position and overall. Click a
name: the player's page opens with "In the news" listing the card. A trade proposal you declined
makes no card.

### S2. The Market filter (US4, FR-012)

On `/play/news`, the row reads All, Results, Performances, Records, Playoffs, Market. Choose Market:
only market cards, the chip shown as chosen, the address `?type=market`. With a career that has no
market news yet, "No news of this type yet." shows. Choose All: every type.

### S3. The AI's signings at a week close (US2, FR-003)

1. In a career in week 1 or 2, close the week.
2. Open `/play/news?type=market`.

Expect: signings of starters rated 84 or more only (a handful, never more than 6 in a week), each
naming player, position, team and years, the name a link. No depth signing; no "Your team" chip.
Cross-check with the SQL above.

### S4. The offseason: renewals, draft signings and the "Offseason" group (US2, US3, FR-009, FR-010)

1. As an admin-owned career, use the fast-forward to the end of a season, then start the next season
   (or start it from the Central).
2. Before week 1, open `/play/news`.

Expect: an "Offseason" group at the bottom of the page with at most 12 renewals (the highest rated
starters, each naming years) and at most 6 draft signings. A bench player whose contract ended, a
retiring player and a player who left are not there. Open one named player: his page shows the card
with "Offseason" where a week would show.

### S5. The coach's own moves after the final (FR-008, FR-009)

1. At the end of a season (status completed), agree a renewal for one of your starters rated 88 or
   more (`/play/renewals`), and sign a free agent rated 84 or more who would start for you.
2. Open `/play/news` now: neither card is listed.
3. Start the next season, then open `/play/news`.

Expect: both cards under "Offseason", with the "Your team" chip. The signing's row is in the new
season (`select s.year, n.week, n.title from league_news n join seasons s on s.id = n.season_id where
n.type = 'market'`) with week 0.

### S6. A phone-size check (SC-003)

At 360 × 640, S1's card and S4's group: no text cut outside its line, the headline links reachable
at 44 px (the card's links keep the existing size), the Market chip wraps with the others.

### S7. The previous release (FR-014)

Reading the rows with the previous release cannot be done in the browser here; the guard tests in
`newsScreen`, `playerScreen` and `weekRecap` cover it (render an item whose type the labels do not
know, no error). Record the result of those tests.

## Cleanup

Nothing to undo: the scenarios only play the local career. `yarn db:reset` brings the local league
back when the owner wants a clean one.
