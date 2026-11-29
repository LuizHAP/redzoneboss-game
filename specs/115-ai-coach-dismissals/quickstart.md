# Quickstart: AI Teams Fire Their Coaches

How to check RED-115 once it is built. Automated checks first, then the manual scenarios in the Orca
browser, so the owner can watch. Commands are literal and run from the worktree root,
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-115`.

## Before you start

1. The worktree has its own dependencies and env files. When `node_modules` is missing, install:

   ```bash
   yarn install
   ```

2. The local Supabase is running (`yarn db:start`, once) and carries the new migration:

   ```bash
   yarn db:reset
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"
   ```

   (Use the `DATABASE_URL` from `.env.development.local` if its port differs. `yarn db:reset` turns the
   flag off again, so run the second command after every reset.)

3. Never start a dev server. Find the one serving this worktree:

   ```bash
   lsof -iTCP -sTCP:LISTEN -n -P | grep node
   lsof -a -p <pid> -d cwd
   ```

   The scenarios below say `http://localhost:3000`. Use the worktree's port when it is not 3000.

## Automated checks

Targeted files while building (light on the machine):

```bash
yarn workspace @endzone/database run test src/schema/coachFirings.test.ts src/schema/careerEmployedOffers.test.ts
yarn workspace @endzone/league run test src/domains/job
yarn workspace @endzone/league run test src/domains/news/rules/coaching
yarn workspace @endzone/league run test src/services/job
yarn workspace @endzone/league run test src/services/season/advanceSeasonWeek.test.ts
yarn workspace @endzone/league run test src/services/offseason/runOffseason.test.ts
yarn workspace @endzone/league run test src/services/career/deleteCareers.test.ts
yarn workspace @endzone/website run test game/server/actions
yarn workspace @endzone/website run test game/server/data/hub
yarn workspace @endzone/website run test game/components/hq
yarn workspace @endzone/website run test game/screens/jobOfferScreen game/screens/newsScreen game/screens/dashboardScreen
yarn workspace @endzone/website run test app/play/job-offer
yarn workspace @endzone/website run test lib/analytics
```

The simulation test (about a minute; it plays a whole season) is the band of SC-001:

```bash
yarn workspace @endzone/league run test src/services/job/leagueCoaches/aiFirings.simulation.test.ts
```

The migration checks:

```bash
yarn db:generate
git status --short supabase
yarn workspace @endzone/tools run db:check-migrations
```

Expected: `yarn db:generate` writes nothing after the migration was committed (the schema matches its
migrations), and the rules check passes: one new file, newer than `main`'s newest, only `CREATE TABLE`
and `CREATE INDEX` statements.

The snapshot of the existing dashboards changes on purpose (three new engagement charts). Update it on
that file only and read the diff:

```bash
yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u
git diff packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap
```

Expected diff: only the entries `league_coaches_fired_per_season`, `employed_offers_by_answer` and
`employed_offers_taken_by_rank_gap` added to the engagement list. No other line changes.

Before the PR, once, the full gates:

```bash
yarn test:league
yarn test:website
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
```

## Manual scenarios in the Orca browser

Sign in at `http://localhost:3000/play/login` with the local account (`LOCAL_ACCOUNT_EMAIL`; it is an
admin after `yarn db:reset`). For phone checks, set the Orca browser's viewport to 400 × 800. For
desktop, 1440 × 900. Compare each screen with the canvas boards `HqJobOffer`, `HqJobOfferPhone`,
`JobOffer` and `JobOfferPhone` (page "Carreira" of
https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz).

### Setup shared by the scenarios

1. Pick a team at `/play/franchise` (any), then open `http://localhost:3000/admin/careers`, open the
   career and use "Avançar" with "Parar em": "Até fechar a semana" 17 ("da temporada regular"). The run
   plays the player's games and closes week 17.
2. To make the player's job Stable or better on the closing week (scenarios S3 to S6), raise the last
   recorded trust before week 18 closes:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update career_job_standings set owner = 80, fans = 80, locker_room = 80, job_score = 80 where id = (select id from career_job_standings order by week desc limit 1)"
   ```

   To make him dismissed on Black Monday instead (S7), use `5` in place of `80`. Skip this step to see
   a natural result.

3. Back on the admin page, "Parar em" the end of the regular season ("Fim da temporada regular",
   `regularSeasonEnd`) and "Avançar". This closes the last regular week: Black Monday.

### S1. The league fires coaches (US1, FR-001 to FR-004)

1. After the setup, check the database:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select team_id, week, reason, wins, losses, ties, goal, job_score from coach_firings order by team_id"
   ```

   - Expected: between 1 and 12 rows (the band's usual 3 to 10), every row in week 18, every reason
     `job_score` or `owner`, `job_score` under 30 or `owner` trust under 20 with a goal of `contend` or
     `playoffs`, no row for the career's team.

2. Run the same command again after the admin page reports the season as playoffs.
   - Expected: the same rows, none added.

### S2. A firing is news (US2, FR-005 to FR-007)

1. Open `http://localhost:3000/play/news`.
   - Expected: one "Coaching" item per row of `coach_firings`, "{Team} fire their head coach", with the
     record, the goal and the reason in the body and no person's name; importance 2 (two bars).
2. Click the "Coaching" chip.
   - Expected: the address ends in `?type=coaching`, the chip is selected like the others, only
     Coaching items are listed. The count equals S1's row count.
3. Open the Central.
   - Expected: firing items show among the news like any other type, with the team's mark.
4. Count the rows in the database:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select count(*), count(distinct dedupe_key) from league_news where type = 'coaching'"
   ```

   - Expected: the two numbers are equal.

### S3. The offer waits on the Central (US3, FR-009 to FR-011, FR-014)

1. With the setup's step 2 done (trust 80), open `http://localhost:3000/play/dashboard` after Black
   Monday, with at least one firing in S1.
   - Expected: a block "Job offer" with the pill "Waiting" under the "This week" agenda card, the
     team, "{conference} {division} · fired their coach", Roster rank, This season record, Starts at
     50, "The owner would set the goal: …", the sentence about keeping the job, "Take the job" and
     "Decline". The agenda shows a row "Job offer: {Team}" with "Offer".
2. Compare with `HqJobOffer` (desktop) and `HqJobOfferPhone` (400 px): spacing, left border, pill,
   buttons.
3. Press "Advance" on the week card, or play the playoff game.
   - Expected: nothing is blocked; the offer stays while the season is in the playoffs.
4. Open the database:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select status, team_id, strength_rank, own_strength_rank, job_score, moved_at from career_employed_offers"
   ```

   - Expected: one row, `waiting`.

### S4. The offer screen and declining (US3, FR-011, FR-012)

1. Click "Offer details" on the block (or the agenda row's "Offer").
   - Expected: `/play/job-offer` with the title "The {Nickname} want you as their coach", the
     paragraph about keeping the job until the season ends, the facts, the buttons and "Declining
     changes nothing…". Compare with `JobOffer` and `JobOfferPhone`.
2. Press "Decline".
   - Expected: the Central, with no block and no agenda row; the career's team, trust and goal as
     before; the database row is `declined`.
3. Open `http://localhost:3000/play/job-offer` again.
   - Expected: it redirects to the Central.

### S5. Taking the offer and the move (US3, FR-012, FR-013, SC-004)

Repeat the setup (Reset Season in the Central's admin tools gives a new career), until a waiting offer
shows.

1. On the Central press "Take the job".
   - Expected: the block's pill reads "Accepted" with "You move to the {Team} when this season ends"
     and no buttons; the agenda row is gone; the database row is `taken`.
2. Open `/play/job-offer`.
   - Expected: "You will coach the {Nickname}", "Your answer is saved…", the green line and "Back to
     the Central". Reload: the buttons do not come back.
3. Check that nothing moved yet:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select team_id from careers where status = 'active'"
   ```

   - Expected: still the original team. The Central still shows the original team's playoff game.

4. On the admin page choose "Fim do Super Bowl" ("Parar em" `superBowl`) and "Avançar".
5. Run the query of step 3 again.
   - Expected: the offered team's id; the `career_employed_offers` row has `moved_at` set.
6. Choose "Início da próxima temporada" (`nextSeason`) and "Avançar", then open the Central.
   - Expected: the new team in the header, the next season at week 1, the job card at 50 on each
     meter:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select team_id, start_trust from career_season_goals order by team_id"
   ```

   - Expected: a row for the new team with `start_trust` 50 in the new season.

7. Q1 of the plan: between steps 4 and 6, open the Central at the "completed" state and the season card
   and note what team they show. Report it to the owner (research R8).

### S6. An unanswered offer expires (US3, FR-013)

1. With a waiting offer, do not answer. On the admin page "Avançar" until "Fim do Super Bowl".
2. Check:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "select status from career_employed_offers"
   ```

   - Expected: `expired`; the career's team unchanged; the Central shows no offer.

### S7. The player's dismissal and no offer (US3 scenario 5, US2 scenario 5)

1. Run the setup with trust 5 instead of 80.
   - Expected: on the next page the Fired screen (RED-14's offers); no row in
     `career_employed_offers`; the news has the AI items (two bars) and one Coaching item for the career's team with
     three bars, shown as the player's team.
2. Take one of the Fired screen's offers.
   - Expected: it works as before (RED-14 is unchanged).

### S8. No firing, no offer (US3 scenario 2)

Hard to force in the browser. The automated test `closeCoachingWeek.test.ts` covers a close with no
firing and a job score of 49. In the browser, skip.

### S9. Analytics (constitution VI)

With `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent. The tests read the events; in the browser,
check that the offer's buttons and the links work with no console error. After the merge,
`/finish-issue` runs `/sync-dashboards`; open "Redzone · Engajamento" and find the three new charts.

## Cleanup

`yarn db:reset` brings the local database back to the clean state and turns the game's flag off;
turn it on again as in "Before you start" when you keep working.
