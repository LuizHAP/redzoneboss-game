---
description: 'Task list for RED-130: retention funnel, usage events and first-visit origin on the account'
---

# Tasks: Retention Funnel: Usage Events and First-Visit Origin on the Account

**Input**: Design documents from `specs/130-retention-funnel-events/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing
before its code. The revert check in `quickstart.md` section 2 proves each one fails with the
behaviour removed.

**Organization**: grouped by user story, in the spec's priority order. Paths are from the
repository root; `W/` stands for `packages/website/`, `G/` for `packages/website/game/`, `L/` for
`packages/league/src/`. Website tests run with `yarn workspace @endzone/website run test <path>`,
league tests with `yarn workspace @endzone/league run test <path>`. Browser tests mock
`@/lib/analytics/trackEvent`; server tests read `serverEventsForTest('<event>')`
(`@game/server/testing/testAnalytics`). Tests that need the switch on mock
`@/lib/campaign/accountOriginSwitch` with a hoisted getter, e.g.
`vi.mock('@/lib/campaign/accountOriginSwitch', () => ({ get ACCOUNT_ORIGIN_ENABLED() { return origin.on; } }))`.
Add no comment that narrates a task or cites an FR or task ID; a comment is only for a
non-obvious why. Never start the site's dev server. Do not touch `W/lib/campaign/readCampaign.ts`,
`campaignStore.ts`, `signupOrigin.ts`, `W/components/campaignCapture/`, `W/app/api/signup/`,
`W/components/privacyPolicy/`, `W/components/postHogProvider/`, `W/lib/analytics/featureCatalog.ts`,
`G/lib/onboarding.tsx`, `G/components/onboarding/`, `G/server/actions/games/kickoff.ts`,
`finishGame.ts` or `G/server/actions/watch/`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree, a green baseline and the snapshot of today's charts, before any
code changes

- [x] T001 In `.worktrees/red-130`, run `yarn install` and copy `.env` and `.env.development.local` from the main checkout; then run the baseline `yarn workspace @endzone/website run test lib/analytics lib/campaign components/campaignCapture game/server/session game/server/actions/games/liveGameActions.test.ts game/lib/gamePlay/openingKickoff.test.ts game/lib/gamePlay/finishLiveGame.test.ts game/components/playerGameShell` and `yarn workspace @endzone/league run test src/services/backgroundGameSimulation/seededLiveGame.test.ts`; record any failure that already exists before going on
- [x] T002 Create `W/lib/analytics/dashboards/existingDashboards.test.ts`: for `ACQUISITION_DASHBOARD`, `ENGAGEMENT_DASHBOARD` and `RETENTION_DASHBOARD`, `expect(dashboard.charts.map((chart) => ({ key: chart.key, events: chart.events, query: chart.query }))).toMatchSnapshot()`; run it once on the unchanged builders so the snapshot in `W/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` records `main`'s queries; it must not be updated afterwards (`contracts/dashboard.md`)

**Checkpoint**: baseline known, today's chart queries frozen

---

## Phase 2: Foundational

**Purpose**: the schema, the shared types and the catalog entries the stories use

**CRITICAL**: no story starts before this phase is done.

- [x] T003 [P] Add `signupUtmSource`, `signupUtmMedium`, `signupUtmCampaign`, `signupReferrerDomain` (`text`, nullable) after `signupCountedAt` in `packages/database/src/schema/users.ts`, with one comment line on why they exist only if not obvious; run `yarn workspace @endzone/tools run db:generate --name account_signup_origin`, check that the new `supabase/migrations/<timestamp>_account_signup_origin.sql` holds exactly the four `ADD COLUMN ... text` statements of `data-model.md` and is newer than `20261126205650`, keep the updated `supabase/migrations/meta/` files, then `yarn db:reset`
- [x] T004 [P] Add `AccountOrigin` (`utmSource`, `utmMedium`, `utmCampaign`, `referrerDomain`, each `string | null`) to `W/lib/campaign/types.ts`, and create `W/lib/campaign/accountOriginSwitch.ts` exporting `ACCOUNT_ORIGIN_ENABLED = false` (`contracts/accountOrigin.md`)
- [x] T005 [P] Create `W/lib/analytics/playScreens.ts`: `PLAY_SCREENS` as a `const` list of the top-level folders under `W/app/play/` (`about`, `auth`, `dashboard`, `draft`, `fired`, `forgot-password`, `franchise`, `game`, `help`, `job`, `login`, `market`, `news`, `players`, `profile`, `renewals`, `reset-password`, `roster`, `schedule`, `signup`, `standings`, `updating`, `username`, `watch`) and `type PlayScreen = (typeof PLAY_SCREENS)[number] | 'entry' | 'other'`; add a test `W/lib/analytics/playScreens.test.ts` that reads the folder names of `W/app/play/` with `readdirSync` and expects them to equal `PLAY_SCREENS`, so a new screen cannot be missed
- [x] T006 Add `play_called: { game_id: string; week: number; play_type: string; first_of_game: boolean }` to `ServerEventProperties` and `session_ended: { duration_seconds: number; games_started: number; games_finished: number; last_screen: PlayScreen }` to `BrowserEventProperties` in `W/lib/analytics/eventProperties.ts`, and their entries with the descriptions of `contracts/events.md` in `W/lib/analytics/eventCatalog.ts`; `catalogCoverage.test.ts` is expected to fail on these two events until T015 charts them (depends on T005)

**Checkpoint**: foundation ready

---

## Phase 3: User Story 1 - The owner sees where new players stop, by source (Priority: P1) MVP

**Goal**: the "Redzone · Funil de retenção" dashboard is declared with the funnel by source, the
return by day by source and the session charts, through optional builder additions that leave
every existing chart unchanged (FR-021 to FR-025).

**Independent Test**: `yarn workspace @endzone/website run test lib/analytics` passes:
`catalogCoverage.test.ts`, the new dashboard's test (steps, order, 7-day window, breakdowns,
filters), the builder tests and the unchanged snapshot of the existing dashboards.

### Tests for User Story 1 (write first, see them fail)

- [x] T007 [P] [US1] Create `W/lib/analytics/dashboards/chartFilters.test.ts`: `propertyFilters({ playoff: true, view: 'round' })` returns the two exact filters in today's trends shape `{ key, value, operator: 'exact', type: 'event' }`; `{ $pathname: { regex: '^/play(/|$)' } }` returns `{ key: '$pathname', value: '^/play(/|$)', operator: 'regex', type: 'event' }`
- [x] T008 [P] [US1] Add cases to `W/lib/analytics/dashboards/chartQueries.test.ts`: a funnel with plain steps has no `properties` on any series, no `breakdownFilter` and no `breakdownAttributionType`; a step `{ event: 'play_called', properties: { first_of_game: true } }` writes the exact filter on that series only; `breakdown: { property: '$session_entry_utm_source', type: 'event' }` writes `breakdownFilter.breakdowns` and `funnelsFilter.breakdownAttributionType: 'first_touch'`; `retentionChart` with `days: 7` writes `period: 'Day'` and `totalIntervals: 8`, with `weeks: 8` exactly the old weekly query; a `back` step with properties writes them on `returningEntity`; a person breakdown writes `breakdownFilter` and `modifiers: { personsOnEventsMode: 'person_id_override_properties_joined' }`, an event breakdown no `modifiers`; a series with `math: 'median'` and `mathProperty: 'duration_seconds'` writes both
- [x] T009 [P] [US1] Create `W/lib/analytics/dashboards/retentionFunnelDashboard.test.ts`: the dashboard has key `retention_funnel`, name "Redzone · Funil de retenção" and is in `DASHBOARDS`; `funnel_by_source` has the steps `$pageview`, `account_created`, `franchise_chosen`, `play_called` (with `first_of_game: true`), `game_finished` in this order, `funnelOrderType: 'ordered'`, a 7-day window and the `$session_entry_utm_source` first-touch breakdown; `return_by_day_by_source` starts at `account_created`, returns on `$pageview` with the `/play` regex filter, by day over 7 days, broken down by person `$initial_utm_source`; `session_duration_median` is the median of `duration_seconds` of `session_ended`; `sessions_by_last_screen` breaks `session_ended` down by `last_screen`; `accounts_by_stored_source` breaks `account_created` down by `utm_source`; every chart has `filterTestAccounts: true`

### Implementation for User Story 1

- [x] T010 [P] [US1] Add `ChartPropertyValue`, `ChartStep`, `ChartBreakdown`, `'median'` in `TrendSeries.math` and `ChartPropertyValue` for `TrendSeries.properties` to `W/lib/analytics/dashboards/types.ts`
- [x] T011 [US1] Create `W/lib/analytics/dashboards/chartFilters.ts` with `propertyFilters` (`contracts/dashboard.md`) and use it in `trendsChart` in `W/lib/analytics/dashboards/chartQueries.ts` in place of the inline mapping (depends on T010)
- [x] T012 [US1] Extend `funnelChart` (steps as `EventName | ChartStep`, optional `breakdown` with first-touch attribution) and `retentionChart` (`weeks` or `days`, `back` as `EventName | ChartStep`, optional `breakdown`, the joined-person modifier for a person breakdown) in `W/lib/analytics/dashboards/chartQueries.ts`, keeping the file under 150 lines (move a helper to `chartFilters.ts` if needed); every key written only when its option is given (depends on T011)
- [x] T013 [US1] Run `yarn workspace @endzone/website run test lib/analytics/dashboards`: T007 and T008 pass, and `existingDashboards.test.ts` passes against the snapshot of T002 with no update (a changed snapshot means an existing chart changed: fix the builder, never the snapshot)
- [x] T014 [US1] Create `W/lib/analytics/dashboards/retentionFunnelDashboard.ts` with the five charts, keys, Portuguese names and descriptions of `contracts/dashboard.md` (depends on T012, T006)
- [x] T015 [US1] Append `RETENTION_FUNNEL_DASHBOARD` to `DASHBOARDS` in `W/lib/analytics/dashboards/dashboardDefinitions.ts`; run `yarn workspace @endzone/website run test lib/analytics`: T009 and `catalogCoverage.test.ts` pass (`play_called` and `session_ended` now charted)
- [x] T016 [US1] Run `yarn workspace @endzone/website run analytics:dashboards` and check that the new dashboard's JSON matches `contracts/dashboard.md` and that the three existing dashboards print as before

**Checkpoint**: the dashboard is declared and the catalog is covered

---

## Phase 4: User Story 2 - Every play of the player's live game is counted, the first one marked (Priority: P1)

**Goal**: `playSnap` sends one `play_called` per play run, after the response, with
`first_of_game` decided from the saved situation; replayed answers, the kickoff, watched games and
simulate the rest send none (FR-001 to FR-005).

**Independent Test**: `playCalled.test.ts` plays a live game snap by snap through `playSnap` on
PGlite and reads `serverEventsForTest('play_called')`.

### Tests for User Story 2 (write first, see them fail)

- [x] T017 [P] [US2] Create `L/services/backgroundGameSimulation/firstOfGame.test.ts` (setup as in `seededLiveGame.test.ts`: `createTestDatabase`, a facade per call): after `executeLiveOpeningKickoff`, the first `executeLivePlay` answers `firstOfGame: true`, the next two `false`; a new facade instance (a reload) on the same game answers `false`; the same snap asked again answers `replayed: true`; a game never kicked off whose first `executeLivePlay` runs the legacy kickoff answers `firstOfGame: true` once
- [x] T018 [P] [US2] Create `G/server/actions/games/playCalled.test.ts` (setup as in `liveGameActions.test.ts`: `teamPlayerForTest`, `teamGameForTest`, `served`): after `kickoff` no `play_called`; three `playSnap` calls send three events, the first `toEqual({ game_id, week, play_type: <the answer's play.playType>, first_of_game: true })` and the others `first_of_game: false`, with the player as person; a retried snap (same `snap`) sends nothing more; a stale snap sends nothing; `finishGame` after some snaps sends no `play_called`; across the whole game exactly one event has `first_of_game: true`; the `playSnap` answer has no `firstOfGame` key

### Implementation for User Story 2

- [x] T019 [US2] In `L/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`, add `firstOfGame: boolean` to `executeLivePlay`'s return type and value as `worker.playCount === 1` (after `runLiveChange`); run T017 and `yarn workspace @endzone/league run test src/services/backgroundGameSimulation/seededLiveGame.test.ts` (its snapshot must not change)
- [x] T020 [US2] In `G/server/actions/games/playSnap.ts`, take `firstOfGame` out of the facade's answer, and when `!played.replayed` call `captureServerEvent(player, 'play_called', { game_id: game.id, week: game.week, play_type: played.play.playType, first_of_game: firstOfGame })` before the existing `sendGameFinished` check; type `PlayedSnap` without `firstOfGame` so the client's types do not change; run T018, `liveGameActions.test.ts` and `sendGameFinished.test.ts` (depends on T019, T006)

**Checkpoint**: the funnel's "first play" step has data

---

## Phase 5: User Story 3 - Each visit to the game ends with one session event (Priority: P2)

**Goal**: one `session_ended` per tab session, on leave (beacon) or after 30 idle minutes, with
duration, games started and finished, and the last screen (FR-006 to FR-011).

**Independent Test**: with fake timers and a mocked `trackEvent`, the tracker and the store send
exactly one event per session across leave, idle, both at once, leave after idle and a live game
playing in a visible tab.

### Tests for User Story 3 (write first, see them fail)

- [x] T021 [P] [US3] Add cases to `W/lib/analytics/trackEvent.test.ts`: `trackEvent('session_ended', props, { transport: 'sendBeacon' })` calls `posthog.capture('session_ended', props, { transport: 'sendBeacon' })`; the existing two-argument expectations stay as they are; `@ts-expect-error` cases for an option on `live_paused`, an unknown transport, and the option in place of the properties
- [x] T022 [P] [US3] Create `G/lib/analytics/playSession/lastScreenOf.test.ts`: `/play` and `/play/` are `entry`; `/play/roster` is `roster`; `/play/players/123` is `players`; `/play/game/abc-123?x=1` is `game`; `/play/x@y.com`, `/play/unknown` and `/` are `other`
- [x] T023 [P] [US3] Create `G/lib/analytics/playSession/playSessionStore.test.ts` (mock `@/lib/analytics/trackEvent`, reset the store between tests through an exported `resetPlaySessionForTest`): no activity then leave sends nothing; activity at t0, screen `dashboard` then `roster`, leave at t0+95 s sends one `session_ended` `toEqual({ duration_seconds: 95, games_started: 0, games_finished: 0, last_screen: 'roster' })` with `{ transport: 'sendBeacon' }`; activity at t0 and t0+60 s, idle check at t0+60 s+30 min sends one event with `duration_seconds: 60` and no transport option; a leave after that sends nothing; activity after the idle end starts a new session whose leave sends its own event; leave and idle check at the same instant send one; activity after 31 minutes without an idle check first sends the old session's idle end, then counts the new session; `noteGameStarted` and `noteGameFinished` once each give `games_started: 1, games_finished: 1`
- [x] T024 [P] [US3] Create `G/components/gameShell/components/playSessionTracker/playSessionTracker.test.tsx` (fake timers, mocked `trackEvent`, mocked `next/navigation` `usePathname`): a `pointerdown` then a `pagehide` sends one event with the beacon option and the pathname's screen; a `keydown` then 30 minutes send one idle end; a live game noting activity every 20 s for 40 minutes with `document.visibilityState` `visible` sends nothing; unmounting after activity sends one leave end; a double mount and unmount with no activity sends nothing
- [x] T025 [P] [US3] Create `G/lib/gamePlay/requestSnap.test.ts` (mock `playSnap`, `watchSnap`, `watchedGames` and the store): an own-game answer with `gameState.isCompleted` and not `replayed` counts one game finished, a `replayed` one does not, a watched game's never does; an answer while `document.visibilityState` is `visible` notes activity, while `hidden` does not
- [x] T026 [P] [US3] Add cases to `G/lib/gamePlay/openingKickoff.test.ts` (a served, not replayed kickoff counts one game started; a replayed or failed one does not) and to `G/lib/gamePlay/finishLiveGame.test.ts` (an answer with `finishedNow: true` counts one game finished; `false` or a failure does not), mocking the store module

### Implementation for User Story 3

- [x] T027 [US3] Add `TrackOptions` and `TrackArguments<P>` to `W/lib/analytics/types.ts` and change `W/lib/analytics/trackEvent.ts` to pass `{ transport }` as `capture`'s third argument only when given (`contracts/trackEvent.md`); run T021 and `noRawCapture.test.ts`
- [x] T028 [P] [US3] Create `G/lib/analytics/playSession/types.ts` (`PlaySession`, `PlaySessionEnd = 'leave' | 'idle'`) and `G/lib/analytics/playSession/lastScreenOf.ts` (reads `PLAY_SCREENS`); run T022 (depends on T005)
- [x] T029 [US3] Create `G/lib/analytics/playSession/playSessionStore.ts` with `notePlayActivity(now?)`, `noteGameStarted()`, `noteGameFinished()`, `notePlayScreen(screen)`, `endPlaySession(how, now?)`, `endIdlePlaySession(now?)`, `resetPlaySessionForTest()`, the 30-minute constant, and clear-before-send, as in `data-model.md`; under 100 lines; run T023 (depends on T027, T028)
- [x] T030 [US3] Create the hook `G/lib/analytics/playSession/usePlaySessionTracker.ts` (passive listeners for `pointerdown`, `keydown`, `touchstart`, `scroll`, `visibilitychange` to visible; `pagehide`; a timer that calls `endIdlePlaySession` and re-arms; `usePathname` to `notePlayScreen(lastScreenOf(...))`; cleanup ends with `leave`), under 100 lines, and the component `G/components/gameShell/components/playSessionTracker/playSessionTracker.tsx` that calls it and renders `null`; mount it next to `GameAnalyticsIdentity` in `G/components/gameShell/gameShell.tsx`; run T024 (depends on T029)
- [x] T031 [US3] Call `notePlayActivity()` (visible tab) and `noteGameFinished()` (own game, completed, not replayed) in `G/lib/gamePlay/requestSnap.ts`; `noteGameStarted()` on a served, not replayed kickoff in `executeBackendKickoff` in `G/lib/gamePlay/openingKickoff.ts`; `noteGameFinished()` when `result.data.finishedNow` in `G/lib/gamePlay/finishLiveGame.ts`; run T025, T026 and `yarn workspace @endzone/website run test game/lib/gamePlay` (depends on T029)

**Checkpoint**: sessions end once, with the right counts and screen

---

## Phase 6: User Story 4 - The account keeps where its owner first came from, only with consent (Priority: P2)

**Goal**: behind `ACCOUNT_ORIGIN_ENABLED` (shipped `false`) and GPC, the first visit's origin is
kept in a 30-day cookie, stored on the account once when it is counted, sent in `account_created`,
and dropped from the browser; with the switch off nothing is read, kept, stored or sent
(FR-012 to FR-019).

**Independent Test**: `accountOriginSignup.test.ts` creates accounts with an origin cookie, with
the switch on and off and with `Sec-GPC: 1`, and reads the `users` row and
`serverEventsForTest('account_created')`; `accountOriginCapture.test.tsx` checks what the browser
keeps.

### Tests for User Story 4 (write first, see them fail)

- [x] T032 [P] [US4] Create `W/lib/campaign/accountOriginSwitch.test.ts`: the shipped `ACCOUNT_ORIGIN_ENABLED` is `false`
- [x] T033 [P] [US4] Create `W/lib/campaign/externalReferrerDomain.test.ts` and `W/lib/campaign/readAccountOrigin.test.ts` with every row of the table in `contracts/accountOrigin.md`, plus: `cleanAccountOrigin` rejects non-objects, values over 100 characters, values with `@`, a domain that is not a host name, and returns `null` when nothing is left
- [x] T034 [P] [US4] Create `W/lib/campaign/accountOriginCookie.test.ts` (`// @vitest-environment jsdom`): `keepFirstAccountOrigin` writes `rzb_origin` with `Path=/`, `Max-Age=2592000`, `SameSite=Lax` (spy on the `document.cookie` setter), does not overwrite an existing cookie; `decodeAccountOrigin` round-trips `encodeAccountOrigin` and returns `null` for garbage; `forgetAccountOrigin` writes `Max-Age=0`
- [x] T035 [P] [US4] Create `W/components/accountOriginCapture/accountOriginCapture.test.tsx` (`// @vitest-environment jsdom`, switch mocked with a hoisted getter): switch off with a UTM address writes no cookie and does not read `location` or `document.referrer` (spies); switch on with `?utm_source=x&utm_medium=social&utm_campaign=perfil` writes them; a second render with `?utm_source=instagram` keeps `x`; `navigator.globalPrivacyControl = true` writes nothing; a referrer from `https://t.co/...` with no query writes `referrerDomain: 't.co'`; `forget` deletes the cookie; the waiting list's `rzb-campaign` session key is not written
- [x] T036 [P] [US4] Create `G/server/accountOrigin/readRequestAccountOrigin.test.ts` (mock `next/headers` `cookies` and `headers` with spies, switch mocked): switch off returns `null` and calls neither `cookies` nor `headers`; switch on returns the decoded cookie; `Sec-GPC: 1` returns `null`; a tampered cookie (an `@`, an over-long value) returns `null`
- [x] T037 [P] [US4] Create `W/lib/analytics/accountOriginProperties.test.ts`: `accountOriginProperties(null)` is `{ utm_source: null, utm_medium: null, utm_campaign: null, referrer_domain: null }`; an origin maps to the four snake_case keys, and only those
- [x] T038 [P] [US4] Create `G/server/session/accountOriginSignup.test.ts` (server project; mock `next/headers` `cookies` with the `rzb_origin` cookie and `headers` with an optional `sec-gpc`; switch mocked): switch on, an email account (`signUpForTest`) seen by `verifyPlayer` stores `signup_utm_source = 'x'`, `signup_utm_medium = 'social'`, `signup_utm_campaign = 'perfil'` and `account_created` `toEqual({ method: 'email', utm_source: 'x', utm_medium: 'social', utm_campaign: 'perfil', referrer_domain: null })`; a second `verifyPlayer` with another cookie leaves the row and sends nothing more (the confirmation tab and a later visit); a provider account (`raw_app_meta_data.provider = 'google'`) stores the origin the same way; `?ref=quarta-pra-uma` (cookie with `utmSource: 'quarta-pra-uma'`) stores that source; switch off stores four nulls, sends four nulls and never reads the cookie; `Sec-GPC: 1` stores and sends nulls; no event property holds an `@`
- [x] T039 [P] [US4] Update `G/server/session/verifyPlayer.test.ts`: the `account_created` expectations become `{ method: 'email', utm_source: null, utm_medium: null, utm_campaign: null, referrer_domain: null }` and the same for `google` (the switch is off), and add `headers` to its `next/headers` mock only if the new code needs it with the switch off (it must not)
- [x] T040 [P] [US4] Add cases to `G/components/playerGameShell/playerGameShell.test.tsx`: with a verified player it renders `AccountOriginCapture` with `forget` true, without one with `forget` false (mock the capture component)

### Implementation for User Story 4

- [x] T041 [P] [US4] Create `W/lib/campaign/externalReferrerDomain.ts` and `W/lib/campaign/readAccountOrigin.ts` (`readAccountOrigin`, `cleanAccountOrigin`) on top of `readCampaign` and `cleanCampaign`, as in `contracts/accountOrigin.md`; run T033 (depends on T004)
- [x] T042 [US4] Create `W/lib/campaign/accountOriginCookie.ts`; run T034 (depends on T041)
- [x] T043 [US4] Create `W/components/accountOriginCapture/accountOriginCapture.tsx` (client; the order of checks in `contracts/accountOrigin.md`), mount `<AccountOriginCapture />` in `W/app/(site)/layout.tsx` beside `CampaignCapture` and in `W/app/ranking/layout.tsx`, and `<AccountOriginCapture forget={player !== null} />` in `G/components/playerGameShell/playerGameShell.tsx`; run T035, T040, `W/app/(site)/layout.test.tsx` and `W/components/campaignCapture` (depends on T042)
- [x] T044 [P] [US4] Create `W/lib/analytics/accountOriginProperties.ts` and export `AccountOriginProperties` from `W/lib/analytics/eventProperties.ts`, changing `account_created` to `{ method: SignInMethod } & AccountOriginProperties`; update its description in `W/lib/analytics/eventCatalog.ts` (`contracts/events.md`); run T037 (depends on T004)
- [x] T045 [US4] Create `G/server/accountOrigin/readRequestAccountOrigin.ts`; run T036 (depends on T041, T042)
- [x] T046 [US4] Extend `countNewAccount(db, authUserId, origin)` in `G/server/analytics/countNewAccount.ts` so the same `update ... where signup_counted_at is null` sets the four `signup_*` columns; in `G/server/session/verifyPlayer.ts`, when `signupCountedAt === null`, read `readRequestAccountOrigin()`, pass it, and send `account_created` with `{ method, ...accountOriginProperties(origin) }`; run T038, T039 and `yarn workspace @endzone/website run test game/server/session game/server/auth` (depends on T003, T044, T045)

**Checkpoint**: the origin works with the switch on in tests and stays fully off as shipped

---

## Phase 7: User Story 5 - The tutorial events are ready for RED-129 (Priority: P3)

**Goal**: `tutorial_shown`, `tutorial_step_completed` and `tutorial_skipped` are in the catalog
with their properties and an `offDashboard` reason naming RED-129; nothing sends them (FR-020).

**Independent Test**: `yarn workspace @endzone/website run test lib/analytics` passes with the
three entries present and off the dashboards.

### Tests for User Story 5 (write first, see them fail)

- [x] T047 [P] [US5] Create `W/lib/analytics/tutorialEvents.test.ts`: the three events are in `EVENT_CATALOG` with `source: 'browser'`, a description and an `offDashboard` that mentions `RED-129`; no chart in `DASHBOARDS` lists them; no non-test source file under `W/app`, `W/components`, `W/game`, `W/admin` or `W/lib` other than `lib/analytics/eventCatalog.ts`, `eventProperties.ts` and `tutorialEventProperties.ts` contains `'tutorial_shown'`, `'tutorial_step_completed'` or `'tutorial_skipped'` (walk the files as `noRawCapture.test.ts` does)

### Implementation for User Story 5

- [x] T048 [US5] Create `W/lib/analytics/tutorialEventProperties.ts` (`TutorialEventProperties` of `contracts/events.md`), make `BrowserEventProperties` extend it in `W/lib/analytics/eventProperties.ts`, and add the three entries with their `offDashboard` reason to `W/lib/analytics/eventCatalog.ts`; run T047 and `catalogCoverage.test.ts`

**Checkpoint**: every story is done

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: prove every test, run the gates, check the browser

- [x] T049 Run the revert check of `quickstart.md` section 2, row by row: break the behaviour, see the named test fail with the symptom, restore, see it pass; note each failing test name for the pull request's "How it was tested"
- [x] T050 [P] Check the style guide on every new or changed file: camelCase names, no `index`, no barrel, types in `types.ts` files, limits (hooks 100, utils 100, components 200, services 150, tests 300); no comment that narrates the change or cites an FR, task or issue; only `lib/analytics/` and `game/server/analytics/` call PostHog
- [x] T051 [P] Check that `W/lib/campaign/accountOriginSwitch.ts` still says `false` (`git diff` and T032), that `W/components/privacyPolicy/privacySections.ts`, the waiting list's files and `W/components/postHogProvider/postHogProvider.tsx` have no diff, and that `git status` shows no tooling or local files to commit
- [x] T052 Run the full suites of every touched workspace and the gates: `yarn workspace @endzone/league run test`, `yarn workspace @endzone/website run test`, `yarn workspace @endzone/database run test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [ ] T053 (not run: no dev server is running and the rules forbid starting one) Run the Orca browser steps of `quickstart.md` section 3 (play_called with the first play marked and a reload, session_ended on closing the tab and on signing out, no `rzb_origin` cookie as shipped, then the local-only switch-on run with the `users` row and the cookie dropped, and the switch set back); record pass or fail with evidence (console or network capture, Studio row) for the pull request
- [x] T054 Write the pull request's notes for the owner: the open questions Q1 to Q3 of `plan.md` (FR-022's source property, `ref` in PostHog, FR-002's list), the founder's pending policy text that turns the switch on, and the after-merge check of `quickstart.md` section 4 (`/finish-issue` runs `/sync-dashboards`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none. T002 must run before any edit to `chartQueries.ts` or `types.ts` in
  `dashboards/`.
- **Foundational (Phase 2)**: after Setup; blocks every story. T006 leaves `catalogCoverage.test.ts`
  red until T015.
- **US1 (Phase 3)**: after Foundational. Its dashboard reads `play_called` and `session_ended` by
  name only, so it does not wait for US2 or US3.
- **US2 (Phase 4)** and **US3 (Phase 5)**: after Foundational; independent of each other and of
  US1.
- **US4 (Phase 6)**: after Foundational (T003, T004); independent of US1 to US3.
- **US5 (Phase 7)**: after Foundational; independent.
- **Polish (Phase 8)**: after every story.

### Within Each User Story

- Tests first, seen failing, then the code.
- US1: T010, then T011, T012, T013, T014, T015, T016.
- US2: T019 before T020.
- US3: T027 and T028 before T029; T029 before T030 and T031.
- US4: T041, then T042, then T043 and T045; T044 and T045 before T046.

### Parallel Opportunities

- Setup: T001, then T002.
- Foundational: T003, T004 and T005 together; T006 after T005.
- Every test task marked [P] within a story runs together.
- Once Foundational is done, US1, US2, US3, US4 and US5 can go in parallel, since they touch
  different files. The exceptions are `W/lib/analytics/eventProperties.ts` and `eventCatalog.ts`
  (T044 in US4, T048 in US5), which must be edited one after the other.

## Parallel Example: User Story 4

```bash
Task: "T033 readAccountOrigin.test.ts and externalReferrerDomain.test.ts"
Task: "T034 accountOriginCookie.test.ts"
Task: "T035 accountOriginCapture.test.tsx"
Task: "T036 readRequestAccountOrigin.test.ts"
Task: "T038 accountOriginSignup.test.ts"
```

## Implementation Strategy

### MVP First

1. Phase 1 and Phase 2.
2. US1 (the dashboard) and US2 (the first play): the funnel answers by source from the merge.
3. Stop and validate: `lib/analytics` and `playCalled.test.ts` green.

### Incremental Delivery

1. US3 adds the session charts' data.
2. US4 ships switched off; it is turned on later in the founder-approved policy change (one line).
3. US5 leaves the tutorial events ready for RED-129.

## Notes

- 54 tasks: Setup 2, Foundational 4, US1 10, US2 4, US3 11, US4 15, US5 2, Polish 6.
- Commit only when the owner asks; one pull request for the issue, titled
  `RED-130: Funil de retenção: eventos de uso e UTM de primeira visita na conta`.

## Revert check evidence (T049)

Each behaviour was broken in the source, the named tests run and seen failing, then the source
restored and the same tests seen passing.

| Behaviour removed                                                                  | Test that failed                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| funnel step filter dropped (`eventsNode(step.event)`)                              | chartQueries.test.ts "filters only the step that names properties"; retentionFunnelDashboard.test.ts "follows the visitor to the first finished game in 7 days, by the first page source"                                                                                                                        |
| funnel breakdown dropped                                                           | chartQueries.test.ts "splits by a breakdown, attributed to the first touch"; retentionFunnelDashboard.test.ts same funnel case                                                                                                                                                                                   |
| builder writes `breakdownAttributionType` on every funnel (existing chart altered) | existingDashboards.test.ts "keeps the queries of 'acquisition'" and "'retention'" (Snapshots 2 failed); chartQueries.test.ts "writes no filter and no breakdown for plain steps"                                                                                                                                 |
| daily retention without day 0 (`totalIntervals: days`)                             | chartQueries.test.ts "counts by day, day 0 and the days after it"; retentionFunnelDashboard.test.ts "shows the return to the game on each of the 7 days..."                                                                                                                                                      |
| person breakdown without the joined-person modifier                                | chartQueries.test.ts "joins the person's properties for a person breakdown"                                                                                                                                                                                                                                      |
| regex filter sent as exact                                                         | chartFilters.test.ts "matches a regex value as a pattern"; chartQueries.test.ts "filters the return event by its properties"; retentionFunnelDashboard.test.ts return case                                                                                                                                       |
| facade `firstOfGame: false`                                                        | firstOfGame.test.ts "marks only the first play after the kickoff, even after a reload" (`expected [ false, false, false, false ] to deeply equal [ true, false, false, false ]`); "marks the first play of a game whose first snap runs the kickoff itself"                                                      |
| `playSnap` sends nothing (`if (false)`)                                            | playCalled.test.ts both cases (`expected [] to deeply equal [...]`, `expected [] to have a length of 142 but got +0`)                                                                                                                                                                                            |
| `!played.replayed` guard dropped (`if (true)`)                                     | playCalled.test.ts "counts each play once ..." (`expected [ …(3) ] to deeply equal [ …(2) ]`: the retry sent a fourth event)                                                                                                                                                                                     |
| `first_of_game: false` sent always                                                 | playCalled.test.ts both cases (`expected [] to have a length of 1 but got +0`)                                                                                                                                                                                                                                   |
| `trackEvent` drops the transport                                                   | trackEvent.test.ts "sends at once with the leaving transport when asked, for a page about to close"                                                                                                                                                                                                              |
| store does not clear before sending (`session = null` removed)                     | playSessionStore.test.ts "ends after 30 idle minutes, lasting up to its last activity, and only once", "sends one end when leaving and the idle check meet at the same instant", "starts a new visit on activity after an idle end...", "ends the idle visit first when activity comes back after 31 minutes..." |
| idle end measured to `now` instead of `lastActivityAt`                             | playSessionStore.test.ts "ends after 30 idle minutes, lasting up to its last activity, and only once"; "ends the idle visit first..."                                                                                                                                                                            |
| `requestSnap` stops noting activity                                                | playSessionTracker.test.tsx "keeps the visit going while a live game plays in a visible tab"; requestSnap.test.ts "notes activity for an answer in a visible tab, not in a hidden one"                                                                                                                           |
| leave sent without the beacon option                                               | playSessionTracker.test.tsx "ends the visit as the page goes away, on the screen it was on" and "ends the visit when the game is left for another part of the site"; playSessionStore.test.ts "ends on leaving..." and "counts the games started and finished in it"                                             |
| `lastScreenOf` returns the raw segment                                             | lastScreenOf.test.ts "reads /play/x@y.com as other", "reads /play/unknown as other"                                                                                                                                                                                                                              |
| kickoff not counted / replayed kickoff counted                                     | openingKickoff.test.ts "counts a game started in the visit only when the server kicked it off now" (both reverts)                                                                                                                                                                                                |
| finish not counted                                                                 | finishLiveGame.test.ts "counts a game finished in the visit only when the server finished it now"                                                                                                                                                                                                                |
| snap finish not counted / replayed counted / watched counted                       | requestSnap.test.ts "counts the player's own game finished by the snap" / "does not count a finish answered again" / "does not count a watched game reaching its end"                                                                                                                                            |
| server reader ignores the switch                                                   | readRequestAccountOrigin.test.ts "reads neither the cookie nor the headers while the switch is off"; accountOriginSignup.test.ts "stores and sends nothing, and never reads the cookie, while the switch is off"                                                                                                 |
| capture ignores the switch                                                         | accountOriginCapture.test.tsx "reads and keeps nothing while the switch is off"                                                                                                                                                                                                                                  |
| GPC ignored in the browser                                                         | accountOriginCapture.test.tsx "keeps nothing when the browser asks not to be tracked"                                                                                                                                                                                                                            |
| `Sec-GPC: 1` ignored on the server                                                 | readRequestAccountOrigin.test.ts "answers nothing when the browser asks not to be tracked"; accountOriginSignup.test.ts "stores and sends nothing when the browser asks not to be tracked"                                                                                                                       |
| first visit replaced (no cookie-present check)                                     | accountOriginCookie.test.ts "never replaces the first one"; accountOriginCapture.test.tsx "keeps the first visit when a later one comes from elsewhere"                                                                                                                                                          |
| `utm_source` wins over `ref`                                                       | readAccountOrigin.test.ts "lets a partner's ref win over utm_source"                                                                                                                                                                                                                                             |
| `@` values kept                                                                    | readAccountOrigin.test.ts "drops a value that looks like an email", "drops an over-long value, an email and a domain that is not a host name", "is nothing when no field is left"                                                                                                                                |
| own domain kept as referrer                                                        | externalReferrerDomain.test.ts "keeps nothing for the site itself" (4 rows); readAccountOrigin.test.ts "keeps no referrer for the site's own address" (4 rows)                                                                                                                                                   |
| full referrer kept                                                                 | externalReferrerDomain.test.ts "keeps only the host of another site"; readAccountOrigin.test.ts "keeps another site's domain as the referrer, never the full address"                                                                                                                                            |
| `countNewAccount` null guard dropped                                               | accountOriginSignup.test.ts "keeps the origin of the request that counted the account, when two saw it new at once" (added after the first revert run showed verifyPlayer's own `signupCountedAt === null` check hid the guard)                                                                                  |
| `account_created` loses the four keys                                              | verifyPlayer.test.ts "counts a new account once, with how it signed up..."; accountOriginSignup.test.ts 4 cases                                                                                                                                                                                                  |
| `forget` does not clear the cookie                                                 | accountOriginCapture.test.tsx "forgets the kept origin once the account exists"                                                                                                                                                                                                                                  |
| shell does not pass `forget`                                                       | playerGameShell.test.tsx "forgets the first visit's origin kept in the browser once the account exists", "keeps the origin in the browser for a visitor without an account"                                                                                                                                      |
| a tutorial event loses its `offDashboard` reason                                   | catalogCoverage.test.ts "shows every event on a dashboard chart, or says why it stays off"; tutorialEvents.test.ts "defines tutorial_skipped in the catalog, off the dashboards until it is sent"                                                                                                                |

### Review fixes (after 31eafbf7)

| Behaviour removed                                                                     | Test that failed                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| funnel breakdown written as the `breakdowns` list again                               | chartQueries.test.ts "splits by a breakdown, attributed to the first touch"; retentionFunnelDashboard.test.ts "follows the visitor to the first finished game in 7 days, by the first page source"                                                                                               |
| `trackEvent` drops the send-at-once option (`{}`)                                     | trackEvent.test.ts "sends at once, past the batch queue, when asked, for a page about to close"                                                                                                                                                                                                  |
| leave sent without `{ sendInstantly: true }`                                          | playSessionTracker.test.tsx "ends the visit as the page goes away, on the screen it was on" and "ends the visit when the game is left for another part of the site"; playSessionStore.test.ts "ends on leaving..." and "counts the games started and finished in it"                             |
| sign-out ends the visit after `forgetPlayer()` (PostHog reset)                        | gameAnalyticsIdentity.test.tsx "ends the visit as the account's before letting go of it on sign-out" (`expected [ 'forgetPlayer', 'endPlaySession:leave' ] ...`)                                                                                                                                 |
| capture not mounted in the site layout                                                | app/(site)/layout.test.tsx "keeps the first visit's origin from every page of the site"                                                                                                                                                                                                          |
| capture not mounted in the ranking layout                                             | app/ranking/layout.test.tsx "keeps the first visit's origin of a visitor who lands on the ranking"                                                                                                                                                                                               |
| `signup_referrer_domain` written as null                                              | accountOriginSignup.test.ts "stores the referring site's domain"                                                                                                                                                                                                                                 |
| `scroll` not noted as activity                                                        | playSessionTracker.test.tsx "counts a scroll and the tab coming back into view as activity"                                                                                                                                                                                                      |
| tab coming back into view not noted as activity                                       | playSessionTracker.test.tsx "counts a scroll and the tab coming back into view as activity"                                                                                                                                                                                                      |
| facade `firstOfGame: false` (re-run with the replay case now asserting `firstOfGame`) | firstOfGame.test.ts all 3 cases, including "answers the first snap asked again as replayed, still the first play"                                                                                                                                                                                |
| session counts every call instead of each game once                                   | playSessionStore.test.ts "counts the games started and finished in it, each game once"                                                                                                                                                                                                           |
| finishing snap answered as `replayed` not counted                                     | requestSnap.test.ts "counts a finish answered again, as its first answer may never have arrived"                                                                                                                                                                                                 |
| retried (replayed) kickoff not counted                                                | openingKickoff.test.ts "counts a game started in the visit for a served kickoff, a retried one too"                                                                                                                                                                                              |
| GPC no longer forgets a kept origin                                                   | accountOriginCapture.test.tsx "forgets a kept origin when the browser asks not to be tracked"                                                                                                                                                                                                    |
| cookie-present check after reading the address and referrer                           | accountOriginCapture.test.tsx "reads neither the address nor the referrer once an origin is kept"                                                                                                                                                                                                |
| IPv4 hosts accepted as referrer domains                                               | externalReferrerDomain.test.ts "keeps nothing for an address by IP or loopback: http://192.168.0.1/page" and "...http://127.0.0.1:8080/"; readAccountOrigin.test.ts "drops a domain that is an IP address" (the IPv6 rows pass either way: a bracketed host never matches the host-name pattern) |
