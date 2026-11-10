# Tasks: Press conferences

- [x] T001 `packages/shared/src/types/press.ts` and `HubSnapshot.press` in `types/hub.ts`
- [x] T002 `packages/database/src/schema/careerPress.ts`, export it, `yarn db:generate`, rename the migration to `<timestamp>_career_press_questions.sql`
- [x] T003 [US2] `domains/press/pressThresholds`, `pressEffect` and tests (repetition, bands, each tone best somewhere)
- [x] T004 [US3] `pressKind` and test
- [x] T005 [US3] `pressTexts` and `buildPressQuestion` and tests (four answers, four tones, no placeholder left, same id same wording)
- [x] T006 [US1] `repositories/press/pressRows.ts`
- [x] T007 [US3][US4] `services/press/openPressQuestion.ts`, `recordWeekPress.ts` and tests; call from `advanceSeasonWeek` and `startCareer`
- [x] T008 [US1] `answerPressQuestion.ts` and test (once, foreign, expired, effect stored)
- [x] T009 [US1] fold the unapplied effect into `loadJobStanding` and `recordWeekJob`; test it moves the next game's start
- [x] T010 [US1] `loadPressQuestion.ts`; `HubSnapshot.press` in `hubSnapshotService` and `buildHubSnapshot`
- [x] T011 [US1] `game/components/hq/pressBlock/`, `answerPress` action, mount on the Central, tests
- [x] T012 events, feature entry and charts; `press_question_expired` on advance
- [x] T013 simulated season: one pending after each game (SC-001); effect bands (SC-002)
- [ ] T014 gates, `yarn ci:local`, PR `RED-15: Coletivas de imprensa`
