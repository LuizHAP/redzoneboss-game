# Scope Map: Changed Area → Requirement

Every hunk of the implementation maps to one row (constitution I). Paths are under `packages/`
unless they start with `supabase/`.

| Area                                                                                          | Change                                                                      | FR                          |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------- |
| `database/src/schema/games.ts`                                                                | `playoff_round`                                                             | FR-003                      |
| `database/src/schema/seasons.ts` (`team_stats`)                                               | `playoff_seed`, `playoff_finish`                                            | FR-001, FR-004              |
| `database/src/schema/careerPlayers.ts`                                                        | `age`, `experience`, `overall_rating`                                       | FR-006                      |
| `database/src/schema/players.ts`                                                              | `career_id`, `retired` status                                               | FR-006, FR-007              |
| `database/src/schema/offseasonPlayerChanges.ts`                                               | new table                                                                   | FR-007, FR-010              |
| `supabase/migrations/<ts>_full_season_cycle.sql`                                              | the above, backfill, 2026 `total_weeks` = 17                                | FR-005, FR-006              |
| `engine/src/matchEngine/matchEngine.ts`                                                       | `isPostseason` option                                                       | FR-003                      |
| `league/src/services/backgroundGameSimulation/*` (worker factory, facade)                     | postseason overtime from the game                                           | FR-003                      |
| `league/src/services/instantGame/simulateInstantGame.ts`                                      | postseason overtime from the game                                           | FR-003                      |
| `league/src/domains/season/recordGameResult/*`, `recalculateSeason/*`                         | skip playoff games                                                          | FR-003                      |
| `league/src/repositories/game/*` (`findHeadToHeadGames`)                                      | regular-season games only                                                   | FR-001                      |
| `league/src/domains/standings/tiebreakerHelper.ts`                                            | final seeded coin toss                                                      | FR-001                      |
| `league/src/domains/playoffs/*`                                                               | seeding, pairings, round weeks                                              | FR-001, FR-002              |
| `league/src/services/season/stages/*`, `advanceSeasonWeek.ts`                                 | stage machine, row lock, transition                                         | FR-001, FR-002, FR-004      |
| `league/src/services/season/playoffService.ts`, `playoffHelper.ts`, `createPlayoffService.ts` | delegate to the stages; old sort removed                                    | FR-001                      |
| `league/src/services/season/resetSeason.ts`                                                   | reschedule through `scheduleSeason`, clear playoffs                         | edge case (dev tools)       |
| `league/src/repositories/roster/rosterOf.ts`                                                  | overlay age, experience, rating; base = `career_id` null                    | FR-006                      |
| `league/src/services/career/startCareer.ts`                                                   | copy age, experience, rating; base players only                             | FR-006                      |
| `league/src/domains/offseason/*`, `league/src/services/offseason/*`                           | rating change, aging, retirement, rookies, contracts, new season            | FR-007, FR-008              |
| `league/data/` (+ `backend/src/db/demoLeague/demoNamePools.ts` path)                          | name pools moved for rookie names                                           | FR-007                      |
| `league/src/domains/schedule/*`, `league/src/services/schedule/scheduleSeason.ts`             | NFL formula, weeks, validation                                              | FR-008                      |
| `league/src/domains/hub/*`, `league/src/services/hub/hubSnapshotService.ts`                   | off-week reasons, advance label, playoffs, season result, offseason summary | FR-005, FR-010              |
| `shared/src/types/hub.ts`, shared playoff types                                               | hub contract                                                                | FR-005, FR-010              |
| `website/game/server/actions/season/advanceWeek.ts`                                           | transition, completed refusal, events                                       | FR-001, FR-002, Measurement |
| `website/game/server/actions/season/startNextSeason.ts`                                       | new action                                                                  | FR-007, FR-008              |
| `website/game/server/actions/season/generatePlayoffs.ts`                                      | through `startPlayoffs`                                                     | edge case (dev tools)       |
| `website/game/server/data/season/getPlayoffBracket.ts`, `getPlayoffSeeding.ts`                | by round; persisted seeds                                                   | FR-002, FR-010              |
| `website/game/components/hq/weekGameCard/*`                                                   | off-week copy, advance label, round header, season complete view            | FR-005, FR-010              |
| `website/game/components/hq/playoffPicture/*`, `offseasonSummary/*`, Central page             | new blocks                                                                  | FR-010                      |
| `website/game/components/schedule/*` (`weekSelector`, `scheduleView`, `playoffBracket`)       | rounds and `totalWeeks` instead of 17/18/21                                 | FR-002, FR-010              |
| `website/game/server/actions/games/*` (`game_finished`)                                       | `playoff_round` property                                                    | Measurement                 |
| `website/lib/analytics/*`                                                                     | three events, two charts                                                    | Measurement                 |

## Added during the build

| Area                                                                                                                                               | Change                                                                        | FR             |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------- |
| `engine/src/gameState/methods/clock.ts`, `classWrapper.ts`, `engine/src/types/gameState.ts`                                                        | `startOvertimePeriod`: another postseason overtime period after a tied one    | FR-003         |
| `shared/src/constants/nfl.constants.ts`                                                                                                            | postseason overtime length and period cap                                     | FR-003         |
| `league/src/services/backgroundGameSimulation/overtimePeriods.ts`, `types.ts`, `workerUtils.ts`                                                    | the live and background games' overtime rule, the worker's `isPostseason`     | FR-003         |
| `shared/src/utils/playoffWeeks.ts`, `shared/src/constants/roundNames.ts`, `shared/src/types/season.ts`                                             | round weeks and names shared by the league and the screens                    | FR-002, FR-010 |
| `shared/src/types/player.ts`, `shared/src/constants/app.ts`, `website/game/components/roster/playerCard.tsx`                                       | the `retired` status in the shared player types                               | FR-007         |
| `league/src/domains/season/displayedWeek/*`, `league/src/services/hub/currentOpponentId.ts`, `website/game/server/data/season/getCurrentSeason.ts` | the week the Central and the schedule show in the playoffs                    | FR-002, FR-005 |
| `league/src/domains/standings/coinToss.ts`                                                                                                         | the seeded coin toss                                                          | FR-001         |
| `league/src/domains/offseason/rookieNames/rookieNames.ts`, `backend/src/db/demoLeague/demoNamePools.ts` (and the two `.txt` removed)               | the name pools as a module, read by rookies and the demo league               | FR-007         |
| `website/game/components/schedule/seedingCard/*`, `bracketGrid/*`                                                                                  | the bracket split out of `playoffBracket.tsx` to keep it under 200 lines      | FR-002, FR-010 |
| `website/game/server/analytics/sendSeasonTransition.ts`, `website/lib/analytics/featureCatalog.ts`                                                 | the season events and the `central.bracket` link key (contracts/analytics.md) | Measurement    |
| `backend/src/controllers/scheduleController/scheduleController.ts`, backend hub and store tests                                                    | the Express keeps compiling against the new `PlayoffService` and hub rules    | FR-001, FR-005 |
