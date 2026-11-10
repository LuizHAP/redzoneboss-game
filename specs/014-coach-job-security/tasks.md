# Tasks: Coach job security

**Input**: design documents in `specs/014-coach-job-security/`

Format: `- [ ] T### [P?] [US?] Description with file path`. Every task keeps the code comments to a
non-obvious why.

## Phase 1: Setup

- [x] T001 Add `packages/shared/src/types/job.ts` with the types of the contract and `HubSnapshot.job` in `packages/shared/src/types/hub.ts`
- [x] T002 [P] Add `packages/database/src/schema/careerJob.ts` (four tables, indexes, checks, RLS) and export it from the schema entry; run `yarn db:generate` and rename the migration to `supabase/migrations/<timestamp>_career_job_security.sql`

## Phase 2: Foundational (the rules, no database)

- [x] T003 `packages/league/src/domains/job/jobThresholds/jobThresholds.ts`: every number of research.md as a named constant
- [x] T004 [P] [US4] `seasonGoal/seasonGoal.ts` and test: goal and expected win rate from the rank, ranks 1-32 covered
- [x] T005 [P] [US1] `gameTrust/gameTrust.ts` and test: three deltas from one game; a win never lowers a value, a loss never raises one, a tie moves by 1 at most, values clamp 0-100, bands for the opponent and home effects
- [x] T006 [P] [US1] `jobStatus/jobStatus.ts` and test: score weights, status bands, goal position
- [x] T007 [P] [US1] `jobFactors/jobFactors.ts` and test: the biggest reasons of the last games as codes
- [x] T008 [P] [US2] `dismissalRule/dismissalRule.ts` and test: streak from week 7, Black Monday, nothing in weeks 1-6, once per decision
- [x] T009 [P] [US3] `offerChoice/offerChoice.ts` and test: 3-5 distinct teams, never the old one, same seed same list, count by record

## Phase 3: User Story 1 - See how the job is going (P1)

- [x] T010 [US1] `repositories/job/` rows: standings, goals (read and insert, idempotent on career+game)
- [x] T011 [US1] `services/job/loadTeamStrength.ts` and test: ranks the 32 career rosters
- [x] T012 [US1] `services/job/recordWeekJob.ts` and test on PGlite: a week closed records each career game once, repeats are no-ops, a career without rows starts at 60
- [x] T013 [US1] Call `recordWeekJob` from `advanceSeasonWeek` after `generateWeekNews`; extend `advanceSeasonWeek.test.ts`
- [x] T014 [US1] `services/job/loadJobStanding.ts` and test; add `job` to `buildHubSnapshot` and `hubSnapshotService` (one extra read)
- [x] T015 [US1] `game/components/hq/jobBlock/` (block, meter, factor row) and test; mount it in the Central after the news block
- [x] T016 [US1] `game/screens/jobScreen/` + `app/play/job/page.tsx` + `getJobPage` read; address, tab/link from the block; tests
- [x] T017 [US1] Analytics: `job_status_viewed`, `job_security` feature, catalog entries and one chart on the engagement dashboard

## Phase 4: User Story 2 - Be dismissed (P1)

- [x] T018 [US2] `repositories/job/` dismissal rows; `recordWeekJob` decides the dismissal and writes it in the same transaction
- [x] T019 [US2] `readActiveCareer` returns `dismissed`; `requireTeamPlayer` and `playerAction` gate on it (`career_dismissed`); tests with the old insert shape for the migration (constitution V)
- [x] T020 [US2] `app/play/fired/page.tsx`, `game/screens/firedScreen/` (dismissal part) and `loadDismissal.ts`; tests
- [x] T021 [US2] `coach_dismissed` server event, catalog entry and chart (dismissals by reason and week)
- [x] T022 [US2] `jobSecurity.simulation.test.ts`: a full season of the 32 teams pins SC-001 to SC-003 as bands

## Phase 5: User Story 3 - Choose an offer (P2)

- [x] T023 [US3] Offers written with the dismissal (T018) from `offerChoice` and the season's standings
- [x] T024 [US3] `services/job/acceptJobOffer.ts` and test on PGlite: moves `careers.team_id`, resolves, starts trust at 50, writes the goal, repeat refused
- [x] T025 [US3] `game/server/actions/acceptJobOffer.ts`, the offers on the fired screen and the accept button; tests
- [x] T026 [US3] `job_offer_accepted` event, catalog entry and chart (offers by rank gap)
- [x] T027 [US3] Test the full path: a losing career is dismissed, accepts an offer and its next game is the new team's

## Phase 6: Polish

- [ ] T028 `yarn typecheck`, `yarn lint`, prettier, `yarn test`, the pre-push hook, `yarn ci:local <head>`
- [x] T029 Update the artboard label "Last season" to "This season" and republish the canvas
- [ ] T030 Open the PR `RED-14: Cargo: confiança, demissão e propostas`; the owner's browser check, `/sync-dashboards` after the merge and `/finish-issue RED-14` follow

## Dependencies

T001-T002 → T003 → T004-T009 (parallel) → T010-T014 → T015-T017; T018-T019 need T012; T020-T022
need T019; T023-T027 need T018 and T020; T028-T030 last.
