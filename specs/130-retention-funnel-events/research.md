# Research: Retention Funnel: Usage Events and First-Visit Origin on the Account

All findings were read on the worktree at `93be20fc` (spec commit over `origin/main` `b1847afb`).
`posthog-js` 1.320.0 was read from the installed package in the main checkout
(`node_modules/posthog-js/dist/module.js` and its `.d.ts` files); the worktree had no
`node_modules` at planning time.

## R1. Does `posthog-js` 1.320.0, as the site starts it, set `$initial_utm_source` on identified accounts? (flagged by the spec)

**Decision**: Yes, for identified accounts only. The funnel's first step cannot be split by that
person property, because a visitor who never signs up has no person. The funnel uses PostHog's
per-event session entry source with first-touch attribution instead (R2). The return chart, whose
people are all identified accounts, keeps `$initial_utm_source`.

**Rationale** (what the code does with `postHogProvider.tsx`'s `init`, which passes only
`api_host`, `capture_exceptions` and `loaded`):

- Defaults in 1.320.0: `save_campaign_params: true`, `save_referrer: true`,
  `custom_campaign_params: []`, `persistence: 'localStorage+cookie'`,
  `person_profiles: 'identified_only'`, `session_idle_timeout_seconds: 1800`.
- On every `capture`, with `save_campaign_params` or `save_referrer` on, the persistence runs
  `set_initial_person_info()`: a `register_once` of `$initial_person_info` (the page's address and
  the referrer). It is written the first time PostHog captures anything in that browser and kept in
  the cookie and localStorage, so it survives new tabs and the move from `/` to `/play`.
- `get_initial_props()` turns it into `$initial_utm_source`, `$initial_utm_medium`,
  `$initial_utm_campaign`, `$initial_referrer`, `$initial_referring_domain`, `$initial_current_url`
  and the rest.
- Those props are sent as `$set_once` only when the event processes a person profile. With
  `identified_only`, that is false until `identify`. `identifyPlayer` (`gameAnalytics.ts`) calls
  `posthog.identify(accountId)`, whose `$identify` event carries the `$set_once`, so the
  identified person gets `$initial_utm_source` once.
- Anonymous events are sent with `$process_person_profile: false`: a visitor who never signs up
  has no person and no `$initial_*` properties.
- `ref` is not a PostHog campaign parameter (`custom_campaign_params: []`), so a partner link with
  only `?ref=` reaches PostHog as no source.
- The `$initial_*` values are those of the first page PostHog ever saw in that browser, not of
  the first page that carried a UTM. A person who first came directly and later through X counts as
  direct. `posthog.reset()` on sign-out clears the browser's copy; the person keeps its value
  (`$set_once`).

**Alternatives considered**:

- Split the funnel by person `$initial_utm_source` as FR-022 says: every visitor who never signs
  up falls into "none", so the visitor-to-account step by source would be wrong for every source.
  Rejected for the funnel and kept for the return chart. **This departs from FR-022's wording; the
  owner confirms it (plan, Open questions Q1).**
- Add `custom_campaign_params: ['ref']` or `person_profiles: 'always'` to the init: changes what
  PostHog records about every visitor, which the spec does not ask for and the policy review
  belongs to. Rejected here and listed as owner question Q2.

## R2. The funnel's split by source

**Decision**: Break the funnel down by the event property `$session_entry_utm_source`, with
`breakdownAttributionType: 'first_touch'`.

**Rationale**: since 1.320.0's `sessionPropsManager`, every browser event carries
`$session_entry_utm_source` (and `_medium`, `_campaign`, `$session_entry_referring_domain`), the
UTM of the page that opened the PostHog session. With first-touch attribution PostHog takes the
breakdown value from the person's first step (the `$pageview`) and keeps it for every later step.
The later steps are server events that carry no browser properties. An empty value is the direct
bucket. When the visitor signs up, PostHog merges the anonymous id into the account
(`$identify` with `$anon_distinct_id`), so one person moves through all five steps.

**Alternatives considered**: event property `utm_source`, which posthog-js registers in
`sessionStorage` per tab. A second tab of the same visit loses it. Rejected.

## R3. What `chartQueries.ts` supports today, and the smallest extension (flagged by the spec)

**Today**: `trendsChart` (series with `math` `total`, `dau` or `sum`, `mathProperty`, `label`,
exact-match event property filters; one event-property `breakdown`; display; interval; date);
`funnelChart` (event steps only, ordered, a window in days, last 30 days; no property filter, no
breakdown); `retentionChart` (weekly, `retention_first_time`, `targetEntity` and
`returningEntity` without filters, no breakdown); `stickinessChart`; `lifecycleChart`. Each passes
through `chart()`, which sets `filterTestAccounts: true` and lists the chart's events.
`catalogCoverage.test.ts` walks the query for `EventsNode.event` and for `{ type: 'events', id }`.

**Decision**: the smallest additions, each optional, so that every existing call builds the same
query (asserted by a test that compares a current chart's whole query before and after):

1. A shared `propertyFilters(record)` helper (`chartFilters.ts`) used by trends, funnels and
   retention. A `string | boolean` value stays `{ key, value, operator: 'exact', type: 'event' }`,
   as trends has it today. A `{ regex: string }` value becomes `operator: 'regex'`, needed for
   "a page under `/play`".
2. `TrendSeries.math` gains `'median'`, used with `mathProperty: 'duration_seconds'`.
3. `funnelChart` steps accept `EventName | ChartStep` (`{ event, properties }`). Options gain
   `breakdown?: ChartBreakdown` (`{ property, type: 'event' | 'person' }`), which writes
   `breakdownFilter: { breakdowns: [{ property, type }] }` and
   `funnelsFilter.breakdownAttributionType: 'first_touch'`.
4. `retentionChart` options gain `days` as an alternative to `weeks` (period `Day`), a `back` that
   may be a `ChartStep` (its `properties` written on `returningEntity`), and `breakdown`. A chart
   with a person-property breakdown also carries
   `modifiers: { personsOnEventsMode: 'person_id_override_properties_joined' }` (R4).

**Alternatives considered**: one HogQL `DataVisualizationNode` per new chart. It skips the
builders and the catalog walker, so `catalogCoverage.test.ts` could not see which events a chart
reads. Rejected.

## R4. Person properties on server events

**Decision**: the return chart's person breakdown asks PostHog to join the person's current
properties (`personsOnEventsMode: 'person_id_override_properties_joined'`).

**Rationale**: `account_created` is sent by the server after the first response that sees the
account. The browser's `$identify`, which sets `$initial_utm_source`, can arrive after it. With
persons-on-events, an event keeps the person properties it was ingested with, so many
`account_created` events would show no source. Joining at query time reads the value the person
has now.

**Risk**: whether PostHog's insight API keeps `modifiers` on a saved insight is checked after
`/sync-dashboards` (quickstart section 4). If it is dropped, the chart still answers, with more
"none". The fix is then a person-on-events setting of the project, which is the owner's call.

## R5. Where `playSnap` sends `play_called`, and how it knows the first play (flagged by the spec)

**Decision**: in `playSnap`'s action body, after `liveChange(...executeLivePlay...)` returns and
next to the existing `sendGameFinished` call:
`if (!played.replayed) captureServerEvent(player, 'play_called', {...})`. `captureServerEvent`
already defers the send with `after()`. The play was saved inside `runLiveChange`'s transaction
before `executeLivePlay` returned, so the snap never waits for PostHog (FR-001, FR-005).
`executeLivePlay` (league facade) adds `firstOfGame: worker.playCount === 1` to its result.

**Rationale**: `worker.playCount` is part of the saved situation (`liveGameStore/situation.ts`,
`situationSchema.ts`), restored by `applySituation` under the row lock. `playLivePlay` increments
it once per play it runs. The opening kickoff (`playLiveOpeningKickoff`, or the legacy path in
`playLivePlay` when the game was never kicked off) does not increment it. So after the change,
`playCount === 1` holds for exactly one play per game, decided from the saved state under the lock.
A retry with the same snap is answered as `replayed` and sends nothing. A stale snap is refused. A
reload or a second tab continues from the saved count (FR-003, FR-004). `watchSnap` and
`finishLiveGame` (simulate the rest, instant speed) never go through `playSnap`. `playSnap` strips
`firstOfGame` from its answer, so the client's `PlayedSnap` type does not change.

**Note for the owner**: `play.playType` answers the type recorded for the play: `run`, `pass`,
`screen`, `draw`, `play_action`, `qb_sneak`, `punt`, `field_goal`, `kneel`, `spike` (the
`PlayCall` union, with a scramble recorded as `run`). The list in FR-002 is the action's input enum.
`extra_point` and `two_point_conversion` arrive as follow-ups, not as `play.playType`, and
`screen`, `draw`, `play_action` and `qb_sneak` do arrive. The event sends `play.playType` as FR-002
defines it ("as `play.playType` answers it"); the property is typed `string`.

**Alternatives considered**: counting rows in `plays` for the game (two queries per snap, and the
kickoff row has to be excluded); `played.nextSnap === 2` (wrong for a game kicked off by the legacy
path, and it leans on the snap numbering).

## R6. `trackEvent` sending at once on leave

**Decision** (corrected after review): `trackEvent(event, properties, options?)` with
`options: { sendInstantly: true }`, which is available only for events that have properties. It
calls `posthog.capture(event, properties, { send_instantly: true })`, and calls `capture` with two
arguments when no option is given. The existing `trackEvent.test.ts` asserts two-argument calls.

**Rationale**: in 1.320.0, `capture` with `send_instantly` skips the batch queue, so a `pagehide`
handler's event is sent before the page goes. `capture` ignores `CaptureOptions.transport`: the
request goes by keepalive fetch, not `sendBeacon`. The first design asked for `sendBeacon`, which
did nothing; keepalive fetch is accepted and posthog-js is not upgraded (spec Clarifications). Only `lib/analytics/` calls PostHog, so
`noRawCapture.test.ts` stays green.

## R7. Ending a session once

**Decision**: a module store `game/lib/analytics/playSession/playSessionStore.ts` holds the tab's
session: `startedAt`, `lastActivityAt`, `gamesStarted`, `gamesFinished` and the current screen. A
tracker component in `GameShell` wires the browser to it: `pointerdown`, `keydown`, `touchstart`,
`scroll` (passive), `visibilitychange` to visible, `pagehide`, a 30-minute check and the pathname.

- Activity after 30 minutes of nothing first ends the old session as idle (duration up to its last
  activity), then starts a new one. A background tab's throttled timer therefore never misses an
  idle end.
- The end clears the session before it sends. Leave after idle, idle and leave together, and a
  double `pagehide` find no session and send nothing (FR-011).
- `pagehide` and the tracker's unmount (leaving `/play` for the site) end with `leave` and the
  beacon transport. No activity means no session, so React's development double mount sends
  nothing.
- `requestSnap` notes activity when a snap answers while `document.visibilityState === 'visible'`
  (a live game playing in a visible tab, FR-007). `executeBackendKickoff` counts a game started on
  a non-replayed kickoff; `requestSnap` (own live game, `gameState.isCompleted && !replayed`) and
  `finishLiveGame` (`finishedNow`, which covers simulate the rest and instant speed) count a game
  finished. `finishLiveGame` passes `finishedNow` through from the action's answer.

**Alternatives considered**: `visibilitychange` to hidden as the leave signal, which PostHog and
web.dev advise for mobile. FR-007 says "hidden for good", and a hidden-then-shown tab would end the
session too early. Rejected; the spec accepts the loss on killed mobile tabs. `beforeunload`:
unreliable on mobile and blocks the bfcache. Rejected.

## R8. `last_screen`

**Decision**: `lastScreenOf(pathname)` returns the first segment after `/play` only when it is
one of the game's top-level screens (the folders under `app/play/`: `about`, `auth`, `dashboard`,
`draft`, `fired`, `forgot-password`, `franchise`, `game`, `help`, `job`, `login`, `market`, `news`,
`players`, `profile`, `renewals`, `reset-password`, `roster`, `schedule`, `signup`, `standings`,
`updating`, `username`, `watch`), `entry` for `/play` itself, and `other` for
anything else. A typed address can never put free text into the event (FR-010, FR-019).

## R9. The first-visit origin in the browser, readable by the server

**Decision**: a first-party cookie `rzb_origin`, `Path=/`, `Max-Age=2592000` (30 days),
`SameSite=Lax`, `Secure` on https. Its value is the URI-encoded JSON of
`{ utmSource, utmMedium, utmCampaign, referrerDomain }`. It is set by `AccountOriginCapture` (a
client component in the site, game and ranking layouts) only when the switch is on, the browser
does not send GPC (`navigator.globalPrivacyControl !== true`), no cookie exists yet and the visit
carries an origin.

**Rationale**: `sessionStorage` (the waiting list's store) dies with the tab, and the email
confirmation link opens a new one. A cookie survives that and the provider redirects, and the
server reads it at account creation without another request. Max-Age gives the 30-day limit.

**Clearing the copy (FR-017)**: a Server Component cannot delete a cookie. `PlayerGameShell`
already awaits `verifyPlayer()`, which counts and stores the origin in the same request. It renders
`<AccountOriginCapture forget={player !== null} />`, so the browser drops the cookie after the
render in which the server has read it. A cookie set after the account exists, from a later
campaign visit, is never read (`signup_counted_at` is set) and is dropped on the next `/play` page.
The layout does not render again on a client-side navigation. So when a signup turns into a session
without a full page load (email confirmation off, as on the local stack), the cookie stays until the
next full `/play` load. The account was already counted, so it is never read again, and it expires
at 30 days anyway. The email confirmation link and a provider's return are full loads, so in
production the cookie is dropped at once. Listed as a risk in the plan.

**Alternatives considered**: deleting the cookie in `proxy.ts`. The proxy knows the session but
not whether the account was counted. Rejected. A Server Action called from the client to store the
origin: a second request that can race the first `verifyPlayer`. Rejected.

## R10. Cleaning the origin (FR-015, FR-016, FR-018)

**Decision**: `lib/campaign/readAccountOrigin.ts` builds on `readCampaign` (`?ref`, `utm_*`:
trimmed, 1 to 100 characters, `ref` lowercased `[a-z0-9-]{2,40}`). It adds:
`utmSource = ref ?? utm_source` (the rule `signupOrigin` gives the waiting list, without its
`'website'` default), and drops any value holding `@`.
`lib/campaign/externalReferrerDomain.ts` keeps only the host of `document.referrer`, lowercased.
It drops the host when it is empty, not a host name (`^[a-z0-9.-]{1,253}$`), equal to the page's
own host (which covers a preview address), `redzoneboss.com` or a subdomain of it, `localhost` or a
loopback address. The server never trusts the cookie: `cleanAccountOrigin(values)` applies the same
checks again to what it decodes. `readCampaign.ts`, `campaignStore.ts`, `signupOrigin.ts`,
`campaignCapture.tsx`, the signup route and `newsletter_signup` do not change.

## R11. The consent switch (FR-012, FR-013)

**Decision**: `lib/campaign/accountOriginSwitch.ts` exports `ACCOUNT_ORIGIN_ENABLED = false`.
Turning the feature on is one line in that file, shipped with the founder-approved policy text.
While it is false, `AccountOriginCapture` returns before reading the address, the referrer or the
cookie. `readRequestAccountOrigin()` returns `null` before reading cookies or headers.
`countNewAccount` then writes nulls, and `account_created` carries four nulls. With the switch on,
the server also drops the origin when the request sends `Sec-GPC: 1`. Tests set the switch with
`vi.mock('@/lib/campaign/accountOriginSwitch', ...)`.

**Alternatives considered**: an environment variable or a `feature_flags` row. Either can be
turned on without the policy text, which FR-012 forbids. Rejected.

## R12. Where the account's origin lives

**Decision**: four nullable `text` columns on `users`: `signup_utm_source`, `signup_utm_medium`,
`signup_utm_campaign`, `signup_referrer_domain`, written by the same `update` in `countNewAccount`
that sets `signup_counted_at` (`where signup_counted_at is null`). So they are written once, by
whichever request counts the account. They are deleted with the account (`users_id_fkey` is
`ON DELETE CASCADE` on `auth.users`). The migration is generated by drizzle-kit (`data-model.md`).

**Alternatives considered**: an `account_origins` table, which adds a join and a foreign key for
four values written once. Rejected.

## R13. File size limits already exceeded

`eventProperties.ts` (154 lines, types limit 150) and `eventCatalog.ts` (205) already exceed their
limits, and CLAUDE.md asks for "one entry in each" per event. The new entries go there, which is
recorded in Complexity Tracking. The tutorial types and the account-origin property type go in a
new `lib/analytics/tutorialEventProperties.ts` and in `lib/campaign/types.ts`, keeping the
addition to `eventProperties.ts` to the entries themselves.
`backgroundGameSimulationFacade.ts` (1584 lines) gains one line in `executeLivePlay`'s return and
its type.
