# Quickstart: Player trades

Run against the local Supabase only. Prerequisites: `yarn db:start`, `yarn db:reset`, the game flag on
(see CLAUDE.md), the site already running at `localhost:3000/play`, a career started.

## Automated

```bash
yarn workspace @endzone/league run test src/domains/trade src/services/trade src/services/season
yarn test:website
yarn test          # the full suite of every touched workspace
yarn typecheck && yarn lint && yarn prettier --check .
```

Expected: green. The tests cover SC-002 to SC-005 (never over the cap or the roster limits, the same
answer for the same state, players on their new team with the same contract and no empty starter
slot, tests that fail when a value weight, the cap check, a roster limit or the deadline changes).

## By hand

1. Open the Market, tab Trades, in the offseason or week 1. Expected: the deadline strip ("end of week
   9"), the team select on the first other team, both rosters with checkboxes, the "After the trade"
   table at zero change, Send disabled.
2. Pick the Saints, check one of your players and one of theirs. Expected: both teams' payroll, cap
   space and active count change in the table as you check.
3. Offer a clearly better player for a worse one at a position the other team needs. Expected:
   accepted; the Roster shows the received player and not the given one, with the same contracts;
   the depth chart has a starter at the position that lost one; the Saints' roster shows the reverse.
4. Offer a worse player for a better one. Expected: refused as far; nothing moved. Close the gap a
   little: refused as close. Send the same trade again: the same answer.
5. Build a trade that takes a team over the cap. Expected: the banner names the team and the amount
   before sending, Send is disabled; forcing the action (test) returns `over_cap` with `missing`.
6. Give away enough players to fall under 46 active, or your only K. Expected: refused naming what
   your team would lack.
7. Advance weeks with the admin fast forward (stop before week 9). Expected: after some weeks the
   Central shows "Trade offers" with the count, the Trades tab lists them with Accept trade and
   Decline; accept one: the players move; decline another: it is gone; a proposal left alone is gone
   after the next week.
8. Advance past week 9. Expected: the strip says trades are closed until the season ends, Send and
   Accept are disabled, the waiting proposals are gone, the action returns `window_closed`. In the
   completed season trades open again.
9. Start a game and, while it runs, send a trade from another tab. Expected: `game_in_progress`.
10. Phone width (390px) on the Trades tab and the Central block, against the phone artboards; light
    and dark themes against `Market · Trades`.
11. PostHog: with `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; the tests read `trade_proposed` and
    `trade_proposal_answered` with `serverEventsForTest`.
