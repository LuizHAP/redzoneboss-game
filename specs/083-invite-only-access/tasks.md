# Tasks: The Game Opens by Invite, Measured, With a Way Back In

**Input**: [spec.md](spec.md), [plan.md](plan.md)

## Phase 1: User Story 1 - Invite-only sign-up and play (P1)

- [x] T001 [US1] `game_invites` schema and generated migration (FR-001)
- [x] T002 [US1] `signup_needs_invite` trigger migration and its PGlite test
      `packages/database/src/schema/gameInvites.test.ts` (FR-002)
- [x] T003 [US1] Sign-up screen's no-invite message and test (FR-003)
- [x] T004 [US1] `opensWhileClosed` in the proxy and `proxy.test.ts` (FR-004)
- [x] T005 [US1] `invited` in `verifyPlayer`, `mayPlay`, `requirePlayer`, the `/play` entry and
      `playerAction`; tests in `verifyPlayer.test.ts` and `playerAction.test.ts` (FR-005, FR-006)
- [x] T006 [US1] The local account invited before it is created, and its test (FR-011)

## Phase 2: User Story 2 - Forgot password (P2)

- [x] T007 [US2] `passwordReset.ts` and its test (FR-007, FR-008)
- [x] T008 [US2] Forgot and reset screens, their pages, the login link, and their tests

## Phase 3: User Story 3 - Analytics (P3)

- [x] T009 [US3] PostHog in the play layout, `gameAnalytics.ts`, `GameAnalyticsIdentity` and tests
      (FR-009)
- [x] T010 [US3] The five events at their call sites, each with a test
- [x] T011 [US3] Privacy policy and its test (FR-010)

## Phase 4: Delivery

- [ ] T012 Suites of database, backend, league and website; typecheck, lint, lint:arch, prettier,
      migration checks
- [ ] T013 OpenQodex, push, PR, `yarn ci:local`
- [ ] T014 After the merge: the owner's steps in the PR, and a production check with his account
