# Quickstart: Admin fast-forwards a career through real weeks

## Automated

```bash
yarn workspace @endzone/league run test src/services/fastForward
yarn workspace @endzone/website run test admin/server/actions/careers game/server/actions/playerAction admin/screens/careerFastForwardScreen
yarn test
yarn typecheck && yarn lint
```

Expected: green, including the measured step times printed by the league test (each well under
100 s).

## Manual, on the local stack

Prerequisites: local Supabase up, `yarn db:reset` done (the local account is an admin), the game
flag on, the owner's `yarn dev` running.

1. As the local account, start a career in `/play/franchise`.
2. Open `/admin/careers`: the career is listed with the admin badge. Open it.
3. Target "after week 3", start. Expect three weeks listed one by one with the team's results.
4. While a run to "end of the regular season" runs, open `/play/dashboard` in another tab: the
   waiting screen shows; any action there is refused. When it ends, the Central shows the Wild Card
   week with playoffs seeded.
5. Run to "start of the next season": the Central shows week 1 of the next year.
6. Open a played game's box score and play-by-play: they are complete.
7. Start a run and close the admin tab; after 3 minutes the owner's Central works again.
8. Start a run on another account's career (sign up a second account): confirmation with the owner's
   username is required.
9. In PostHog's event list (or `serverEventsForTest` in tests), each run left one
   `admin_career_fast_forwarded` with its outcome.
