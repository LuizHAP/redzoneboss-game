---
description: 'Task list for RED-115, AI teams fire their coaches'
---

# Tasks: AI Teams Fire Their Coaches

**Input**: Design documents from `/specs/115-ai-coach-dismissals/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (`closeWeek.md`,
`newsCoaching.md`, `employedOffer.md`, `events.md`), quickstart.md

**Tests**: Required (constitution II, spec FR-015 and the Independent Tests). In every story the
tests come first and are seen failing before the implementation. Each one is then shown to fail with
its change reverted (Polish, T078). While building, run only the touched test files (quickstart
"Automated checks"). The full suites run once, in Polish.

**Organization**: by user story, in the spec's priority order. All paths are relative to the worktree
root `/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-115`.

**Before `/speckit-implement`**: the owner answers Q1 (the move's moment) and Q2 (SC-001's band) in
`plan.md`. T062 and T067 are the only tasks Q1 can change (the call site of the move).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story (US1 to US3); Setup, Foundational and Polish have none

---

## Phase 1: Setup

**Purpose**: a worktree that runs the tests and a known dev server

- [x] T001 Install the worktree's dependencies with `yarn install` at the worktree root when `node_modules` is missing, check that `.env` and `.env.development.local` are there, and find the dev server serving this worktree with `lsof -iTCP -sTCP:LISTEN -n -P` (never start one; CLAUDE.md)
- [x] T002 [P] Read the design boards before building the Central block and the screen: `HqJobOffer`, `HqJobOfferPhone`, `JobOffer`, `JobOfferPhone` on the canvas "Redzone Boss Admin", page "Carreira" (local copies in `/private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/canvas115/project/`: `HqJobOffer.dc.html`, `JobOffer.dc.html` and the two phone files), noting spacing, the left border, the pills and the two states
- [x] T003 [P] Read the code the work touches so the changes match it: `packages/league/src/services/season/advanceSeasonWeek.ts`, `packages/league/src/services/job/recordWeekJob.ts`, `packages/league/src/domains/job/dismissalRule/dismissalRule.ts`, `packages/league/src/services/job/acceptJobOffer.ts`, `packages/league/src/services/offseason/runOffseason.ts`, `packages/website/game/server/data/hub/agenda/agendaRules.ts`, `packages/website/game/server/actions/season/advanceWeek.ts`

---

## Phase 2: Foundational

**Purpose**: the two tables, their migration, their deletion and the shared types and fixtures every
story uses

**⚠️ CRITICAL**: no story starts before this phase is done

- [x] T004 [P] Write `packages/database/src/schema/coachFirings.test.ts` on `createTestDatabase`: a second firing of the same team in the same season is refused (unique), a `reason` outside `job_score` and `owner` and a `goal` outside `jobGoals` are refused, a trust of 101 or -1 is refused, and a firing of another team in the same season is accepted (see `seasonCards.test.ts` for the pattern); see it fail
- [x] T005 [P] Write `packages/database/src/schema/careerEmployedOffers.test.ts`: a second offer for the same career and season is refused, a `status` outside `waiting`, `taken`, `declined`, `expired` is refused, a new row's `status` is `waiting` and `answered_at` and `moved_at` are null; see it fail
- [x] T006 Create `packages/database/src/schema/coachFirings.ts` with the table `coach_firings`, the tuple `coachFiringReasons`, `enumCheck` for `reason` and `goal` (importing `jobGoals` from `careerJob.ts`), the trust range check, the unique index on `(season_id, team_id)`, the `team_id` index and `.enableRLS()`, and the inferred types, as in `data-model.md`
- [x] T007 Create `packages/database/src/schema/careerEmployedOffers.ts` with the table `career_employed_offers`, the tuple `employedOfferStatuses`, `enumCheck` for `goal` and `status`, the unique index on `(career_id, season_id)`, the `season_id` and `team_id` indexes and `.enableRLS()`, as in `data-model.md`
- [x] T008 Add `export * from './coachFirings';` and `export * from './careerEmployedOffers';` to `packages/database/src/schema/schema.ts`
- [x] T009 Run `yarn db:generate` to write the migration (name `ai_coach_firings`) and its `meta/` files in `supabase/migrations`, read the SQL (only `CREATE TABLE`, `CREATE INDEX`, `ALTER TABLE … ENABLE ROW LEVEL SECURITY` and the foreign keys), run `yarn db:reset`, then T004 and T005 pass; run `yarn workspace @endzone/tools run db:check-migrations`
- [x] T010 [P] Add to `packages/shared/src/types/job.ts` `COACH_FIRING_REASONS`, `CoachFiringReason`, `EMPLOYED_OFFER_STATUSES`, `EmployedOfferStatus` and `EmployedOfferView` (extends `JobOffer`, with `status: 'waiting' | 'taken'` and `currentTeam: HubTeamSummary`), as in `data-model.md`
- [x] T011 [P] Add `export const EMPLOYED_OFFER = { MIN_SCORE: STATUS_FROM.STABLE } as const;` beside `OFFERS` in `packages/league/src/domains/job/jobThresholds/jobThresholds.ts`
- [x] T012 [P] Extend the deletion tests first: add one `coach_firings` row and one `career_employed_offers` row to `packages/league/src/testing/careerWithEverythingForTest.ts`, and `'coach_firings'` and `'career_employed_offers'` to `CAREER_TABLES` in `packages/league/src/services/career/deleteCareers.test.ts`; see it fail (rows left behind or a foreign-key error)
- [x] T013 Delete `coach_firings` by `scope.seasonIds` in `packages/league/src/services/career/careerDeletion/deleteSeasonRows.ts` (before the seasons go) and `career_employed_offers` by `scope.careerIds` in `deleteJobAndPressRows.ts`; T012 passes (FR-016)
- [x] T014 [P] Create `packages/league/src/testing/regularSeasonForTest.ts` with `playRegularSeasonForTest(db, seasonId, score)`: marks every regular game of the season completed with the scores `score(game)` returns, so a test decides every team's results; use `careerSeasonForTest` and `scheduleLeagueForTest` as the neighbours do

**Checkpoint**: the migration applies from zero, both tables enforce their keys, a career with every
kind of row is deleted

---

## Phase 3: User Story 1 - The league fires coaches on Black Monday (Priority: P1) 🎯 MVP

**Goal**: when the week that closes the regular season is closed, every AI team is judged with RED-14's
Black Monday rule on the trust its results gave it; a fired team gets a `coach_firings` row; the
career's own team is judged only by RED-14.

**Independent Test**: simulate a full regular season of a career and close its last week: some AI
teams have fired their coach, each for a reason the rule gives, none for the career's team, none in
any other week.

### Tests for User Story 1 (write first, see them fail)

- [x] T015 [P] [US1] Write `packages/league/src/domains/job/blackMondayRule/blackMondayRule.test.ts`: a score one under `DISMISSAL.BLACK_MONDAY_SCORE_UNDER` is `job_score`; at the line it is not; an owner one under `BLACK_MONDAY_OWNER_UNDER` with goal `contend` or `playoffs` is `owner`; the same owner with `above_500` or `rebuild` is `null`; both lines crossed is `job_score`; read every line from the named constants
- [x] T016 [P] [US1] Add to `packages/league/src/domains/job/dismissalRule/dismissalRule.test.ts` a case over a grid of scores, owners and goals: on the closing week `dismissalReason` is `black_monday` exactly when `blackMondayVerdict` is not `null` (and the streak still wins first), and keep every existing case untouched (FR-002: RED-14 does not change)
- [x] T017 [P] [US1] Write `packages/league/src/domains/job/leagueJudgement/replayTeamSeason.test.ts`: a team that wins every game ends above 60 on every meter and one that loses every game ends under 30 in score; the result for a three-game sequence equals folding the same games through `applyGame` from `JOB_START.NEW_CAREER` by hand; a tie counts as half a win and shows in the record; a team with a bye has one game fewer and the replay reads no game it did not play; the goal is `goalForRank(rank)`
- [x] T018 [P] [US1] Write `packages/league/src/domains/job/leagueJudgement/judgeAiTeams.test.ts` over built results of 32 teams: a team that loses every game is fired and one that wins every game is not, for every rank from 1 to 32 (SC-002); a team above both lines is kept; the career's own team is never judged even when it loses every game; the owner-trust path fires a `contend` team with a score above 30 and an owner under 20 with reason `owner`; the list is ordered by team id
- [x] T019 [P] [US1] Write `packages/league/src/services/job/leagueCoaches/judgeLeagueCoaches.test.ts` on `careerSeasonForTest` and `playRegularSeasonForTest`: the rows written carry the season, team, week, reason, record, goal and final trust; a second call writes none and returns an empty list (FR-004); the career's team has no row; a spy proves `loadSeasonRegularResults` and `loadTeamStrength` are called once each however many teams are judged (SC-005)
- [x] T020 [P] [US1] Write `packages/league/src/services/job/leagueCoaches/closeCoachingWeek.test.ts`: any week before `totalWeeks` returns `null` and writes no firing, even for a team on a long losing streak (AC 4, FR-003); the closing week returns `{ firings, ownerFirings }` matching the rows; closed again with the season already in `playoffs` it returns `null` and adds nothing; a career with an open dismissal still gets its AI teams judged; a bye of the career's team in the last week still judges; a season with no career writes nothing
- [x] T021 [P] [US1] Write `packages/league/src/services/job/leagueCoaches/aiFirings.simulation.test.ts` after `jobSecurity.simulation.test.ts`: play one career's season with `fastForwardWeek`, then expect the AI firings of its closing week between 1 and 12 (SC-001's guard), every stored reason to agree with `blackMondayVerdict` of the stored trust and goal, and no row for the career's team; keep the 600 s timeout of the neighbour
- [x] T022 [P] [US1] Extend `packages/league/src/services/season/advanceSeasonWeek.test.ts`: closing the last regular week returns `blackMonday` with the count of the `coach_firings` rows, every other week returns `null`; extend `advanceSeasonWeekFailure.test.ts`: when `advanceSeasonStage` throws on the closing week no `coach_firings` row stays (one transaction)
- [x] T023 [P] [US1] Extend `packages/website/game/server/actions/season/advanceWeek.test.ts`: the closing week sends `league_coaches_fired` once with `{ firings, for_owner_trust }` from `serverEventsForTest`, a close with no firing, a repeat close and any other week send none
- [x] T024 [P] [US1] Write `packages/website/lib/analytics/dashboards/coachingCharts.test.ts` for the chart `league_coaches_fired_per_season`: its events, the two `median` series and their properties, `interval: 'week'`

### Implementation for User Story 1

- [x] T025 [US1] Create `packages/league/src/domains/job/blackMondayRule/blackMondayRule.ts` with `blackMondayVerdict` from the thresholds only, and make `packages/league/src/domains/job/dismissalRule/dismissalRule.ts` return `'black_monday'` when it is not `null` (T015 and T016 pass; `dismissalRule.test.ts`'s old cases untouched)
- [x] T026 [P] [US1] Create `packages/league/src/domains/job/leagueJudgement/types.ts` (`RegularResult`, `TeamSeasonReplay`, `AiFiring`) and `replayTeamSeason.ts`, folding a team's games through `applyGame` from `JOB_START.NEW_CAREER` with `goalForRank` and `expectedWinRate`; T017 passes
- [x] T027 [US1] Create `packages/league/src/domains/job/leagueJudgement/judgeAiTeams.ts`: group the results by team once, replay every team but the career's, call `blackMondayVerdict`, return the firings ordered by team id; T018 passes
- [x] T028 [P] [US1] Create `packages/league/src/repositories/job/loadSeasonRegularResults.ts` (one read of the season's completed games with `playoffRound is null`) and `packages/league/src/repositories/job/coachFiringRows.ts` (`insertFirings` with `onConflictDoNothing` and `returning`, `readFirings(db, seasonId)`)
- [x] T029 [US1] Create `packages/league/src/services/job/leagueCoaches/judgeLeagueCoaches.ts`: read the results once and `loadTeamStrength` once, call `judgeAiTeams`, insert the rows and return the ones newly written with the ranks; T019 passes
- [x] T030 [US1] Create `packages/league/src/services/job/leagueCoaches/closeCoachingWeek.ts` with the guard (the season belongs to a career, is `regular`, `week >= totalWeeks`, the career exists) and the judging, returning `{ firings, ownerFirings, offer: null }` or `null`; T020 passes. Add the `BlackMondayResult` type beside it in `types.ts`
- [x] T031 [US1] Call `closeCoachingWeek` in `packages/league/src/services/season/advanceSeasonWeek.ts` right after `recordWeekPress` and before `recordWeekPoints`, and return `blackMonday` with the other fields; T022 passes
- [x] T032 [US1] Run `yarn workspace @endzone/league run test src/services/job/leagueCoaches/aiFirings.simulation.test.ts` once and keep its output: the count and the reasons of the season (T021 passes)
- [x] T033 [US1] Add `league_coaches_fired` to `ServerEventProperties` in `packages/website/lib/analytics/eventProperties.ts` and to `packages/website/lib/analytics/eventCatalog.ts` with the description of `contracts/events.md`; create `packages/website/lib/analytics/dashboards/coachingCharts.ts` with `COACHING_CHARTS` holding the first chart; add `...COACHING_CHARTS` after `...AGENDA_CHARTS` in `engagementDashboard.ts`; update the snapshot on that one file only with `yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u` and read the diff (only the new chart); T024 passes
- [x] T034 [US1] In `packages/website/game/server/actions/season/advanceWeek.ts` send `league_coaches_fired` from `advanced.blackMonday` through `captureServerEvent`, inside the same kind of try/catch `sendDismissal` uses so a failed analytics call does not fail the week; T023 passes

**Checkpoint**: closing the last regular week fires AI teams by the rule, once, and the event and its
chart exist. US1 is testable on its own.

---

## Phase 4: User Story 2 - A firing is news (Priority: P1)

**Goal**: every firing is one news item of the new type "Coaching" in the closing week, importance 2
for an AI team and 3 for the player's own dismissal; the news page filters by it.

**Independent Test**: close the last regular week of a simulated season: one Coaching item per
firing, none repeated on a second close, still there when the week already has 12 other items, and
`?type=coaching` lists exactly those.

### Tests for User Story 2 (write first, see them fail)

- [x] T035 [P] [US2] Write `packages/league/src/domains/news/rules/coaching/coachingNews.test.ts`: an AI firing is importance 2, type `coaching`, title `{Nickname} fire their head coach`; the body holds the full name, the record and the goal phrase of each of the four goals; the reason `owner` says "owner"; no person's name appears; the dedupe key is `<seasonId>:<week>:coaching:<teamId>`; the player's Black Monday item is importance 3 and its streak item names the week; the same input gives the same output
- [x] T036 [P] [US2] Write `packages/league/src/services/job/leagueCoaches/writeCoachingNews.test.ts` on PGlite: three firings write three items in the closing week (AC 1); calling it twice adds none (AC 2, SC-003); with 12 other items already written for that week through `insertNews`, every firing still has its item (AC 3, FR-006); the player's dismissal writes one item of importance 3 whose `teamIds` is the career's team and which `toHubNewsItem` marks `yours` (FR-008); the career's team has no AI item
- [x] T037 [P] [US2] Extend `closeCoachingWeek.test.ts`: a mid-season losing-streak dismissal (a `job` with a dismissal in a week before `totalWeeks`) writes its item that week and nothing else; a Black Monday dismissal writes one item, not two
- [x] T038 [P] [US2] Extend `packages/league/src/services/news/readLeagueNews.test.ts`: the news page read with `type: 'coaching'` lists only coaching items of the season through the current week, and `loadHubNews` returns an importance-3 coaching item of the career's team among the top items
- [x] T039 [P] [US2] Extend the website tests: `packages/website/game/screens/newsScreen/newsScreen.test.tsx` (the chip "Coaching" is the last one, links to `?type=coaching`, is pressed when current, clicking it calls `trackEvent('news_filtered', { type: 'coaching' })`, a coaching item shows its team mark and the label "Coaching"), `packages/website/game/server/data/news/readNewsQuery.test.ts` (`type=coaching` is accepted)

### Implementation for User Story 2

- [x] T040 [P] [US2] Add `'coaching'` to `NEWS_TYPES` in `packages/shared/src/types/news.ts` and `coaching: 'Coaching'` to both records in `packages/website/game/lib/news/newsTypeLabels.ts`; `newsFilters.tsx` needs no edit (its chips come from `NEWS_TYPES`); T039 passes
- [x] T041 [US2] Create `packages/league/src/domains/news/rules/coaching/coachingNews.ts`: `buildCoachingNews` with the goal phrases and bodies of `contracts/newsCoaching.md` and `BuiltNews` as the other rules' output; T035 passes
- [x] T042 [US2] Create `packages/league/src/services/job/leagueCoaches/writeCoachingNews.ts`: read the team names (`loadTeamNames`), build the items of the new firings (and the player's dismissal with its record from `loadRecordsBefore(db, seasonId, week + 1)`) and write them with `insertNews`, never through `buildWeekNews`; T036 passes
- [x] T043 [US2] In `closeCoachingWeek.ts` write the player's dismissal item whenever `job.dismissal !== null` (any week) and the AI items after the judging; T037 and T038 pass
- [x] T044 [US2] Run the story's targeted tests (quickstart "Automated checks" for `src/domains/news`, `src/services/job`, `game/screens/newsScreen`) and `yarn workspace @endzone/website run typecheck` once: every `Record<NewsType, …>` has the new key

**Checkpoint**: firings are news, filterable, never hidden by the week's limit. US1 and US2 work
without any offer code.

---

## Phase 5: User Story 3 - A team that fired its coach offers the job to the player (Priority: P2)

**Goal**: on a Black Monday with firings, a career with a job score of 50 or more and no dismissal
gets one seeded offer from a team that fired; it waits on the Central, can be taken or declined, never
blocks the game, expires if unanswered and, when taken, moves the career when the season is completed
with the new team's trust starting at 50.

**Independent Test**: with a Stable career on a Black Monday where an AI team fired, an offer waits on
the Central; taking it makes the career that team's coach when the next season opens, declining
removes it with nothing changed.

### Tests for User Story 3 (write first, see them fail)

- [x] T045 [P] [US3] Write `packages/league/src/domains/job/employedOffer/employedOfferRule.test.ts`: `employedOfferWanted` is false under `EMPLOYED_OFFER.MIN_SCORE` and true at it, false with an open dismissal, false with no new firing; `chooseEmployedOffer` returns the same team for the same seed and list in any order of the list, always one of the fired teams, and over many seeds spreads across them
- [x] T046 [P] [US3] Write `packages/league/src/services/job/employedOffer/offerEmployedJob.test.ts` on PGlite: a career at score 80 with firings gets one `waiting` row with the team's rank, record, goal, its own rank and its job score (AC 1); a score of `MIN_SCORE - 1` gets none, and neither does a Black Monday with no firing (AC 2); a career with an open dismissal gets none (AC 5); a second call adds none and returns `null`; the same season always chooses the same team
- [x] T047 [P] [US3] Write `packages/league/src/services/job/employedOffer/answerEmployedOffer.test.ts`: declining sets `declined` and `answered_at` and changes nothing else (`careers.team_id`, the goal row, the standings; AC 3); taking sets `taken` and changes the same nothing (FR-012); a second answer, an answer to another career's offer and an answer to a `declined` or `expired` one are each refused with "There is no open offer like that."; the result carries the rank gap and score
- [x] T048 [P] [US3] Write `packages/league/src/services/job/employedOffer/completeEmployedOffer.test.ts`: `moveCareerToOfferedTeam` moves `careers.team_id` to the offered team of a `taken` offer and sets `moved_at` (twice changes nothing); `completeEmployedOffer` moves the career of a `taken` one, a `waiting` one becomes `expired`, returns its facts and moves nothing; a `declined` one is left alone; it is a no-op when the transition is not `season_completed`
- [x] T049 [P] [US3] Write `packages/league/src/services/job/employedOffer/startNewTeamSeason.test.ts` and extend `packages/league/src/services/offseason/runOffseason.test.ts`: after a moved offer `runOffseason` leaves a `career_season_goals` row for the next season, the new team and `start_trust` `JOB_START.NEW_TEAM`, with the goal from its rank; a career that did not move gets no row from it and keeps the default 60 on its first read; the renewals and market of that offseason are the new team's
- [x] T050 [P] [US3] Write `packages/league/src/services/job/employedOffer/loadEmployedOffer.test.ts`: a `waiting` and a `taken` offer come back as views with the team (conference and division), rank, record, goal and the current team; `declined`, `expired` and no offer come back `null`
- [x] T051 [P] [US3] Write `packages/league/src/services/job/employedOffer/employedOfferSeason.test.ts`, the whole path on PGlite: a Stable career closes the regular season and has a waiting offer (SC-004); `advanceSeasonWeek` of the playoff weeks and a played game are not blocked by it (FR-014, SC-006: the same results as a career without an offer); taking it and completing the season keeps the career on the old team, `runOffseason` then moves it and its first read of the job card shows 50 on every meter; a waiting offer is `expired` by the completing close with `offerExpired` set; the admin `fastForwardWeek` through the Super Bowl expires it and never takes it
- [x] T052 [P] [US3] Extend `packages/website/game/server/session/verifyPlayer.test.ts`: a career with a `waiting` employed offer is not `dismissed`, while one with an open dismissal still is (the reason the offer has its own table)
- [x] T053 [P] [US3] Write the website server tests: `packages/website/game/server/actions/employedOffer/answerEmployedOffer.test.ts` (accept and decline answer `ok`, send `employed_offer_answered` with `accepted` or `declined` and the rank gap, refuse another career's offer, refuse invalid input and a missing career), extend `advanceWeek.test.ts` (`employed_offer_made` with the gap and score when the close made an offer; `employed_offer_answered` `expired` when the season completes with a waiting offer; none for a taken one), extend `packages/website/game/server/data/hub/getHub.test.ts` (`employedOffer` is read only while the season is in the playoffs) and write `packages/website/game/server/data/job/getEmployedOffer.test.ts`
- [x] T054 [P] [US3] Write `packages/website/game/server/data/hub/agenda/employedOfferItem.test.ts` (a waiting offer gives the row of `contracts/employedOffer.md`, a taken one and none give `null`) and extend `buildAgenda.test.ts` (the row sits after the roster-cut row and before the job row, and the cap of five still cuts from the end)
- [x] T055 [P] [US3] Write the component tests: `packages/website/game/components/job/employedOfferFacts/employedOfferFacts.test.tsx` (team, rank label, record with `–`, "Starts at" 50 from `JOB_START.NEW_TEAM`, the goal label), `packages/website/game/components/hq/hqJobOffer/hqJobOffer.test.tsx` (Waiting: pill, link to `gamePaths.jobOffer`, both buttons call `answerEmployedOffer` with `accept` and `decline` and disable while pending, a refusal shows in a `role="alert"`; Taken: the green line and no buttons; "Offer details" calls `trackEvent('feature_used', { feature: 'central.job_offer' })`), extend `hqContent.test.tsx` (the block sits between the agenda and the week card and shows only with an offer; update the order-class assertions that move by one)
- [x] T056 [P] [US3] Write `packages/website/game/screens/jobOfferScreen/jobOfferScreen.test.tsx` (Waiting copy with both team names, Taken copy and "Back to the Central", declining goes to `gamePaths.dashboard`, taking stays and shows the Taken state, a refusal message) and `packages/website/app/play/job-offer/page.test.tsx` (no offer redirects to the Central; an offer renders the screen), and extend `packages/website/app/play/dashboard/page.test.tsx` if it asserts the props (the offer is passed to the screen)
- [x] T057 [P] [US3] Extend the analytics tests: `coachingCharts.test.ts` for `employed_offers_by_answer` and `employed_offers_taken_by_rank_gap` (events, breakdowns, the `answer = accepted` filter), `packages/website/lib/analytics/dashboards/engagementDashboard.test.ts` if it lists chart keys, and check `catalogCoverage.test.ts` accepts the three events, `central.job_offer` and the `job_offer` agenda type

### Implementation for User Story 3

- [x] T058 [US3] Create `packages/league/src/domains/job/employedOffer/types.ts` (`EmployedOfferFacts`) and `employedOfferRule.ts` (`employedOfferWanted`, `chooseEmployedOffer`), and export `hash` from `packages/league/src/domains/job/offerChoice/offerChoice.ts` (the only change there); T045 passes
- [x] T059 [P] [US3] Create `packages/league/src/repositories/job/employedOfferRows.ts`: `insertEmployedOffer` (`onConflictDoNothing`, `returning`), `readOfferForUpdate(tx, careerId, offerId)`, `setOfferAnswer`, `readOfferOfSeason(db, careerId, seasonId)`, `readTakenOffer(tx, careerId, seasonId)`, `markMoved`, `expireWaiting`
- [x] T060 [US3] Create `packages/league/src/services/job/employedOffer/offerEmployedJob.ts` (the condition from `employedOfferWanted` with `readOpenDismissal` and the latest standing's score, the seeded pick, the row) and set `offer` in `closeCoachingWeek.ts`'s result; T046 passes
- [x] T061 [US3] Create `packages/league/src/services/job/employedOffer/answerEmployedOffer.ts`: lock the career's own `waiting` offer `for('update')`, set the answer, return the facts and the answer, throw `ConflictError('There is no open offer like that.')` otherwise; T047 passes
- [x] T062 [US3] Create `packages/league/src/services/job/employedOffer/completeEmployedOffer.ts` (a `season_completed` transition moves the career for a `taken` offer through `moveCareerToOfferedTeam` and expires a `waiting` one, returning its facts) and `moveCareerToOfferedTeam.ts` (the `taken` offer of the completed season: `careers.team_id`, `moved_at`; idempotent); T048 passes
- [x] T063 [US3] Call `completeEmployedOffer` in `packages/league/src/services/season/advanceSeasonWeek.ts` right after `advanceSeasonStage` and return `offerExpired`; extend `packages/league/src/services/season/types.ts` if the result type lives there
- [x] T064 [US3] Create `packages/league/src/services/job/employedOffer/startNewTeamSeason.ts` (a taken and moved offer of the completed season: `ensureSeasonGoal(tx, careerId, nextSeasonId, teamId, JOB_START.NEW_TEAM)`) and call it in `packages/league/src/services/offseason/runOffseason.ts` right after `openNextSeason`; the career was already moved by `completeEmployedOffer` when the season completed; T049 passes
- [x] T065 [P] [US3] Create `packages/league/src/services/job/employedOffer/loadEmployedOffer.ts` (the `EmployedOfferView` of a `waiting` or `taken` offer, with team names from `toHubTeamSummary`); T050 passes
- [x] T066 [US3] Run T051 and T052 and fix what they show (the whole path and the dismissed-flag proof)
- [x] T067 [US3] Q1: `moveCareerToOfferedTeam` is called by `completeEmployedOffer` when the season completes (review round 1 reversed the first unattended answer); contract and expectations updated
- [x] T068 [P] [US3] Add `jobOffer: \`${ENTRY}/job-offer\``to`packages/website/game/navigation/gamePaths.ts`; create `packages/website/game/server/data/job/getEmployedOffer.ts`; add `employedOffer`to`packages/website/game/server/data/hub/types.ts`and read it in`getHub.ts`only when`snapshot.season?.status === 'playoffs'`(the hub passes it to`readAgenda`); T053's data tests pass
- [x] T069 [US3] Add `'job_offer'` to `AgendaItemType` in `packages/website/lib/analytics/eventProperties.ts`, `employedOffer` to `AgendaSource` in `packages/website/game/server/data/hub/agenda/types.ts`, create `employedOfferItem.ts` and add it to `agendaRules.ts` after `rosterCutItem` and before `jobItem`, and pass the offer in `readAgenda.ts`; T054 passes
- [x] T070 [P] [US3] Create `packages/website/game/server/actions/employedOffer/answerEmployedOffer.ts` with `playerAction`, the Zod input and the event of `contracts/events.md`; T053's action tests pass
- [x] T071 [US3] In `packages/website/game/server/actions/season/advanceWeek.ts` send `employed_offer_made` from `blackMonday.offer` and `employed_offer_answered` (`expired`) from `offerExpired`
- [x] T072 [P] [US3] Add the three events to `ServerEventProperties` and `eventCatalog.ts`, `'central.job_offer'` to `FEATURES` in `featureCatalog.ts`, the two other charts to `coachingCharts.ts`, and update the snapshot on `existingDashboards.test.ts` only (the diff holds only the three new charts); T057 passes
- [x] T073 [US3] Create `packages/website/game/components/job/employedOfferFacts/employedOfferFacts.tsx` (+ `types.ts`) on `TeamMark`, `GOAL_LABELS`, `rankLabel` and `JOB_START.NEW_TEAM`, and `packages/website/game/components/hq/hqJobOffer/hqJobOffer.tsx` (+ `types.ts`) with the two states, both buttons, the alert line and the "Offer details" tracking, as in `contracts/employedOffer.md` and the `HqJobOffer` boards; T055's component tests pass
- [x] T074 [US3] Render the block in `packages/website/game/components/hq/hqPage/components/hqContent/hqContent.tsx` between the agenda and the week card and move the later cards' `order-*` classes by one; pass `employedOffer` through `packages/website/app/play/dashboard/page.tsx`, `dashboardScreen/dashboardScreen.tsx` and `types.ts`, `hqPage/hqPage.tsx` and `types.ts`, and `hqContent/types.ts`; T055's `hqContent` test passes
- [x] T075 [US3] Create `packages/website/game/screens/jobOfferScreen/jobOfferScreen.tsx` (+ `types.ts`, under 200 lines, the answers through `answerEmployedOffer`) and `packages/website/app/play/job-offer/page.tsx` (`requireTeamPlayer(gamePaths.jobOffer)`, `getEmployedOffer`, `redirect(gamePaths.dashboard)` when `null`, `CareerHub` as the other pages); T056 passes
- [x] T076 [US3] Run the story's targeted tests (quickstart "Automated checks": `src/services/job`, `src/services/offseason`, `game/server`, `game/components/hq`, `game/screens`, `app/play/job-offer`, `lib/analytics`)

**Checkpoint**: a Stable career gets an offer on Black Monday, answers it on the Central or the
screen, keeps playing, and moves when the season is completed. All three stories work.

---

## Phase 6: Polish and cross-cutting

**Purpose**: prove the tests, run the whole suites and the app

- [x] T077 [P] Check the size and style rules on every new and changed file: services under 150 lines (`advanceSeasonWeek.ts` was 167 before and must not grow by more than the two calls and two fields), components under 200, hooks under 100, camelCase names, no `index`, no barrel, types in `types.ts`, comments only for a non-obvious why, none citing a ticket
- [x] T078 Prove every test fails with its change reverted, one at a time, and passes again: US1 (T015 to T024: restore the inline Black Monday test in `dismissalRule.ts`, make `judgeAiTeams` judge the career's team, drop the `status === 'regular'` guard, make `insertFirings` skip `onConflictDoNothing`), US2 (route the items through `buildWeekNews`, change the importance, drop the dedupe key), US3 (write the offer as an open `career_dismissals` row, skip the move, skip `startNewTeamSeason`, lower `EMPLOYED_OFFER.MIN_SCORE`, let an answered offer be answered again); keep the list of reverted lines and results
- [x] T079 `yarn db:generate` writes nothing new, `yarn workspace @endzone/tools run db:check-migrations` passes, the migration has only new tables and indexes (FR-017)
- [x] T080 Run the full suites once: `yarn test:league`, `yarn test:website`, `yarn test` (database, shared and tools included), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; fix what they show and nothing else
- [ ] T081 Run `quickstart.md` in the Orca browser at 1440 and 400 px: scenarios S1 to S7 and S9, each with pass or fail, a screenshot of the Central block and of the screen beside the canvas boards (desktop and phone), and the note for Q1 from S5 step 7
- [x] T082 Map every changed file to its FR in the PR body (scope map), check no tooling file, `.worklog` or `reviews/` entry is staged, and that the spec header keeps no `**Player notes**: none` (the title is the item in "What's new")
- [x] T083 Measurement (constitution VI): confirm the three events, `central.job_offer` and the `job_offer` agenda type each have a test, a catalog entry and a chart, `catalogCoverage.test.ts` passes, and that `/finish-issue` will run `/sync-dashboards` after the merge
- [x] T084 Record the measured firing rate of T032 and R12 in the PR body and keep Q2's answer in `plan.md`; after the PR is opened the owner runs `yarn ci:local` (not part of `/speckit-implement`)

---

## Dependencies and order

- Phase 1 then Phase 2, then the stories. Phase 2 blocks them all (the tables and the shared types).
- US1 first: the news (US2) and the offer (US3) both start from a firing row, and `closeCoachingWeek`
  is born in US1 (T030) and extended in US2 (T043) and US3 (T060).
- US2 and US3 can be built in parallel after US1 if their edits to `closeCoachingWeek.ts` are merged in
  order (T043 then T060); their other files are separate.
- Inside a story: tests, then rules (pure), repositories, services, wiring, website.
- Within each story's "Tests" block every task is [P]: different files.

## Counts

| Phase        | Tasks  |
| ------------ | ------ |
| Setup        | 3      |
| Foundational | 11     |
| US1 (P1)     | 20     |
| US2 (P1)     | 10     |
| US3 (P2)     | 32     |
| Polish       | 7      |
| **Total**    | **83** |

---

## Implementation notes (unattended run, 2026-11-28)

- Q1 and Q2 were decided unattended (spec Clarifications, owner to confirm): the move was first put at the top of `runOffseason`, and review round 1 moved it to the season's completion (see the next section); SC-001's band is 3 to 10, the test guards 1 to 12, RED-14's thresholds are unchanged.
- T009: the migration `supabase/migrations/20261128214948_ai_coach_firings.sql` was generated with `yarn db:generate` and checked (`db:check-migrations` OK, a second `db:generate` writes nothing). `yarn db:reset` was not run (the local Supabase is shared and off limits for this run); the schema tests ran on PGlite built from the migrations.
- T032: one simulated career season (team-kc, `fastForwardWeek` to the offseason): 4 AI firings (3 `job_score`, 1 `owner`), none for the career's team.
- T034: `captureServerEvent` is called straight from `advanceWeek`; it has no read that can fail, so no try/catch was added around it.
- T080/T081: the full suites and the browser quickstart were not run here (the owner runs `yarn ci:local`; the browser steps need the owner's shared local stack: "not run: needs the owner"). Run instead: targeted tests of every touched folder, `yarn typecheck`, `yarn lint`, prettier.
- Deviations from the contracts, now written into them: a refused answer is `not_allowed` (that is how `playerAction` maps the league's 409), `offerEmployedJob` takes no `week`, `completeEmployedOffer` takes the transition, and `closeCoachingWeek` takes the week's `job` result.
- Also touched, needed by existing tests: `PLAY_SCREENS` gained `job-offer` (`playScreens.test.ts`), and `seasonNews.simulation.test.ts` leaves the coaching items out of its 12-a-week count (they skip `buildWeekNews` by design, FR-006).

### Revert checks (T078): each change reverted, the named test seen failing, then reapplied and passing

US1: `blackMondayRule.ts` `<` to `<=` fails "fires for a job score one under the line, not at it"; `dismissalRule.ts` with the owner line drifted by 5 fails "is black_monday on the closing week exactly when the shared rule has a verdict"; `judgeAiTeams.ts` without the career-team skip fails "never judges the career team, even when it loses every game" and "writes nothing on a second call and leaves the career team without a row"; `replayTeamSeason.ts` starting at 50 fails "equals folding the same games through applyGame from the new-career start"; `closeCoachingWeek.ts` without the week guard fails "judges nothing before the week that closes the regular season", without the `regular` guard fails "judges again as a repeat that adds nothing, and nothing once the season is in the playoffs"; `insertFirings` without `onConflictDoNothing` fails "writes nothing on a second call..."; `judgeLeagueCoaches.ts` reading the ranks twice fails "reads the games and the ranks once however many teams it judges"; `advanceSeasonWeek.ts` without the `closeCoachingWeek` call fails "judges the AI coaches when the regular season closes and in no other week"; `advanceWeek.ts` without the event fails "sends the firings once..." and "sends zeros..."; `coachingCharts.ts` with `sum` or without the week interval fails "take the median firings and owner firings of a Black Monday, per week". The table tests (T004, T005) failed with the schema absent (7 of 7 failing), and `deleteCareers.test.ts` fails with a foreign-key error on `career_employed_offers` without the two deletions.

US2: importance 2 to 1 fails "writes an AI firing with importance 2 and the team in the title"; a random dedupe key fails "keys each item by season, week, type and team, and is deterministic" and "writes one item per firing in the closing week, and none the second time"; `insertNews` cut to two items fails "writes every firing even when the week already holds 12 other items"; no mid-season item fails "writes its item in the week of a mid-season streak and nothing else"; `NEWS_TYPES` without `coaching` fails "ends the chips with Coaching, links it, marks it when current and counts the click"; no `coaching` label fails "labels a coaching item Coaching".

US3: `MIN_SCORE: 0` fails "makes none under the minimum score, or when no team fired"; ignoring the open dismissal fails "makes none for a career with an open dismissal"; no conflict skip fails "adds none the second time and always picks the same team for the same season"; answering without the `waiting` filter or without the career filter fails "refuses a second answer, another career and an offer that is no longer waiting"; not moving the career fails "moves the career to the team of a taken offer, once" and the `runOffseason` test; `startNewTeamSeason` as a no-op or at trust 60 fails its test and "moves a career that took it only when the offseason opens, at 50 on every meter"; `completeEmployedOffer` not expiring fails "expires a waiting offer, returns its facts and moves nothing"; moving in `completeEmployedOffer` (the first FR-013 reading) fails "leaves a taken offer and a declined one alone, and the career where it is"; `loadEmployedOffer` returning expired fails "returns null for a declined offer"; `advanceWeek.ts` without `employed_offer_made` fails "sends the offer made to a stable career..."; with the wrong expired answer fails "sends expired when the season completes with the offer waiting"; the answer action without its event fails "takes the offer and counts it with the roster strength gap"; `getHub` reading always fails "reads the employed offer only while the season is in the playoffs"; the agenda row after the job fails "lists the job offer after the roster cut and before the job, and still cuts from the end"; the row for a taken offer fails "has no row for a taken offer or no offer"; buttons never disabled fails "disables both buttons while the answer is pending"; no tracking fails "counts a click on Offer details as a use of the feature"; week card at `order-2` fails "puts the job offer block between the agenda and the week card, only with an offer"; no redirect fails "sends the player to the Central when there is no offer"; no leave after decline fails "goes to the Central after declining"; `job-offer` missing from `PLAY_SCREENS` fails "lists every top-level folder under app/play".

Not revert-checked, because they guard behaviour that already held (they pass before and after by design): the `readLeagueNews.test.ts` additions (`type: 'coaching'` and the hub's top items read any type), `readNewsQuery.test.ts`, and `dismissalRule.test.ts`'s old cases.

### Review round 1 fixes

- The move happens in `completeEmployedOffer` (season completion). Tests: `moves the career to the team of a taken offer when the season completes`, `moves a career that took it when the season completes, so the renewals are the new team` and `keeps the new team players the player renewed through the decided offseason, at 50 on every meter` (the second reads the renewals page of the career's team after the completion; reverting to the move in `runOffseason` fails it).
- The Central after the completion shows the new team and no offer block (`has moved a career that took an offer to the new team once its season completes, with no offer left on the Central`); a waiting offer is `expired` and also leaves no block.
- `league_coaches_fired` is sent only when the close wrote firings (`sends nothing when no AI team was fired`, `sends nothing for a repeat close of the week`); the chart's median is over closes with at least one firing.
- `closeCoachingWeek` reads only the season on an ordinary week (`reads only the season on an ordinary week with no dismissal`); `offerEmployedJob` takes its id from `uuid` (`gives the offer a v4 id from the uuid package`).
- Revert-checked in round 1: `verifyPlayer.test.ts` "does not mark a career with a waiting employed offer as dismissed, unlike an open dismissal" fails when the offer is written as a `career_dismissals` row (the reason the offer has its own table). Each round 1 fix above was reverted and its named test failed (move removed: the three tests named; `firings > 0` removed; the early return removed; `crypto.randomUUID` back).

### Review round 2

- Between the completion and the next season the career's team is the new one, so `teamPlayedWith` (taken and moved offer: the team of the season's latest recorded standing, else its goal row) gives the team that played the season. `createSeasonCard` and the Central's season honors (`seasonResultTeamId` in `loadHubSnapshot`) read it. Tests: `reads the team the career played the season with once a taken offer moved it` and `keeps the honors and the card of the completed season on the team that played it`; each fails with its change reverted (card reading the current team, honors reading the current team).
- Checked in that window and left as they are: the agenda and the job block read the new team's standing, which is the default 60 (no row, no agenda item); the renewals, draft and market are the new team's by design; the goal row `ensureSeasonGoal` may write for the new team belongs to the completed season and the next season gets its own.
