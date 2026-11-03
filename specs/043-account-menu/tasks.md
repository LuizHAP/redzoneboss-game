# Tasks: Account menu in the game header

- [x] T001 `verifyPlayer` reads `users.username`; `VerifiedPlayer.username`; test in `verifyPlayer.test.ts` (FR-001)
- [x] T002 Pass `username` from `PlayerGameShell` to `GameShell` to `GameHeader` (FR-001)
- [x] T003 Test then write `accountMenu` (Profile link, Sign Out, busy state, failure, long name, no session) (FR-001..FR-005)
- [x] T004 Replace the Sign Out button in `gameHeader.tsx`; update `gameHeader.test.tsx` (FR-001, FR-005)
- [x] T005 Add the three `feature_used` names to the catalog and satisfy the coverage test (Measurement)
- [x] T006 Revert check, `yarn test`, `yarn typecheck`, `yarn lint` (FR-007)
- [ ] T007 Browser check at 1440 and 400 px (FR-006): not run, the dev servers were down and agents never start them; the owner checks it on the PR
