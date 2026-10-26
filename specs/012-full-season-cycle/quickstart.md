# Quickstart: Validating a Full Season Cycle

## Prerequisites

- The worktree `.worktrees/red-12` with its own `yarn install`, `.env`, `.env.development.local`
  and `yarn husky`.
- Local Supabase running (`yarn db:start`); the dev servers already running from this worktree
  (never started by an agent).
- After pulling the migration: `yarn db:reset`, restart the backend, then open the game:
  `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`.

## 1. Automated checks (every scenario below has a test)

```bash
yarn workspace @endzone/engine run test      # postseason overtime
yarn workspace @endzone/league run test      # stages, offseason, schedule, stats exclusion, hub
yarn test:website                            # actions, events, Central components
yarn typecheck && yarn lint && yarn prettier --check .
```

| Scenario (spec)                 | Expected                                                                                                                                                              | Where                                                                       |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| US1 AS1, AS3                    | closing the last regular week seeds 7 per conference, 6 Wild Card games 2v7/3v6/4v5 at the higher seed; ties by tiebreakers and the seeded coin toss, never row order | `stages/startPlayoffs.test.ts`, `domains/playoffs/*.test.ts`                |
| US1 AS2, edge case base week 17 | a week with no team game advances; the base season's empty week 17 leads to the Wild Card                                                                             | `advanceSeasonWeek.test.ts`, `buildWeekCard.test.ts`                        |
| US2 AS1                         | Divisional: seed 1 vs lowest survivor                                                                                                                                 | `nextRoundPairings.test.ts`                                                 |
| US2 AS2                         | no playoff game ends tied over a seeded sample of tied regulation games                                                                                               | engine overtime test, facade test                                           |
| US2 AS3, SC-005                 | playoff games add nothing to `team_stats` or `player_stats`                                                                                                           | `recordGameResult.test.ts`, `recalculateSeason.test.ts`                     |
| US2 AS4, SC-002                 | after the Super Bowl: one `champion`, two conference champions, eight `division_rank = 1`; status `completed`                                                         | `closePlayoffRound.test.ts`                                                 |
| Edge case: repeated advance     | advancing the same week twice schedules each round once                                                                                                               | `advanceSeasonWeek.test.ts`                                                 |
| US3 AS1–AS2, SC-003             | everyone a year older; rating bands of research R6                                                                                                                    | `ratingChange.test.ts`, `runOffseason.test.ts`                              |
| US3 AS3, edge case only kicker  | retirement bands of research R7; every retiree replaced at the same position and depth slot                                                                           | `retirementChance.test.ts`, `replaceRetirees.test.ts`                       |
| US3 AS4                         | another career and the base league keep their ages and ratings                                                                                                        | `runOffseason.test.ts`                                                      |
| US3 AS5                         | contracts lose a year; zero renews at the same salary                                                                                                                 | `renewContract.test.ts`                                                     |
| US4 AS1, AS4                    | new season year + 1, regular, week 1, records 0-0; the previous season's honors still read                                                                            | `runOffseason.test.ts`                                                      |
| US4 AS2, SC-004                 | 200 seeds: 17 games, 18 weeks, one bye in weeks 5–14, 6 division games, 8–9 home, one game a week                                                                     | `generateNflSchedule.test.ts`                                               |
| US4 AS3                         | consecutive years pair different divisions                                                                                                                            | `nflRotation.test.ts`                                                       |
| SC-001                          | one career plays two full seasons, playoffs included, through the services only                                                                                       | `twoSeasons.test.ts` (league, PGlite)                                       |
| Measurement                     | events of contracts/analytics.md; every event on a chart                                                                                                              | `advanceWeek.test.ts`, `startNextSeason.test.ts`, `catalogCoverage.test.ts` |

## 2. In the running game (`http://localhost:3000/play`)

Sign in with the local account and pick a team.

1. **Regular season to the playoffs**: on each week, play or open the game and simulate the rest,
   then "Advance to week N". Week 17 shows the off-week view ("awaiting the playoffs") with "Start
   the playoffs". After it: the Central shows the playoff picture with both conferences' seeds and
   the team's seed (or "missed the playoffs"), and the schedule's playoffs tab shows 6 Wild Card
   games.
2. **Playoffs**: advance round by round. The week card header names the round; a team that is out
   sees the eliminated view and still advances. After the Super Bowl the Central shows the
   champion and the team's finish.
3. **Standings and leaders**: the standings, the team's record and the stat leaders are the same
   before and after the playoffs.
4. **Offseason**: "Start the 2027 season". The Central shows 2027, week 1, 0-0, and the offseason
   summary (retirements with their rookies, risers and fallers). The roster shows every player a
   year older with the new ratings; a retiree is gone and a rookie at their position holds the slot.
5. **Second season**: the schedule has 17 games over 18 weeks with one bye for the team; the 2026
   season's champion is still on its schedule page.
6. **Other careers untouched**: `psql "$DATABASE_URL" -c "select age, overall_rating from players
where career_id is null order by id limit 5"` returns the same values as before step 4.

Record each step's pass/fail with a screenshot of the Central (1, 2, 4, 5) in the PR.

## 3. After the merge (owner)

1. The migration reaches the real project through Supabase's GitHub integration on the push to
   main, before `yarn deploy:website`. Beta careers stuck after week 16 can then advance week 17
   and reach the playoffs.
2. `/finish-issue RED-12` runs `/sync-dashboards` (two new charts).
