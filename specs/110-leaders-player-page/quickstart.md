# Quickstart: League leaders open the player page

The links and the back link follow [contracts/playerPageLinks.md](contracts/playerPageLinks.md); the
look follows the RED-110 artboards (spec, Design source).

## Automated

```bash
yarn workspace @endzone/website exec vitest run game/components/standings/playerPerformance game/lib/players game/screens/playerScreen lib/analytics
yarn test:website
yarn workspace @endzone/website run typecheck
yarn lint
```

Expected: all pass.

## Manual (local stack, Orca browser)

Prerequisites: local Supabase up (`yarn db:start`), the dev server running, the game flag on, a
career with at least one played week.

1. Open `/play/standings?tab=players`. Every leader row shows a muted background on hover and, with
   Tab, a focus ring.
2. Pick "Rushing Yards" and click a row: that player's page opens; the address ends in
   `?from=standings&category=rushingYards`.
3. The back link reads "← League leaders"; clicking it returns to the Players tab on Rushing Yards.
4. Back on the tab, middle-click a row: it opens in a new tab and the Standings stay in the first.
5. If the "Your player" row shows, click it: it opens that player's page.
6. Open a player from `/play/news`: the back link still reads "← League news".
7. In the browser's network tab (PostHog capture), the views carry `source: standings` for steps 2
   and 5 and `source: news` for step 6.
