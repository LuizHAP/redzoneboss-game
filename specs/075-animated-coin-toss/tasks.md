# Tasks: The Coin Toss on the Field, With Both Teams' Coin

**Input**: [spec.md](spec.md), [plan.md](plan.md)

## Phase 1: User Story 1 - The game opens with the toss on the field and starts by itself (P1)

- [x] T001 [US1] `drawnCoinToss` and the ceremony's times in
      `packages/website/game/lib/gamePlay/coinToss.ts` (FR-002, FR-004)
- [x] T002 [US1] `useCoinTossCeremony`: draw, kickoff after the coin lands and is read, plays on
      with no click; tests in `useCoinTossCeremony.test.ts` with the real engine: the loser receives,
      no kickoff before 4.0 s, the first snap asked for; they fail with the hook emptied or the winner
      receiving (FR-002, FR-004, FR-005)
- [x] T003 [US1] `coinTossScene` and `coinFace`: logo or abbreviation per face, the flight with
      "The coin is in the air", the landing on the winner with who defers and who receives; tests in
      `coinTossScene.test.tsx` fail with the landing removed (FR-001, FR-003)
- [x] T004 [US1] The field card shows the scene during the ceremony; the toss and kickoff windows
      and their buttons removed; `liveGameBroadcast.test.tsx` and `broadcastFieldCard.test.tsx` fail
      against the old code (FR-007); the coin faces' abbreviations read at 4.5:1
      (`teamColorsReadable.test.tsx`)
- [x] T005 [US1] Guard: a game reopened after its kickoff shows no toss and asks for no kickoff
      (FR-008)

## Phase 2: User Story 2 - Reduced motion (P2)

- [x] T006 [US2] No flight and the result at once in the scene; the kickoff asked for after 2.0 s;
      both tests fail with reduced motion ignored (FR-006)

## Phase 3: Delivery

- [x] T007 Website suite, typecheck, lint, lint:arch and prettier green
- [ ] T008 OpenQodex review, push, PR `RED-75: ...`, `yarn ci:local` on its head
- [ ] T009 After the owner's deploy: a fresh game in production opens on the coin and plays on with
      no click
