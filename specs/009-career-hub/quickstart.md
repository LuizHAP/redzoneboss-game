# Quickstart: Career Bar and HQ

Validation steps that prove RED-9 end to end. Record pass or fail with evidence (command output,
screenshot or snapshot) for each step. Contracts: [hub-api.md](contracts/hub-api.md),
[career-ui.md](contracts/career-ui.md).

## Prerequisites

- The local Supabase is running (`yarn db:start`) and `.env.development.local` points at it.
- `yarn db:reset` has run. Then the user restarts their backend, because a reset invalidates the
  running backend's state. An agent never starts or restarts the servers.
- Exactly one stack serves the app: `lsof -iTCP:3001 -sTCP:LISTEN` shows one process. A second
  stack shares the database and loses the live game's in-memory state (memory "season audit").
- The user is signed in at `http://localhost:5173` and has picked a team. The steps use Green Bay
  (`team-gb`); use the picked team's id.
- SQL steps run against the local database only:
  `psql postgresql://postgres:postgres@127.0.0.1:54422/postgres`. They change the season, so the
  last step resets it.

## 1. Automated gates

```bash
yarn test
yarn typecheck
(cd packages/frontend && npx tsc --noEmit -p .)
yarn lint
yarn prettier --check .
yarn lint:arch
```

Expected: everything green. The new backend integration tests, among them the hub snapshot, the bye,
the current week and advance by week, run on PGlite with no Docker.

## 2. The snapshot API

```bash
curl -s localhost:3001/api/hub/team-gb | jq '.data | {season, record, state: .weekCard.state, weekGames: (.weekGames|length), division: [.division[].team.abbreviation]}'
curl -s localhost:3001/api/schedule/season/current | jq '.data.currentWeek'
curl -s localhost:3001/api/standings | jq '.data.standings.NFC.North | map({abbreviation, wins, losses, ties, pointsFor, pointsAgainst})'
curl -s -o /dev/null -w '%{http_code}\n' localhost:3001/api/hub/team-nope
```

Expected:

- `season.currentWeek` equals the schedule's `currentWeek`.
- `weekGames` is 16 in a full week.
- The division matches the Standings screen's NFC North card, in the same order, with the same
  W-L-T.
- The unknown team answers `404`.

## 3. Game day and Play (US1, US2, US4)

1. Open `/dashboard`.

   Expected:
   - the career bar shows the team mark, "Green Bay Packers" and "Week 1 · 2026 Regular Season ·
     0-0-0", with the HQ tab active;
   - the week's game card is in game day: opponent, vs or @, both records and both strengths;
   - the seven blocks are filled.

2. Compare HQ with Schedule and Standings for the same week: records, division order, scores and
   the next five games (SC-004).
3. Click Roster, Schedule and Standings in the bar, then HQ again. Expected: each screen opens, the
   bar keeps the same team, week and record, and the active tab follows (SC-005).
4. Open `/game/<id>`, `/franchise`, `/profile`, `/help`, `/about` and `/login`. Expected: no career
   bar.
5. On HQ, press Play. Expected: `/game/<the card's game id>` opens (SC-001).

## 4. In progress and Resume (US1)

1. In the live game, start it, let a few plays run, then go back to HQ through the bar.
2. Expected: the card shows Resume and the game marked Live.
3. Press Resume. Expected: the same game opens. As decided in research R12, the live game restarts
   it from the kickoff, as it does today. Record what happens.

## 5. Week done after a game, then advance (US3)

1. In the live game, use "Sim to End" and do not press "Continue to Next Week". Go to HQ through the
   bar.
2. Expected: the card shows the result ("W 27-20 vs NO"), the next opponent and "Advance to week 2".
3. Press Advance, then press it again at once.

   Expected:
   - the progress text runs ("Simulating remaining games (i/n)...", then "Advancing to next
     week...");
   - the second press does nothing;
   - HQ then shows week 2 in game day.

4. Check the stored week:

   ```sql
   select current_week from seasons order by year desc limit 1;
   ```

   Expected: `2`, not `3`.

## 6. Bye week (US3, SC-002)

Today's generator gives no team a bye in a week with other games (research R5). Create one by moving
Green Bay's game of the current week to the empty week 17:

```sql
with s as (select id from seasons order by year desc limit 1),
     w as (select min(week) as week from games, s where games.season_id = s.id and status <> 'completed')
update games set week = 17
from s, w
where games.season_id = s.id and games.week = w.week
  and (home_team_id = 'team-gb' or away_team_id = 'team-gb');
```

1. Reload HQ. Expected: the card shows "Bye week", the next opponent and "Advance to week N+1".
2. Press Advance. Expected: the 15 other games of the week are played, then HQ shows week N+1 with
   that week's game.

## 7. Advance failure (US3, FR-012)

1. Reach a week done state again (step 5 or 6).
2. In DevTools, block the request URL `*/api/schedule/advance-week`, then press Advance.
3. Expected: "The week did not advance." with a reason and "Try again". The other blocks and the bar
   still work.
4. Unblock the URL and press Try again. Expected: HQ moves to the next week.

## 8. Page states (US5)

1. **Error**: block `*/api/hub/*` in DevTools and reload HQ. Expected: "Couldn't load your HQ. Check
   that the server is running." and "Try again". Unblock, press Try again, and HQ loads. The backend
   is never stopped for this step.
2. **No games**: mark every game of the season final on the local database. This includes the game
   step 6 moved to week 17:

   ```sql
   update games set status = 'completed'
   where season_id = (select id from seasons order by year desc limit 1);
   ```

   Reload HQ. Expected: the card says there are no games left, with a link to Schedule. The bar's
   week is the last game's week + 1 (17, or 18 after step 6), still "Regular Season".

3. **No season**: covered by the HQ page test. In the browser, a DevTools response override of
   `/api/hub/team-gb` with `"season": null` shows "No active season" and Start season. Do not
   press Start season under the override.
4. **No team**: Change Team in the development tools, then open `/dashboard` directly. Expected: a
   redirect to `/franchise`.
5. **Development tools**: Change Team and Reset Season appear apart from the career content and
   behave as before. Reset Season keeps its confirmation.

## 9. Narrow screen (FR-024, SC-006)

1. Set the viewport to 400 px wide and open HQ.
2. Expected:
   - one column in this order: week's game card, division table, team card, around the league,
     recent results, calendar, roster pulse;
   - the bar's tabs scroll inside the bar;
   - `document.documentElement.scrollWidth <= 400`.

## 10. Old dashboard removed (FR-025)

```bash
test ! -d packages/frontend/src/components/dashboard && echo removed
test ! -d packages/frontend/src/hooks/useSalaryCap && echo removed
rtk proxy grep -rn "contextualTooltip\|useSalaryCap\|components/dashboard/" packages/frontend/src eslint-legacy-debt.json
```

Expected: two `removed` lines and no grep match.

## 11. Visual pass (after research R13 is settled)

Screenshot HQ at 1440 px and 400 px in each card state, next to the approved design, and list every
difference as intended (with the reason) or fixed.

## 12. Restore the local season

```bash
yarn db:reset
```

Then the user restarts their backend.
