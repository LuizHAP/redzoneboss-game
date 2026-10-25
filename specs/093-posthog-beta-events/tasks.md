# Tasks: PostHog Events for the Beta

## Catalog and senders (US3)

- [x] T001 `posthog-node` 5.55.1 in `@endzone/website`
- [x] T002 `lib/analytics/types.ts`, `eventProperties.ts`, `eventCatalog.ts`, `featureCatalog.ts`
- [x] T003 `trackEvent` (browser) replacing `trackGameEvent` and the raw captures in
      `postHogProvider`, `signupForm`, `wrapperLink` (its unused `eventName` prop went with it), with
      tests, including `@ts-expect-error` checks that a name outside the catalog, a server event or
      an undeclared property does not compile
- [x] T004 `captureServerEvent` (server, `after()`, `$set`, no key, failure), with tests; the server
      test setup replaces it with `testAnalytics`, read with `serverEventsForTest('<event>')`
- [x] T005 `noRawCapture.test.ts` (failed on a file calling `capture` directly)

## Server events (US1)

- [x] T006 Facade: `replayed` from `executeLivePlay` / `executeLiveOpeningKickoff`, `finishedNow`
      from `finishLiveGame`
- [x] T007 `kickoff` → `game_started`; `playSnap` and `finishGame` → `game_finished`
      (`sendGameFinished`); client `game_started` and `useGameFinishedEvent` removed. The live game
      action tests count a retried kickoff, a replayed final snap and a second finish once each; with
      each of the three guards removed alone, the test failed. A game played snap by snap to its end
      counts once, `finished_by: 'snap'`
- [x] T008 `chooseTeam` → `franchise_chosen`; `advanceWeek` → `week_advanced`; `chooseUsername` →
      `username_chosen`; `setPlayerStatus` → `roster_status_changed`; `updateSettings` →
      `settings_changed`; client calls removed; each action's tests check the event on success and
      none on a refusal
- [x] T009 `users.signup_counted_at` (schema, migration with the backfill), `countNewAccount`, wired
      in `verifyPlayer`; tests: an email and a Google account counted once each over repeated
      requests, an account from before not counted
- [x] T010 `game_login` from the server: `recordSignIn` action for email (login screen), the OAuth
      callback for providers; tests

## Browser events (US2)

- [x] T011 Live game: speed changed, paused, "the coach decides" toggled, fourth-down decision, in
      the engine's controls; tests. Resuming left out (the game also resumes by itself)
- [x] T012 Tutorial: dropped, the tutorial is switched off in the game (spec and plan amended)
- [x] T013 `feature_used` on the Central links, the player stats and pause menu tabs, and the theme
      switch; tests. The help menu is not rendered anywhere, so it has none

## Dashboards (US1, US2, US4)

- [x] T014 `chartQueries.ts`, one file per dashboard, `dashboardDefinitions.ts`,
      `printDashboards.ts`, `yarn analytics:dashboards`. One query of each kind (trends with a
      breakdown, funnel, retention, lifecycle, stickiness) ran through the connector's query tools
      (read-only, on the project it sees today) and was accepted
- [x] T015 `catalogCoverage.test.ts` (failed with `account_created` taken off every chart)
- [x] T016 `.claude/skills/sync-dashboards/SKILL.md`; `/finish-issue` step 8

## Process (US4)

- [x] T017 Constitution 1.1.0 (principle VI), spec template Measurement section, tasks template
      override with the measurement task, `CLAUDE.md` Analytics section
- [x] T018 Privacy section on what the game measures (updated 25 de outubro de 2026)

## Close

- [ ] T019 Gates (`yarn test`, typecheck, lint, prettier), OpenQodex, push, `yarn ci:local`, PR
- [ ] T020 After the merge, the deploy and the owner's connector login: `/sync-dashboards`, then
      check events arriving in Redzone's PostHog
