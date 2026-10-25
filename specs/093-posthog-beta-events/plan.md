# Implementation Plan: PostHog Events for the Beta, a Typed Catalog and Dashboards That Grow With Every Feature

**Branch**: `lpansarini/red-93-eventos-do-posthog-para-o-beta-catalogo-tipado-eventos-de` | **Date**: 2026-10-25 |
**Spec**: [spec.md](spec.md)

## Summary

One catalog in `packages/website/lib/analytics/` types every event the site and the game send and
says which dashboard chart reads it. The browser keeps `posthog-js` for what only it sees; the
server sends the funnel and outcome events with `posthog-node` after the response (`after()`), so a
blocked browser loses nothing and no action waits. The dashboards are declared next to the catalog
as PostHog queries; tests tie the two together, and `/sync-dashboards` writes them to Redzone's
PostHog through the connector. Spec Kit's templates, the constitution and `CLAUDE.md` make the
"Measurement" step part of every issue.

## Technical Context

- **Language/Version**: TypeScript, Next.js 16.1 App Router (React 19), Node 22.
- **New dependency**: `posthog-node` 5.55.1 (2026-10-08, the newest release at least two weeks old)
  in `@endzone/website`, pinned like `posthog-js`.
- **Storage**: one column, `users.signup_counted_at timestamptz` (migration
  `20261025142524_signup_counted_at.sql`, which also sets it to `created_at` for the accounts that
  exist), so "account created" is sent exactly once whatever path made the account.
- **Testing**: Vitest (site and game projects), PGlite for the database; the league's facade tests
  for the replay flags.
- **Constraints**: the free PostHog plan (per-snap events stay out); the player's action never waits
  on PostHog; nothing is sent where the key is missing (tests, local stacks).

## Design

### Catalog (`lib/analytics/eventCatalog.ts`, `types.ts`)

- Two interfaces in `eventProperties.ts` map each event to its properties: `BrowserEventProperties`
  and `ServerEventProperties`. Their keys are the event names; `EventName` is their union. Properties
  use `snake_case`, as PostHog's own do.
- `EVENT_CATALOG` is typed `{ [E in BrowserEventName]: EventEntry<'browser'> } & { [E in
ServerEventName]: EventEntry<'server'> }`, so a new event without an entry, or with the wrong
  source, does not compile. An entry has `description` and, only when no chart uses the event,
  `offDashboard: '<reason>'`.
- `featureCatalog.ts`: `FEATURES`, a record from a feature key (`hq.standings`,
  `live.player_stats`, …) to what it is; `FeatureName` is its key type. `feature_used` takes a
  `FeatureName`.
- Old names stay (`game_login`, `franchise_chosen`, `game_started`, `game_finished`,
  `week_advanced`, `newsletter_signup`, `link_clicked`, `$pageview`) so their history stays in the
  same charts. The game-side ones move from the browser to the server.

### Sending

- Browser: `lib/analytics/trackEvent.ts`, `trackEvent<E extends BrowserEventName>(event,
properties)`, a no-op until `posthog-js` loaded. It replaces `trackGameEvent` and the raw
  `posthog.capture` calls in `postHogProvider`, `signupForm` and `wrapperLink`.
  `game/lib/analytics/gameAnalytics.ts` keeps `identifyPlayer` and `forgetPlayer` only.
- Server: `game/server/analytics/captureServerEvent.ts` (`server-only`),
  `captureServerEvent(person, event, properties)`. Without `NEXT_PUBLIC_POSTHOG_KEY` it does
  nothing. Otherwise it schedules with `after()` a fresh `PostHog` client (`flushAt: 1,
flushInterval: 0`), captures with `distinctId: player.authUserId` and
  `$set: { is_admin, invited, team_id }`, and awaits `shutdown()`; a failure is logged, never
  thrown.
- Server tests: the setup replaces the sender with `testAnalytics`, which keeps what was sent;
  `serverEventsForTest('<event>')` reads it.
- `noRawCapture.test.ts` reads the site's and the game's source and fails if `posthog.capture(`,
  `posthog?.capture(` or `.capture({` appears outside `lib/analytics/`: the catalog cannot be
  skipped.

### Server events and where they fire

| Event                   | Properties                                                                                                                      | Fired by                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `account_created`       | `method` (`email` · `google` · `apple` · `discord`)                                                                             | `verifyPlayer`, the first time it sees an account (below)                                                          |
| `game_login`            | `method`                                                                                                                        | email: a `recordSignIn` action the login screen calls after `signInWithPassword`; providers: `/play/auth/callback` |
| `username_chosen`       | —                                                                                                                               | `chooseUsername`                                                                                                   |
| `franchise_chosen`      | `team_id`, `team` (abbreviation)                                                                                                | `chooseTeam`                                                                                                       |
| `game_started`          | `game_id`, `week`                                                                                                               | `kickoff`, unless the answer was the stored one (a retried snap)                                                   |
| `game_finished`         | `game_id`, `week`, `result` (`win` · `loss` · `tie`), `points_for`, `points_against`, `finished_by` (`snap` · `simulated_rest`) | `playSnap` when this snap ended the game (not a replay); `finishGame` when that call ended it                      |
| `week_advanced`         | `week` (the week reached)                                                                                                       | `advanceWeek`                                                                                                      |
| `roster_status_changed` | `status`, `position`                                                                                                            | `setPlayerStatus`                                                                                                  |
| `settings_changed`      | `settings` (names of the changed settings)                                                                                      | `updateSettings`                                                                                                   |

The games table has no playoff marker, so the playoffs show as weeks past the regular season in
the week breakdowns rather than as a property guessed from the week number.

- **Once per game**: `runLiveChange` already knows when it answers a repeated snap from the saved
  answer; the facade returns it as `replayed` from `executeLivePlay` and
  `executeLiveOpeningKickoff`, and `finishLiveGame` returns `finishedNow` (the game was not over
  before the call). The second of two simultaneous requests waits on the game's lock and then takes
  the replay path, so it counts once too.
- **Once per account**: `verifyPlayer` reads `users.signup_counted_at`; when it is null it schedules
  `countNewAccount`, an
  `update users set signup_counted_at = now() … where signup_counted_at is null returning` the
  provider from `auth.users.raw_app_meta_data`, and sends `account_created` only when the update
  returned a row. The migration sets the column to `created_at` for the accounts that exist, so they
  are not counted again.

### Browser events

| Event                        | Properties                                                | Where                                       |
| ---------------------------- | --------------------------------------------------------- | ------------------------------------------- |
| `$pageview`                  | `$current_url`                                            | `PostHogPageView` (as today)                |
| `newsletter_signup`          | as today                                                  | site sign-up form                           |
| `link_clicked`               | as today                                                  | `WrapperLink`                               |
| `live_speed_changed`         | `speed`                                                   | `setSimulationSpeed`                        |
| `live_paused`                | —                                                         | `pauseGame` (button, keyboard)              |
| `live_coach_decides_toggled` | `enabled`                                                 | `toggleAiDecisionMaker`                     |
| `fourth_down_decision`       | `decision` (`punt` · `field_goal` · `go_for_it` · `auto`) | `submitDecision`                            |
| `feature_used`               | `feature` (`FeatureName`)                                 | Central links, live game tabs, theme switch |

The first features: each Central block's link (division table, roster pulse, calendar, the week
without a game), the tabs of the live game's player stats panel and pause menu, and the header's
theme switch. The tutorial is switched off in the game (its start does nothing), and the help menu
is not rendered anywhere, so neither has events; resuming is left out because the game resumes by
itself too.

### Dashboards (`lib/analytics/dashboards/`)

- `chartQueries.ts`: small builders (`trendsChart`, `funnelChart`, `retentionChart`,
  `stickinessChart`, `lifecycleChart`) that take catalog event names and return a chart: its `key`,
  `name`, `description`, the PostHog query (`InsightVizNode` over the matching query kind, with
  `filterTestAccounts: true`) and `events`, the catalog events it reads.
- One file per dashboard (`acquisitionDashboard.ts`, `engagementDashboard.ts`,
  `retentionDashboard.ts`), gathered in `dashboardDefinitions.ts` as `DASHBOARDS`, with stable keys:
  - **Redzone · Aquisição**: accounts created per day by method; the funnel
    `account_created → franchise_chosen → game_started → game_finished → week_advanced` (14 days);
    players signed in per day by method; usernames chosen; site visitors and waiting-list sign-ups;
    site links clicked.
  - **Redzone · Engajamento**: active players per day and per week (any event); games started and
    finished; how games end (`finished_by`); results; how far into the season people get
    (`week_advanced` by week); franchises chosen; features used (`feature_used` by `feature`,
    unique players); fourth-down decisions; "the coach decides" switched; speed chosen; pauses;
    roster changes; settings changed.
  - **Redzone · Retenção**: weekly retention `account_created → game_finished`; lifecycle of
    `game_started`; stickiness of `game_finished` (days in the last 30).
- `POSTHOG_PROJECT_TOKEN_PREFIX` names the Redzone project (`phc_2IHH70`, the key in the live
  site's bundle) so the sync refuses another one.
- `printDashboards.ts` + `yarn analytics:dashboards` print the definitions as JSON for the sync.
- `catalogCoverage.test.ts`: every entry has a description; every event either appears in a chart's
  `events` or has `offDashboard`, never both; chart keys are unique; every chart's PostHog query
  names only the events in its `events`.

### `/sync-dashboards` (`.claude/skills/sync-dashboards/SKILL.md`)

1. `project-get`; stop unless `api_token` starts with `POSTHOG_PROJECT_TOKEN_PREFIX`, and say which
   project the connector sees.
2. `yarn analytics:dashboards` for the definitions.
3. For each dashboard: find it by the tag `redzone-managed` and its key in the description, create
   it if missing. For each chart: find the insight by the tag `rz:<chart key>`; create it, or update
   its name, description and query when they differ; put it on its dashboard. Never delete an
   insight the definitions no longer name: list it for the owner.
4. Set the project's test account filter to leave out `is_admin = true` when it does not.
5. Report what was created, updated and left alone. A second run reports no change.

`/finish-issue` gains a step: when the merged diff touched `lib/analytics/`, run `/sync-dashboards`.

### Process (every future feature)

- Constitution 1.1.0 (MINOR): principle **VI. Measured Features**, every feature names its events
  in the catalog and its dashboard changes in the definitions, or says in the spec why it needs
  none; `/sync-dashboards` runs after the merge.
- `.specify/templates/overrides/spec-template.md` gains `## Measurement _(mandatory)_`; a new
  `overrides/tasks-template.md` (copy of the core one) gains the measurement task in the polish
  phase; the plan template's Constitution Check reads the constitution, so it needs no change.
- `CLAUDE.md` gains an "Analytics" section: the catalog, the two send functions, the dashboards,
  `/sync-dashboards`.
- Privacy (`privacySections.ts`): the game's paragraph names what is now measured, tied to the
  account id, never the email; updated date.

## Constitution Check

- **I**: spec from RED-93 with the issue verbatim; every hunk maps to an FR below.
- **II**: tests for the catalog coverage, the raw-capture guard, the server sender (no key, failure,
  properties), each action's event (sent, and not sent on a replay or a refusal), the replay flags
  in the league, the account counter (once, then never), and each browser event at its control.
- **III**: one unit per file under `lib/analytics/`; types in `types.ts`; no barrels.
- **IV**: the replay flag is read from the server's own decision; the client still invents nothing.
- **V**: one new migration (column + backfill), generated from the schema plus a data statement.
- **Change of process**: the constitution amendment goes through `/speckit-constitution` rules
  (version bump, Sync Impact Report).

## FR map

| FR     | Where                                                                  |
| ------ | ---------------------------------------------------------------------- |
| FR-001 | `eventCatalog.ts`, `featureCatalog.ts`, `types.ts`                     |
| FR-002 | `trackEvent.ts`, `captureServerEvent.ts`                               |
| FR-003 | `catalogCoverage.test.ts`, `noRawCapture.test.ts`                      |
| FR-004 | server table above; facade `replayed`/`finishedNow`; `countNewAccount` |
| FR-005 | browser table above                                                    |
| FR-006 | `$set` in `captureServerEvent`; test account filter in the sync        |
| FR-007 | `after()`; replay flags; `signup_counted_at`                           |
| FR-008 | `dashboards/`                                                          |
| FR-009 | `.claude/skills/sync-dashboards/`, `/finish-issue` step                |
| FR-010 | constitution, templates, `CLAUDE.md`                                   |
| FR-011 | `privacySections.ts`                                                   |

## Out of scope

Per-snap events, error tracking, replay settings, surveys, the email in game events, deleting
dashboards or insights from PostHog.
