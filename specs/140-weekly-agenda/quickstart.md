# Quickstart: This Week's Agenda on the Central

How to check RED-140 once it is built. Automated checks first, then the manual scenarios in the
Orca browser, so the owner can watch. Commands are literal and run from the worktree root,
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-140`.

## Before you start

1. The worktree has its own dependencies and env files. The env files are already there; when
   `node_modules` is missing, install:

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

## Automated checks

Targeted files while building (light on the machine):

```bash
yarn workspace @endzone/league run test src/services/career/hasFinishedCareerGame.test.ts
yarn workspace @endzone/website run test game/server/data/hub
yarn workspace @endzone/website run test game/components/hq/agendaCard
yarn workspace @endzone/website run test game/components/hq/hqPage
yarn workspace @endzone/website run test game/hooks/useFreshCentral
yarn workspace @endzone/website run test game/screens/dashboardScreen
yarn workspace @endzone/website run test lib/analytics
```

The snapshot of the existing dashboards changes on purpose (four new engagement charts). Update it
on that file only and read the diff:

```bash
yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u
git diff packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap
```

Expected diff: only the four entries `agenda_seen_and_followed`, `agenda_items_opened`,
`agenda_first_game_funnel` and `agenda_by_pending_count` added to the engagement list, after
`central_clicks_by_destination`. No other line changes.

Leftovers of the strip (expect no output):

```bash
grep -rn -e "buildDecisionRows" -e "DecisionsStrip" -e "Your decisions" packages/website --include="*.ts" --include="*.tsx"
```

Before the PR, once, the full gates:

```bash
yarn test:league
yarn test:website
yarn typecheck
yarn lint
yarn prettier --check .
```

## Manual scenarios in the Orca browser

Sign in at `http://localhost:3000/play/login` with the local account (`LOCAL_ACCOUNT_EMAIL`).
For phone checks, set the Orca browser's viewport to 360 × 640. For desktop, 1280 × 720.

### S1. A new account: item 0 first (US2, FR-006)

1. On the Central, open the admin tools and run "Reset Season" (it deletes the career: a new
   account for this check).
2. Open `http://localhost:3000/play/dashboard`.
   - Expected: at the top, a card "This week" with "2 pending". First "Play your first game" with
     the opponent, stadium and time and a Play link. Second "Press conference" with Answer. No "Week
     1 game" row. The week card is below the agenda.
3. At 360 × 640: both rows and the heading show with no scroll. At 1280 × 720 too.
4. Compare with the boards "Central · primeira partida (RED-140)" and "…, celular": sizes, dots,
   pill, spacing, order.

### S2. Press answered in place (US3, FR-012)

1. On the same Central, press Answer. The press block opens in the row.
2. Pick an answer.
   - Expected: at once, with no page reload, the row reads "Press conference answered · Its effect
     is on the Job page", the pill drops to "1 pending", and the effect panel shows.
3. Hide and Show: the effect stays, no answer buttons.

### S3. Item 0 resumes, then goes (US2, US3)

1. Press Play on "Play your first game". The live game opens. Play a few snaps and go back to the
   Central through the career bar.
   - Expected: "Play your first game" with "In progress · Q1 …" and Resume.
2. Resume and finish the game ("simulate the rest" is fine). Go back to the Central.
   - Expected: no game row. With nothing else pending, the card reads "Nothing pending. Advance the
     week." and "All clear", in the same place, above the week card (US4). Compare with "Central ·
     pauta vazia (RED-140)", desktop and phone.
3. Advance the week. On week 2's game day:
   - Expected: "Week 2 game" (not "Play your first game") first, and a press conference second if
     the game opened one.

### S4. Every type, the order and the cap (US1, FR-004, FR-010)

1. Open `http://localhost:3000/admin/careers/<careerId>` (the career id is in the admin's careers
   list) and fast-forward to week 6. Back on the Central, advance until "trade offers waiting"
   shows.
   - Expected order: "Week N game", "Press conference" (when one waits), "N trade offers waiting",
     then "Job: …" when the job is under pressure.
2. Press "Market" on the trade row: the Trades tab opens. Answer every offer. Press the browser's
   back button.
   - Expected: the Central shows a short placeholder, then the agenda with no trade row and no
     full reload (FR-013). Repeat through the career bar: the same.
3. Fast-forward to `superBowl`. On the Central: "N players to renew" with Renewals.
4. Fast-forward to `nextSeason`. On the Central while the draft is open: the draft row ("Draft: up
   next" or "you are on the clock"), no game row and no "Play your first game". If the roster is
   over the limit after the draft: "Roster at N" below the game row.
5. At 360 × 640 with five rows: every row is visible with no scroll (FR-010). Compare with "Central
   · pauta da semana, celular (RED-140)". At 1280 × 720, compare with "Central · pauta da semana
   (RED-140)".

### S5. Events (US6)

Open the browser's network panel, filter on the PostHog host (only when `NEXT_PUBLIC_POSTHOG_KEY` is
set locally; otherwise check with the unit tests).

1. Open the Central: one `agenda_shown` with `item_count`, `pending_count`, `top_item`, `first_game`
   and `week`.
2. Answer the press conference: no new `agenda_shown`.
3. Press an item: one `agenda_item_opened` with `item`, `position`, `item_count`. For the trade
   row, also `feature_used` with `central.trade_proposals`. For the game row, no `feature_used`.
4. Advance the week with the Central open: one more `agenda_shown` with the new week.

### S6. The demo league print (no real names)

1. `yarn db:demo-league`, reload the Central.
   - Expected: the game row names the opponent by its city, with no real nickname.
2. `yarn db:reset` brings the real league back; restart the site's dev server afterwards (ask the
   owner) and turn the game's flag on again.

## Record

For each scenario, note pass or fail with a screenshot at the size it names. The owner reads those
before the merge.
