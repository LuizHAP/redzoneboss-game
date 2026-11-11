# Tasks: Coach ranking

- [x] T001 `packages/shared/src/types/ranking.ts`
- [x] T002 `packages/database/src/schema/careerPoints.ts` and `users.showInRanking`, `yarn db:generate`, rename the migration to `<timestamp>_coach_ranking.sql`
- [x] T003 [US1] `domains/ranking/rankingThresholds`, `gamePoints` and tests (win, tie, loss, bonus and its cap, none against a weaker team, playoff double)
- [x] T004 [US2] `weekStart` and test (Monday 00:00 UTC for every weekday and around midnight)
- [x] T005 [US2] `buildBoards` and tests (three boards, best season, sum, tie-break, change, new, top 100)
- [x] T006 [US1] `repositories/ranking/rankingRows.ts`, `services/ranking/loadTeamRatings.ts`, `recordWeekPoints.ts` and tests; call it from `advanceSeasonWeek`
- [x] T007 [US2][US3] `loadRankingBoards.ts` and `setRankingVisibility.ts` and tests (hidden users, admins, week window)
- [x] T008 [US2] `app/ranking/page.tsx`, `game/screens/rankingScreen/` (podium, table, tabs, empty state, own row) and tests
- [x] T009 [US3] profile switch and `setRankingVisibility` action and tests
- [x] T010 events, feature entry and charts
- [ ] T012 gates, `yarn ci:local`, PR `RED-19: Ranking de técnicos`
