---
description: 'Tasks for RED-12: a full season, from the playoffs to the Super Bowl, the offseason and a new year'
---

# Tasks: A Full Season, From the Playoffs to the Super Bowl, the Offseason and a New Year

**Input**: `specs/012-full-season-cycle/` (plan.md, spec.md, research.md, data-model.md,
contracts/, quickstart.md)

**Tests**: required. FR-009 and constitution II ask for a test for every new rule, statistical
rules as bands over large seeded samples. Each test task comes before the code it covers and must
fail without it.

**Design**: the Claude canvas "Redzone Season Cycle"
(https://claude.ai/artifact/8v64b34V5bXqwNXJeNotyU). Artboards: `Main`, `OffWeek`,
`SeasonComplete`, `NewSeason`, `Bracket`, `Phone` (contracts/hubSnapshot.md, Design). Their text is
the copy to ship.

**Paths**: repository root of the worktree `.worktrees/red-12`. `league/` means
`packages/league/src/`, `website/` means `packages/website/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1–US4 from spec.md

---

## Phase 1: Setup

- [x] T001 Confirm the worktree `.worktrees/red-12` is ready: `yarn install`, `.env` and `.env.development.local` copied from the main checkout, `yarn husky` run (hooks are skipped silently otherwise), `yarn workspace @endzone/league run test` green on the untouched branch as the baseline

---

## Phase 2: Foundational (blocks every story)

- [x] T002 [P] Add `playoffRound` (`text`, check `wild_card | divisional | conference | super_bowl`, nullable) and the `games_season_round_idx` index on `(season_id, playoff_round)` in `packages/database/src/schema/games.ts`
- [x] T003 [P] Add `playoffSeed` (`integer`) and `playoffFinish` (`text`, check `wild_card | divisional | conference | super_bowl | champion`) to `teamStats` in `packages/database/src/schema/seasons.ts`
- [x] T004 [P] Add `age`, `experience`, `overallRating` (`integer not null`) to `packages/database/src/schema/careerPlayers.ts`
- [x] T005 [P] Add `careerId` (`text` → `careers.id`, nullable, index `players_career_idx`) and the `retired` status to `playerStatuses` in `packages/database/src/schema/players.ts`
- [x] T006 [P] Create the `offseasonPlayerChanges` table (data-model.md: PK `(season_id, player_id)`, index `(season_id, team_id)`, RLS enabled) in `packages/database/src/schema/offseasonPlayerChanges.ts` and export it from `packages/database/src/schema/schema.ts`
- [x] T007 Generate the migration with `yarn db:generate` into `supabase/migrations/<timestamp>_full_season_cycle.sql`, then edit it by hand so the three `career_players` columns are added nullable, backfilled from `players` (`update career_players cp set age = p.age, experience = p.experience, overall_rating = p.overall_rating from players p where p.id = cp.player_id`), then set not null; append `update seasons set total_weeks = 17 where year = 2026` (research R3) (depends on T002–T006)
- [x] T008 Migration test in `packages/database/src/schema/fullSeasonCycleMigration.test.ts`: on PGlite, a career created before the migration keeps every `career_players` row with age, experience and rating equal to `players`; the base 2026 season and its career copies read `total_weeks = 17`; `players_status_check` and `career_players_status_check` accept `retired`
- [x] T009 [P] Add `PlayoffRound`, `PlayoffFinish` and `SeasonTransition` to `packages/shared/src/types/season.ts` (new file, types only) and the hub additions of contracts/hubSnapshot.md (`HubOffWeekReason`, `HubAdvance`, `HubPlayoffs`, `HubSeasonResult`, `HubOffseasonPlayer`, `HubOffseasonSummary`, `seasonComplete`, `HubGame.playoffRound/homeSeed/awaySeed`, `HubSnapshot.playoffs/seasonResult/offseason`) to `packages/shared/src/types/hub.ts`; rebuild with `yarn build:shared`
- [x] T010 [P] Test, then implement `playoffWeekOf(totalWeeks, round)` and `roundOfWeek(totalWeeks, week)` (Wild Card = `totalWeeks + 1`, +1 per round; null outside the playoffs) in `league/domains/playoffs/playoffWeeks/playoffWeeks.ts` with `playoffWeeks.test.ts`
- [x] T011 Make every existing hub builder fill the new `HubGame` fields (`playoffRound` from the game row, seeds null for now) in `league/domains/hub/toHubGame/toHubGame.ts` and the game reads of `league/services/hub/hubSnapshotService.ts`, so `yarn typecheck` passes with the new shared types (depends on T002, T009)

**Checkpoint**: schema, migration and shared types in place; `yarn test` green.

---

## Phase 3: User Story 1 - The regular season ends and the playoffs begin (P1) 🎯 MVP

**Goal**: closing the last regular-season week seeds 7 teams per conference and schedules the Wild
Card round; a week with no team game can always be advanced.

**Independent Test**: a career at its last regular-season week advances; the bracket has 7 seeds
per conference and 6 Wild Card games; a team out of the playoffs advances the round.

### Tests for User Story 1

- [x] T012 [P] [US1] Tiebreak test in `league/domains/standings/tiebreakerHelper.test.ts`: two teams with equal win percentage and points for come out in the same order whatever their row order, and the order changes only with the season id (seeded coin toss)
- [x] T013 [P] [US1] Head-to-head test in `league/repositories/game/game.test.ts`: `findHeadToHeadGames` ignores games with a `playoff_round`
- [x] T014 [P] [US1] Seeding test in `league/domains/playoffs/wildCardPairings/wildCardPairings.test.ts`: 7 seeds per conference give 2v7, 3v6, 4v5 with the higher seed home and its stadium, seed 1 idle
- [x] T015 [P] [US1] Stage test in `league/services/season/stages/startPlayoffs.test.ts` (PGlite, crafted records with ties): writes `division_rank` 1–4 for all 32 teams and `playoff_seed` for exactly 7 per conference (4 division winners first), inserts 6 Wild Card games at week `totalWeeks + 1` with `playoff_round = 'wild_card'`, sets status `playoffs` and `current_week`; a second call writes nothing
- [x] T016 [P] [US1] Advance test in `league/services/season/advanceSeasonWeek.test.ts`: on a career copied from the base season, closing the empty week 17 returns `transition: 'playoffs_started'` and the Wild Card exists; closing week 16 returns `transition: null` and week 17; closing week 17 twice schedules the round once; a `completed` season answers 409
- [x] T017 [P] [US1] Week card tests in `league/domains/hub/buildWeekCard/buildWeekCard.test.ts`: every row of the Rules table in contracts/hubSnapshot.md up to the playoffs (`bye`, `awaitingPlayoffs`, `missedPlayoffs`, `eliminated`, labels "Advance to week N", "Start the playoffs", "Advance to the Divisional round")
- [x] T018 [P] [US1] Playoff picture test in `league/domains/hub/buildPlayoffPicture/buildPlayoffPicture.test.ts`: seeds per conference with each team's finish, the player's seed, `null` when the team missed

### Implementation for User Story 1

- [x] T019 [US1] End `sortByWinPercentage` with a coin toss seeded from the season id and team id (research R4) in `league/domains/standings/tiebreakerHelper.ts`, passing the season id from `league/domains/standings/standingsCalculatorService.ts`
- [x] T020 [US1] Restrict `findHeadToHeadGames` to `playoff_round is null` in `league/repositories/game/drizzleGameRepository.ts`
- [x] T021 [P] [US1] Implement `wildCardPairings(seeds)` in `league/domains/playoffs/wildCardPairings/wildCardPairings.ts` (types in `league/domains/playoffs/types.ts`)
- [x] T022 [US1] Implement `startPlayoffs(tx, seasonId)` in `league/services/season/stages/startPlayoffs.ts`: seeds from `StandingsCalculatorService.calculatePlayoffSeeds` for both conferences, batched `team_stats` update of `division_rank` and `playoff_seed`, Wild Card games with dates = last regular-season date + 7 days, status and week (contracts/seasonFlow.md)
- [x] T023 [US1] Implement `advanceSeasonStage(tx, season, closedWeek)` in `league/services/season/stages/advanceSeasonStage.ts` with the regular-season rows of the stage table (`currentWeek + 1`, or `startPlayoffs` when `closedWeek = totalWeeks`), returning the `SeasonTransition`
- [x] T024 [US1] In `league/services/season/advanceSeasonWeek.ts`: 409 for a `completed` season, `select … for update` on the season row inside the transaction, call `advanceSeasonStage` instead of `SeasonManagementService.advanceWeek`'s bare increment, return `{ currentWeek, status, transition }` (types in `league/services/season/types.ts`)
- [x] T025 [US1] Route the old paths through the stage: `league/services/season/playoffService.ts` and `createPlayoffService.ts` call `startPlayoffs`; remove `sortByRecord`, `getDivisionWinners`, `getWildCards`, `generateWildCardGames` from `league/services/season/playoffHelper.ts` and update `playoffService.test.ts`; `website/game/server/actions/season/generatePlayoffs.ts` keeps its tests green
- [x] T026 [US1] Hub: off-week reason and `advance` label in `league/domains/hub/buildWeekCard/buildWeekCard.ts` (a `regular` or `playoffs` season with no team game is `weekDone`), round names from `league/domains/playoffs/roundNames.ts`
- [x] T027 [US1] Hub: `buildPlayoffPicture` in `league/domains/hub/buildPlayoffPicture/buildPlayoffPicture.ts` from `team_stats` seeds and finishes; `HubGame` seeds from `playoff_seed`; wire both into `league/domains/hub/buildHubSnapshot/buildHubSnapshot.ts` and the reads in `league/services/hub/hubSnapshotService.ts` (only while the season is in the playoffs)
- [x] T028 [P] [US1] `ByeView` shows the four off-week copies of the `OffWeek` artboard (headline, line, badge) in `website/game/components/hq/weekGameCard/components/byeView/byeView.tsx` and `types.ts`, with `byeView.test.tsx`
- [x] T029 [P] [US1] `AdvanceAction` takes its label from `weekCard.advance` in `website/game/components/hq/weekGameCard/components/advanceAction/advanceAction.tsx`; `weekGameCard.tsx` shows it for every `weekDone`, with or without a team game
- [x] T030 [P] [US1] The week card header names the round and shows the round's date in `website/game/components/hq/weekGameCard/components/weekCardHeader/weekCardHeaderFor.ts`; `GameDayView` shows "AWAY · #7 SEED" / "HOME · #2 SEED" and the "Win or go home" line for a playoff game (`Main` artboard) in `website/game/components/hq/weekGameCard/components/gameDayView/gameDayView.tsx`
- [x] T031 [P] [US1] New `PlayoffPicture` block (`Main` and `Phone` artboards: seed, crest, name, YOU, record, BYE / ALIVE / OUT · round) in `website/game/components/hq/playoffPicture/playoffPicture.tsx` with `types.ts` and `playoffPicture.test.tsx`; placed in `website/game/components/hq/hqPage/components/hqContent/hqContent.tsx` at the top of the right column with `order-2` on phones (the division table moves to the next order)
- [x] T032 [P] [US1] `AroundTheLeague` titles itself "Around the playoffs" with "<round> · N games" and shows seeds for playoff games in `website/game/components/hq/aroundTheLeague/aroundTheLeague.tsx`
- [x] T033 [P] [US1] The career bar line reads "<round> · <year> Season · <record> · <conf> #<seed> seed" in the playoffs (`Main` artboard) in `website/game/components/career/careerBar/seasonLine.ts` with its test
- [x] T034 [US1] `advanceWeek` returns `{ currentWeek, transition }` and refuses a completed season with `not_allowed` "The season is over" in `website/game/server/actions/season/advanceWeek.ts`; update `advanceWeek.test.ts` and `website/game/hooks/useAdvanceToNextWeek/advanceSeasonWeek.ts` (message "Advanced to the Wild Card round!" from the transition)

**Checkpoint**: from the last regular-season week the player reaches the Wild Card round and can
play or advance it.

---

## Phase 4: User Story 2 - The playoffs go round by round to a champion (P1)

**Goal**: each closed round schedules the next with reseeding; the Super Bowl completes the season
with its honors; playoff games use postseason overtime and stay out of season totals.

**Independent Test**: simulating the four rounds ends with one champion, two conference champions,
eight division winners and status `completed`; standings and leaders are unchanged by the playoffs.

### Tests for User Story 2

- [x] T035 [P] [US2] Reseeding test in `league/domains/playoffs/nextRoundPairings/nextRoundPairings.test.ts`: Divisional pairs seed 1 with the lowest survivor (both upset and chalk cases), Conference pairs the two survivors, Super Bowl hosted by the better seed (record, then league order), higher seed always home
- [x] T036 [P] [US2] Overtime test in `packages/engine/src/matchEngine/postseasonOvertime.test.ts`: over 200 seeded games forced tied after regulation with `isPostseason: true`, none ends tied; with `false`, ties still happen
- [x] T037 [P] [US2] Worker test in `league/services/backgroundGameSimulation/liveGameWorkerFactory.test.ts` (or the facade's existing test): a game with a `playoff_round` builds its overtime config with `isPostseason: true`; a regular game keeps `false`; same for `league/services/instantGame/simulateInstantGame.ts` in its test
- [x] T038 [P] [US2] Stats exclusion tests in `league/domains/season/recordGameResult/recordGameResult.test.ts` and `league/domains/season/recalculateSeason/recalculateSeason.test.ts`: a finalized playoff game changes no `team_stats` record and no `player_stats` total; its plays and box score stay
- [x] T039 [P] [US2] Stage test in `league/services/season/stages/closePlayoffRound.test.ts` (PGlite): closing Wild Card writes `playoff_finish = 'wild_card'` for 6 losers and creates 4 Divisional games; closing the Super Bowl leaves exactly one `champion`, one `super_bowl`, status `completed` and `end_date`; closing a round twice creates nothing (SC-002)
- [x] T040 [P] [US2] Hub test in `league/domains/hub/buildSeasonResult/buildSeasonResult.test.ts`: champion, Super Bowl game, the team's run (Wild Card first, empty when it missed), conference champions and the 8 division winners; `weekCard.state = 'seasonComplete'`

### Implementation for User Story 2

- [x] T041 [P] [US2] Implement `nextRoundPairings(round, survivors)` in `league/domains/playoffs/nextRoundPairings/nextRoundPairings.ts`
- [x] T042 [US2] Add the `isPostseason` option to `MatchEngineOptions` and use it at both overtime setups (lines ~560 and ~1251) in `packages/engine/src/matchEngine/matchEngine.ts`
- [x] T043 [US2] Carry the game's `playoff_round` into the worker (`league/services/backgroundGameSimulation/liveGameWorkerFactory.ts`, `workerUtils.ts`, `types.ts`) and set `isPostseason` from it where the facade builds `overtimeConfig` (`league/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`, the line with the TODO); pass it from `league/services/instantGame/simulateInstantGame.ts` to the engine
- [x] T044 [US2] Skip playoff games for records and season totals in `league/domains/season/recordGameResult/recordGameResult.ts` and `league/domains/season/recalculateSeason/recalculateSeason.ts` (and the store reads in `drizzleSeasonStores.ts` if they select the games)
- [x] T045 [US2] Implement `closePlayoffRound(tx, seasonId, round)` and `completeSeason` in `league/services/season/stages/closePlayoffRound.ts` and `league/services/season/stages/completeSeason.ts`; add the playoff rows to `advanceSeasonStage.ts` (`round_scheduled`, `season_completed`)
- [x] T046 [US2] Hub: `buildSeasonResult` in `league/domains/hub/buildSeasonResult/buildSeasonResult.ts`, the `seasonComplete` state in `buildWeekCard.ts`, the reads in `hubSnapshotService.ts`
- [x] T047 [P] [US2] New `SeasonCompleteView` (`SeasonComplete` artboard: trophy, "<year> CHAMPIONS", crest, Super Bowl score, the team's run, the explanatory line; the start button comes in T066) in `website/game/components/hq/weekGameCard/components/seasonCompleteView/seasonCompleteView.tsx` with `types.ts` and test; `weekGameCard.tsx` renders it for `seasonComplete`
- [x] T048 [P] [US2] New `SeasonHonors` block (`SeasonComplete` artboard, right column) in `website/game/components/hq/seasonHonors/seasonHonors.tsx` with `types.ts` and test; placed in `hqContent.tsx` when `seasonResult` is set
- [x] T049 [US2] `getPlayoffBracket` groups by `playoff_round` and returns each side's seed in `website/game/server/data/season/getPlayoffBracket.ts` (types in `types.ts`); `getPlayoffSeeding` reads `team_stats.playoff_seed` once the playoffs started and the calculator before, in `getPlayoffSeeding.ts`; tests next to them
- [x] T050 [US2] Rebuild `website/game/components/schedule/playoffBracket.tsx` to the `Bracket` artboard (seven columns AFC Wild Card → Super Bowl ← NFC Wild Card, seed 1 BYE cards, finals with the loser faded, the player's games outlined, horizontal scroll box below 1300 px) and make `website/game/screens/scheduleScreen/scheduleScreen.tsx` pass the season so the bracket renders; update `playoffBracket.test.tsx`
- [x] T051 [P] [US2] Replace the fixed weeks 17/18/21 with `season.totalWeeks` and the round names in `website/game/components/schedule/weekSelector.tsx` and `website/game/components/schedule/scheduleView.tsx`, with their tests

**Checkpoint**: a season can be played from week 1 to a recorded champion; standings and leaders
count the regular season only.

---

## Phase 5: User Story 3 - The offseason ages and changes the roster (P1)

**Goal**: moving on from a completed season changes that career's players only: ratings, age,
retirements with rookies, contracts; the Central summarises the team's changes.

**Independent Test**: complete a season and start the next; every career player is a year older,
ratings moved within the bands, retirees replaced at the same depth slot, base league and other
careers untouched.

### Tests for User Story 3

- [x] T052 [P] [US3] Roster scope test in `league/repositories/roster/rosterOf.test.ts`: a career's age, experience and rating override `players`; the base scope never returns a player with `career_id`
- [x] T053 [P] [US3] Band test in `league/domains/offseason/ratingChange/ratingChange.test.ts` (10,000 seeded draws over the real league's age/rating mix): mean > 0 for ages ≤ 25, < 0 for 30+, |mean| < 1.5 for 26–29, all results in 1–99, ≥ 5% of 30+ improve, growth never above the ceiling (research R6)
- [x] T054 [P] [US3] Band test in `league/domains/offseason/retirementChance/retirementChance.test.ts` (5 seeded offseasons of the league): nobody under 30 retires, retirees' median age 31–36, 3%–10% of the league per year, rate rising by age bucket, specialists shifted by 4 years (research R7)
- [x] T055 [P] [US3] Test in `league/domains/offseason/generateRookie/generateRookie.test.ts`: same position, team, number, starter flag and depth slot; age 21–23; experience 0; rating 45–75 with mean 55–61 over 2,000 draws; salary $885,000, 4 years; a name not already in the career
- [x] T056 [P] [US3] Test in `league/domains/offseason/renewContract/renewContract.test.ts`: a year lost; zero renews at the same salary for 3 / 2 / 1 years by age
- [x] T057 [P] [US3] Service test in `league/services/offseason/runOffseason.test.ts` (PGlite, two careers): after one career's offseason its players are a year older with changed ratings, retirees are `retired` with no team and a rookie holds their slot, every team keeps each position it had, `offseason_player_changes` has a row per player; the other career and the base `players` keep ages and ratings; a second call returns the same season and writes nothing; statements stay batched (no per-player query)

### Implementation for User Story 3

- [x] T058 [US3] Overlay `age`, `experience`, `overallRating` in `league/repositories/roster/rosterOf.ts` and filter the base scope to `career_id is null`; copy the three columns and only base players in `league/services/career/startCareer.ts` (update `startCareer.test.ts`)
- [x] T059 [P] [US3] Implement `ratingChange` in `league/domains/offseason/ratingChange/ratingChange.ts` using the `calculatePotential` ceiling from `league/services/playerDevelopment/playerDevelopment.ts`
- [x] T060 [P] [US3] Implement `retirementChance` in `league/domains/offseason/retirementChance/retirementChance.ts`
- [x] T061 [P] [US3] Move `demoFirstNames.txt` and `demoLastNames.txt` from `packages/backend/src/db/demoLeague/data/` to `packages/league/data/` and point `packages/backend/src/db/demoLeague/demoNamePools.ts` at them; implement `generateRookie` in `league/domains/offseason/generateRookie/generateRookie.ts` reading them
- [x] T062 [P] [US3] Implement `renewContract` in `league/domains/offseason/renewContract/renewContract.ts`
- [x] T063 [US3] Implement the batched writers `applyPlayerChanges` (ratings, aging, contracts) and `replaceRetirees` (retire, insert rookie `players` + `career_players`) and `recordOffseasonChanges` in `league/services/offseason/` (one file each, ≤ 150 lines, seeded per research R9)
- [x] T064 [US3] Implement `runOffseason(tx, careerId, completedSeasonId)` in `league/services/offseason/runOffseason.ts`: preconditions, idempotency on `(career_id, year + 1)`, the player steps, the new season row (`year + 1`, `regular`, week 1, `total_weeks` 18) and its zeroed `team_stats`; the schedule call is a stub until T074
- [x] T065 [US3] New Server Action `startNextSeason` in `website/game/server/actions/season/startNextSeason.ts` (refusals and result of contracts/seasonFlow.md, refreshes the page) with `startNextSeason.test.ts`
- [x] T066 [US3] "START THE <year> SEASON" button and its explanatory line in `SeasonCompleteView`, calling `startNextSeason` with a pending state and an error retry like `AdvanceAction`, in `website/game/components/hq/weekGameCard/components/seasonCompleteView/seasonCompleteView.tsx`
- [x] T067 [US3] Hub: `buildOffseasonSummary` (team's retirements with rookie and slot, top 3 risers and fallers, shown until the team's first completed game of the season) in `league/domains/hub/buildOffseasonSummary/buildOffseasonSummary.ts` with its test, read from `offseason_player_changes` in `hubSnapshotService.ts`
- [x] T068 [P] [US3] New `OffseasonSummary` block (`NewSeason` artboard) in `website/game/components/hq/offseasonSummary/offseasonSummary.tsx` with `types.ts` and test; placed under the week card in `hqContent.tsx`

**Checkpoint**: a completed season moves on to the next year with the career's roster aged and
changed; the new season has no games until US4.

---

## Phase 6: User Story 4 - A new season starts with a new schedule (P1)

**Goal**: the new season gets an NFL-formula schedule and plays like the first; the previous
season and its honors stay as history.

**Independent Test**: two seasons in a row; the second has its year, a valid schedule, zeroed
records, and the first one's champion is still recorded.

### Tests for User Story 4

- [x] T069 [P] [US4] Rotation test in `league/domains/schedule/nflRotation/nflRotation.test.ts`: each year's intra, inter and seventeenth-game pairings are perfect matchings of divisions; consecutive years differ; the seventeenth-game division is never the inter-conference one; AFC hosts it in odd years
- [x] T070 [P] [US4] Opponents test in `league/domains/schedule/nflOpponents/nflOpponents.test.ts`: every team gets 6 division games (home and away with each rival), 4 + 4 rotation games, 2 same-place games, 1 seventeenth game, 8 or 9 home games
- [x] T071 [P] [US4] Schedule test in `league/domains/schedule/generateNflSchedule/generateNflSchedule.test.ts`: 200 consecutive seeds all pass `validateSchedule` (17 games, 18 weeks, one bye in weeks 5–14, never two games a week, 6 division games, 8–9 home), each under 1 s; the same seed gives the same schedule; dates start on the first Thursday after Labor Day
- [x] T072 [P] [US4] Two-season test in `league/services/season/twoSeasons.test.ts` (PGlite, SC-001): a career simulates every game of 2026 through `advanceSeasonWeek` to a champion, starts 2027 through `runOffseason`, and plays 2027 to a champion; 2026's champion and standings are still readable, 2027 has 272 games and 0-0 records at its start

### Implementation for User Story 4

- [x] T073 [P] [US4] Implement `nflRotation`, `nflOpponents`, `assignWeeks` (bye edges, seeded matching search with restarts, research R10), `validateSchedule` and `generateNflSchedule` in `league/domains/schedule/<name>/<name>.ts` with `league/domains/schedule/types.ts`
- [x] T074 [US4] Implement `scheduleSeason(tx, season)` in `league/services/schedule/scheduleSeason.ts` (base copy for a career's first season, generated from the previous season's `division_rank` otherwise, inserted in one statement) and call it from `runOffseason.ts` in place of the stub
- [x] T075 [US4] `resetSeason` reschedules through `scheduleSeason` and clears the season's playoff games, seeds and finishes, status `regular`, week 1, in `league/services/season/resetSeason.ts`; update `website/game/server/actions/season/developmentSeasonTools.test.ts` for a generated season

**Checkpoint**: two seasons play back to back without a development tool.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T076 Measurement (constitution VI, contracts/analytics.md): `playoffs_started`, `season_completed`, `season_started` in `website/lib/analytics/eventProperties.ts` and `eventCatalog.ts`; `playoff_round` on `game_finished` in `website/game/server/actions/games/sendGameFinished.ts`; sent from `advanceWeek.ts` (by transition) and `startNextSeason.ts` (only when it opened the season), each with a test using `serverEventsForTest`
- [x] T077 Charts: "Temporadas terminadas e começadas" (`trendsChart`) in `website/lib/analytics/dashboards/engagementDashboard.ts` and the funnel "Chegam ao fim da temporada" in `website/lib/analytics/dashboards/retentionDashboard.ts`; `catalogCoverage.test.ts` green
- [x] T078 [P] Size and style pass on every touched file: services ≤ 150 lines, components ≤ 200, hooks ≤ 100, types in `types.ts`, no index files, no barrels, comments only for a non-obvious why (`docs/STYLE_GUIDE.md`)
- [x] T079 Scope check: every hunk of `git diff origin/main` maps to a row of `contracts/functionMap.md`; nothing else
- [x] T080 Gates from the worktree, judged by exit code through `rtk proxy`: `yarn test` (every workspace), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [x] T081 Run quickstart.md section 2 in the running game (the owner starts the servers from this worktree after `yarn db:reset`): drive `/play` headless with `playwright-cli` at 1440 and 390 px through the two seasons; screenshot the Central at each artboard's state and compare with the canvas; list every difference as fixed or intended
- [ ] T082 Record each task's evidence in this file and open the PR titled `RED-12: Temporada completa: playoffs até o Super Bowl, offseason e ano novo`, then `yarn ci:local` on its pushed head (openqodex review before the push)

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T011)** → stories.
- **US1** (T012–T034) needs Foundational. MVP: unblocks every beta career stuck after week 16.
- **US2** (T035–T051) needs US1's stage machine (T023–T024); its engine and stats tasks
  (T036–T038, T041–T044) can start with US1.
- **US3** (T052–T068) needs US2's completed season for its action and view (T065–T066); its
  domain rules (T053–T056, T059–T062) and the roster overlay (T052, T058) can start after
  Foundational.
- **US4** (T069–T075) domain work (T069–T071, T073) can start after Foundational; T074 needs T064;
  T072 needs US2 and US3.
- **Polish** after the stories; T076 needs T034 and T065.

### Within each story

Tests first and failing, then pure domain functions, then services, then the hub, then the
components and actions.

## Parallel Examples

```text
After Foundational, in parallel:
  US1 tests T012–T018
  US2 engine and stats: T036, T037, T038, T042, T044
  US3 rules: T053, T054, T055, T056 → T059, T060, T061, T062
  US4 schedule domain: T069, T070, T071 → T073

US1 components once T026–T027 are in: T028, T029, T030, T031, T032, T033
US2 components once T046 and T049 are in: T047, T048, T050, T051
```

## Implementation Strategy

1. Foundational, then US1: the beta's stuck careers reach the playoffs. Stop and check it in the
   browser against the `Main`, `OffWeek` and `Phone` artboards (the mid-build checkpoint).
2. US2: the playoffs to a champion; check `SeasonComplete` and `Bracket`.
3. US3 and US4 together (they meet at T074): the offseason and the second season; check
   `NewSeason`.
4. Polish: measurement, gates, quickstart, PR.

## Evidence (2026-10-25)

- **Gates (T080)** on the worktree, by exit code through `rtk proxy`: `yarn typecheck` 0, `yarn lint`
  0, `yarn prettier --check .` 0, `yarn test` 0 (backend 693, database 25, engine 530, league 484,
  shared 939, website 1,783).
- **Rules proven to fail without the change**: the migration test fails without the backfill (old
  careers break `SET NOT NULL`); postseason overtime leaves 28 of 2,000 seeded playoff games tied
  with the extra periods disabled, none with them; every other new test was written first and seen
  failing.
- **Running game (T081)**, local stack from this worktree, account `lpansarini`, Packers career
  fast-forwarded with SQL to week 16, then only the Central's buttons: week 17 "Regular season
  over" → Start the playoffs (6 Wild Card games, seeds, Playoff Picture, 1 seed's bye) → the Wild
  Card simulated with no ties → Divisional reseeded (1 seed hosts the 7) → Packers' games set as
  wins with SQL, the rest simulated by the advance → champion view, honors, bracket on the
  schedule → Start the 2027 season (56 retirements league-wide, 272 games, week 1 on Thu Sep 9,
  offseason summary). Phone at 390 px: the advance label wraps (fixed during the check).
- **Not seen in the browser**: a live playoff game reaching overtime, and the missed/eliminated
  week cards (covered by tests only).
- **Design differences fixed in the check**: the Playoff Picture lists the team's conference first;
  the offseason intro line moved into the block body.
- **Build decisions recorded**: career columns nullable so production keeps starting careers
  (data-model.md); rookie names as a module, rookies keep the retiree's status, salary from
  `SALARY_CAP.ROOKIE_MINIMUM` (research R8); veteran improvement band 3% and retirement band 2%–8%
  (research R6, R7); feature key `central.bracket` (contracts/analytics.md); oversized legacy files
  (facade, worker types, playerCard, scheduleView) gained a line or two each, no refactor.
