# Tasks: Payroll rule for the real rosters

**Tests**: each rule ships with its test, shown to fail with the change reverted (constitution II).

## Phase 1: Server

- [ ] T001 Add `salaryFloor` to `HubRoster` and pass it through `summarizeRoster`, `buildHubSnapshot` and `hubSnapshotService` (FR-002, FR-004)
- [ ] T002 Test the sum and the floor in `summarizeRoster.test.ts` and, with every status, in `hubController.integration.test.ts` (FR-001, FR-008)

## Phase 2: Screens

- [ ] T003 [US1] `PayrollBar`: whole-roster line and floor warning, tested in `rosterPulse.test.tsx` (FR-003..FR-006)
- [ ] T004 [US2] Show the bar on the Roster screen from the hub the page loads, tested in `rosterScreen.test.tsx` (FR-002)

## Phase 3: Record

- [ ] T005 [US3] Team-by-team explanation in research.md D3 (FR-007), done
- [ ] T006 Revert check, `yarn test`, `yarn typecheck`, `yarn lint`, quickstart with the browser check
