# Tasks: The Live Game Only Stops When the Player Stops It

**Input**: [spec.md](spec.md), [plan.md](plan.md)

## Phase 1: User Story 1 - The game keeps going until the player stops it (P1)

- [x] T001 [US1] Test: the flag read aborts after 2 s and a failed read keeps the last answer read,
      in `packages/website/lib/gameAvailability.test.ts` (FR-008)
- [x] T002 [US1] Limit the flag read to 2 s, keep the last answer on a failed read, log
      `[game-flag]` on an error, in `packages/website/lib/gameAvailability.ts`; T001 fails with the
      change reverted
- [x] T003 [US1] Test: the play error shows above the field card, in
      `packages/website/game/components/liveGameUi/liveGameBroadcast.test.tsx` (FR-007)
- [x] T004 [US1] Move the play error banner above the field card in
      `packages/website/game/components/liveGameUi/broadcastMain/broadcastMain.tsx`; T003 fails with
      the change reverted
- [x] T005 [US1] Guard test: the engine goes through the player's 4th down and a half answered with
      the second half's kickoff, asking for each snap once, in
      `packages/website/game/lib/gamePlay/useGameEngineHalftime.test.ts` (FR-002, FR-003, FR-004)

## Phase 2: User Story 2 - A turnover on downs names the team that lost the ball (P2)

- [x] T006 [US2] Test and fix: a turnover on downs names the offense, an interception still the
      defense, in `packages/website/game/lib/gamePlay/fieldHighlights.ts` (+ `.test.ts`); the test
      fails with the change reverted (FR-005, FR-006)

## Phase 3: User Story 3 - The half ends with the clock (P3)

- [x] T007 [US3] Check the saved plays: every field goal takes 5 s, so the one at Q2 0:05 ended the
      half; no change (spec, User Story 3)

## Phase 4: Delivery

- [x] T008 Website suite, typecheck, lint, lint:arch and prettier green
- [ ] T009 OpenQodex review, push, PR `RED-86: ...`, `yarn ci:local` on its head
- [ ] T010 After the owner's deploy: a production session at fast through halftime read from
      `vercel logs` (`[game-action]`, `[game-flag]`) (SC-004, SC-005)
