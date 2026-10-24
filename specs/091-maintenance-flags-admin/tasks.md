# Tasks: The Closed Game Shows a Maintenance Page, and the Owner Runs Flags From /admin

**Input**: [spec.md](./spec.md), [plan.md](./plan.md). Tests are required (constitution II); each is
shown to fail with its change reverted. Paths are relative to `packages/website/`.

## Phase 1: Foundational

- [ ] T001 Add `admin` to `VerifiedPlayer` (`game/server/session/types.ts`) from a left join on
      `admins` in `verifyPlayer.ts`; `mayPlay` and `playerAction` let admins through a closed game;
      tests in `verifyPlayer.test.ts` and `playerAction.test.ts`

## Phase 2: User Story 1 — Maintenance page (P1)

- [ ] T002 [US1] Add `gamePaths.maintenance`; move `SignOutButton` to `components/signOutButton/`
- [ ] T003 [US1] Create `game/screens/maintenanceScreen/maintenanceScreen.tsx` per the design and
      `app/maintenance/page.tsx` (sends anyone who may play to `/play`); tests
- [ ] T004 [US1] `proxy.ts` rewrites the closed game to `/maintenance` with 503; `requirePlayer` and
      `app/play/page.tsx` redirect a signed-in account that may not play there; tests

## Phase 3: User Story 2 — Admin in the game (P1)

- [ ] T005 [US2] `PlayerGameShell` → `GameShell` → `GameHeader` take `isAdmin`; the header shows
      Admin linking to `/admin`; tests

## Phase 4: User Story 3 — Flags in /admin (P1)

- [ ] T006 [US3] `admin/server/data/listFeatureFlags.ts` and `admin/server/actions/setFeatureFlag.ts`
      with PGlite tests (admin switches, non-admin not found, unknown key refused, cache dropped)
- [ ] T007 [US3] `admin/lib/flagLabels.ts`, `admin/screens/flagsScreen/` (row with switch and
      in-page confirmation), `app/admin/flags/page.tsx`, sidebar item; screen tests

## Phase 5: User Story 4 — Change Team out (P2)

- [ ] T008 [US4] Remove Change Team from the roster and profile; `HqDevTools` renders nothing in
      production; `leaveTeam` refuses outside development; the franchise page ignores `?change=true`
      in production; tests

## Phase 6: Polish

- [ ] T009 Full gates (`yarn test`, `yarn typecheck`, `yarn lint`, prettier); revert proofs; static
      renders of the flags and maintenance pages against the design at 1440 and 390 px; `CLAUDE.md`
      notes on the closed game
