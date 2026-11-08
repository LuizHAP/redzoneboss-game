# Tasks: Game details on the Central

## Phase 1: Foundation

- [x] T001 `HubGame` gains `kickoff`, `live` and `matchup` in `packages/shared/src/types/hub.ts`; update `packages/website/game/__tests__/mocks/hubSnapshot.ts` so every mock game carries them
- [x] T002 `assignKickoffs` and `kickoffSlots` in `packages/league/src/domains/hub/assignKickoffs/` (the week's games sorted by id take the slots in research.md; day is `scheduled_date` plus 0, 3 or 4 days), with `assignKickoffs.test.ts`: every game gets one, the same input gives the same output, a full 16-game week and a one-game playoff week
- [x] T003 `toHubGame` and `buildHubSnapshot` in `packages/league/src/domains/hub/` fill `kickoff`, `live` and `matchup`; `hubSnapshotService.ts` loads `quarter`, `time_remaining` and the stadium names; tests in `toHubGame.test.ts` and `buildHubSnapshot` test, including a game stored before this change and a home team with no stadium

## Phase 2: User Story 1, kickoff time (P1)

**Test**: every place the design shows a kickoff shows one.

- [x] T004 [US1] `packages/website/game/lib/career/kickoffLabel.ts` (time alone for today's game, day plus time otherwise) with its test
- [x] T005 [US1] Show the kickoff in the week card's header and center (`weekCardHeaderFor.ts`, `matchupRow/`, `upNext/`) with tests in `weekGameCard.test.tsx`
- [x] T006 [P] [US1] Show it per game in `packages/website/game/components/hq/aroundTheLeague/` and per row in `teamCalendar/`, with tests

## Phase 3: User Story 2, live clock (P2)

**Test**: a game in progress reads "Q3 9:30" and a finished or unstarted one shows nothing live.

- [x] T007 [US2] `packages/website/game/lib/career/liveLabel.ts` ("Q3 9:30", "OT 4:12") with its test
- [x] T008 [US2] Show it in Around the league and on the card of the game in progress (`gameDayView/`), with tests for in-progress, scheduled and completed

## Phase 4: User Story 3, division tag and stadium (P2)

**Test**: divisional games carry the tag with the division's name; every game shows its stadium.

- [x] T009 [US3] "In division · <division>" under the strength bar and the stadium under the matchup in `packages/website/game/components/hq/weekGameCard/`, with tests for divisional, non-divisional and no-stadium

## Phase 5: Polish

- [x] T010 Revert each production change and confirm the new tests fail (kickoff slots, live label, division tag, stadium), then restore
- [x] T011 `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test`; push; `yarn ci:local` on the pushed head; PR titled `RED-42: Game details on the Central`
- [ ] T012 Owner: browser check at 1440 and 400 px per quickstart.md (needs a live game for step 4)

## Dependencies

T001 → T002 → T003 → every UI task. T004–T006 (US1), T007–T008 (US2) and T009 (US3) are independent of each other after T003; T006 can run beside T005.

## Notes

- Score of the game in progress: out of scope until RED-36.
- No migration and no analytics (spec's Measurement section).
