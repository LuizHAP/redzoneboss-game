# Quickstart: Contract renewals

Run against the local Supabase only. Prerequisites: `yarn db:start`, `yarn db:reset`, the game flag on
(see CLAUDE.md), the site already running at `localhost:3000/play`.

## Automated

```bash
yarn workspace @endzone/league run test src/domains/renewal src/domains/market src/services/renewal src/services/offseason
yarn test:website
yarn test          # the full suite of every touched workspace
yarn typecheck && yarn lint && yarn prettier --check .
```

Expected: green. The tests cover SC-002 to SC-005 (never over the cap, the same answer for the same
state, every unrenewed player in the pool, the acceptance rules).

## By hand

1. Play a career to the end of the season (the admin fast forward at `/admin` gets there quickly, stop
   at the completed season). Expected: the Central shows the Renewals block with the count of ending
   contracts, and the career bar shows `Renewals`.
2. Open `/play/renewals`. Expected: the cap strip, the list of players whose contract ends with their
   asking contracts, the next season's cap space.
3. Offer a player his asked salary and years. Expected: accepted, the row shows `Renewed`, the cap
   space falls by the salary.
4. Offer another much less. Expected: refused with the interest level and the three factors; offer
   again closer to his ask: accepted.
5. Offer a salary above the cap space. Expected: refused with the amount missing, without asking the
   player. Release someone from the Roster: the space shown grows.
6. Press "Start the next season" with players left. Expected: the dialog names them; "Back to
   renewals" returns; confirm: the renewed players keep their new contract in the Roster, the others
   are gone from it and listed in the Market free agents tab.
7. The Central block and the tab are gone after the new season opens; the offer is refused as closed.
8. Admin fast forward through an offseason: the coach's team keeps all its players, as before.
   8b. Start a season with many players unrenewed (more than 7 below 46 active, or the only K): week 1
   is refused with what is missing; the Market shows the week 1 box, Recommended lists the free
   agents who fill the gaps with their badges, and the draft board's Recommended chip does the same.
   Sign or draft until the box is gone: week 1 plays.
9. Phone width (390px) on the Renewals page and the Central block, against the phone artboards.
10. PostHog: with `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; the tests read the three events with
    `serverEventsForTest`.
