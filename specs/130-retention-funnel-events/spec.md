# Feature Specification: Retention Funnel: Usage Events and First-Visit Origin on the Account

**Linear**: RED-130 (https://linear.app/redzonegame/issue/RED-130/funil-de-retencao-eventos-de-uso-e-utm-de-primeira-visita-na-conta)

**Feature Branch**: `lpansarini/red-130-funil-de-retencao-eventos-de-uso-e-utm-de`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-130: Funil de retenção: eventos de uso e UTM de primeira visita na conta. New catalog events `play_called`, `session_ended`, `tutorial_shown`, `tutorial_step_completed` and `tutorial_skipped`; keep the first visit's `utm_source`, `utm_medium`, `utm_campaign` and referrer on the game account at signup and send them in `account_created`, only with the site's current consent; a PostHog funnel dashboard by source, from visitor to a return within 1 to 7 days."

**Player notes**: none

## Original Issue

**RED-130: Funil de retenção: eventos de uso e UTM de primeira visita na conta**

Project: Fundação técnica · Labels: Improvement · Priority: Urgent · Milestone: none · one comment
(below), which raised the priority.

> ## Contexto
>
> Hoje o PostHog mostra quem criou conta e quem iniciou e terminou jogo, mas não mostra a primeira jogada, onde a pessoa para, quanto tempo ficou, nem de qual fonte veio: nenhuma das contas tem UTM. Sem isso não dá para saber se um convite do X funcionou.
>
> ## Escopo
>
> - Novos eventos no catálogo (`eventProperties.ts`, `eventCatalog.ts`), um por entrada, conforme a constituição do projeto: `play_called` (jogo, semana, tipo de jogada, é a primeira do jogo?), `session_ended` (duração, jogos iniciados e terminados, última tela), `tutorial_shown`, `tutorial_step_completed`, `tutorial_skipped`.
> - Guardar o `utm_source`, `utm_medium`, `utm_campaign` e o referenciador da primeira visita na conta no cadastro e enviá-los em `account_created`. Só quando houver consentimento atual do site.
> - Painel de funil no PostHog: visitante, cadastro, time escolhido, primeira jogada, jogo terminado, volta em 1 a 7 dias, por fonte. `catalogCoverage.test.ts` deve passar.
>
> ## Critérios de aceite
>
> - Em um teste, uma conta nova com UTM tem os valores no `account_created`; sem consentimento, nenhum UTM é guardado.
> - `session_ended` é enviado ao sair da página e ao ficar ocioso, sem duplicar.
> - Nenhum dado pessoal nos eventos (sem e-mail nem nome).
> - O painel de funil existe e responde por fonte.
>
> ## Esforço e riscos
>
> P a M (3 a 5 dias). Riscos: `session_ended` no navegador perde eventos (usar `sendBeacon`); consentimento e LGPD (revisar a política antes). Mudar o formulário ou a política da newsletter exige aprovação explícita do fundador.
>
> ## Dependências
>
> Relacionada à [RED-127](https://linear.app/redzonegame/issue/RED-127/prospeccao-atribuicao-de-cadastros-por-fonte-so-o-que-faltar): aquela cobre a origem do cadastro na lista de e-mails; esta cobre a conta do jogo. Combinar para não guardar o UTM duas vezes. Precede a issue da primeira partida guiada.

Comment by Luiz Pansarini, 2026-11-26:

> **Prioridade máxima (decisão do CEO, 26/11):** o jogo já está aberto ao público e entra tráfego sem medição. Eventos de uso e UTM sobem para o topo do quadro, junto com RED-131 e RED-129. A RED-129 depende desta.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, taking the most conservative
reasonable reading. The owner confirms or changes each one before `/speckit-plan`.

- Q: What is "the site's current consent" for keeping the origin on the account? → A: The site
  has no consent banner and no consent state for analytics (Findings). The privacy policy lists the
  origin only for the waiting list, not for game accounts, and does not list a referrer at all.
  So today nothing covers it. The origin is built but kept behind one switch that starts **off**.
  While it is off, nothing about the origin is read, kept in the browser, stored or sent. It is
  turned on only in the same change that puts the founder-approved policy text live (FR-012,
  draft in Assumptions). Decided unattended; owner to confirm.
- Q: Does a person's own browser signal count? → A: Yes. When the browser sends Global Privacy
  Control, no origin is kept for that person, even with the switch on (FR-013). Decided unattended;
  owner to confirm.
- Q: The tutorial is disabled and mounted nowhere. What happens to `tutorial_shown`,
  `tutorial_step_completed` and `tutorial_skipped`? → A: This issue defines them in the catalog,
  with their properties, so RED-129 only has to send them. Nothing sends them here. Each carries an
  `offDashboard` reason that RED-129 removes when it adds the sending and a chart (FR-020). Decided
  unattended; owner to confirm.
- Q: The player does not pick plays: the server calls every play except the 4th-down decision.
  What is `play_called`? → A: Every play the server runs for the player's own live game when the
  game asks for the next snap, with the type actually played. Replayed answers, watched games and
  "simulate the rest" are not counted (FR-001 to FR-005). Decided unattended; owner to confirm.
- Q: What ends a session? → A: Leaving the game (closing or reloading the tab, or going from
  `/play` to another part of the site) or 30 minutes with no activity, the same idle limit PostHog
  uses. A live game playing in a visible tab counts as activity. One `session_ended` per session,
  at most (FR-006 to FR-011). Decided unattended; owner to confirm.
- Q: What is the "source"? → A: The same meaning the waiting list already uses
  (`lib/campaign/signupOrigin.ts`): a partner's `ref` wins over `utm_source`. The referrer is kept
  as its domain only, and only when it is another site. Values that look like an email are
  dropped (FR-015, FR-016). Decided unattended; owner to confirm.
- Q: How does the funnel split by source when the first step is an anonymous visitor? → A: By
  PostHog's own first-visit source of the person, which PostHog already records for every visitor
  and keeps after the game identifies the account. The account's stored origin is charted from
  `account_created` once the switch is on (FR-022, FR-024). Decided unattended; owner to confirm.
- Q: `newsletter_signup` sends the email and the name to PostHog today. Part of this issue? → A:
  No. It is the waiting list's form, which only the founder may change. It is flagged for the
  owner (Assumptions). Decided unattended; owner to confirm.
- Q: How does this combine with RED-127? → A: Both use the same reading and cleaning of campaign
  values (`lib/campaign/readCampaign.ts`). The account keeps its own origin in one place. The
  waiting list's flow, form and storage do not change (FR-018). Decided unattended; owner to
  confirm.
- Q: posthog-js 1.320.0 ignores `capture`'s `transport` option, so `session_ended` cannot go by
  `sendBeacon` on leave. Upgrade, or accept what it does? → A: Accept it: the leave is sent at
  once, past the batch queue, by posthog-js's keepalive fetch, and posthog-js is not upgraded
  (FR-008, found in review). Decided unattended; owner to confirm.
- Q: PostHog records no person property for a visitor who never signs up
  (`person_profiles: 'identified_only'`), so `$initial_utm_source` cannot split the funnel's first
  step. Which source splits the funnel? → A: The event property `$session_entry_utm_source` of the
  first page, with first-touch attribution (plan Q1). The return chart keeps the person's
  `$initial_utm_source`. PostHog's settings stay unchanged, so a partner link with only `?ref=`
  shows as direct there (plan Q2). `play_type` sends the type as the game records it; FR-002's list
  is corrected to the values a snap answers (plan Q3). Decided unattended; owner to confirm.

## Design source

None. No screen is added or changed. The events and the origin are invisible to players, and the
new dashboard lives in PostHog, not in the game. No artboard on the "Redzone Boss Admin" canvas
was given, and the issue changes nothing a player sees. The privacy policy text that the origin
needs is a separate change, approved by the founder (Assumptions); it changes text on a page, not a
layout.

## Findings in the code

What the spec builds on, read on 2026-11-28 on `origin/main` (`b1847afb`):

- **The catalog.** `packages/website/lib/analytics/eventProperties.ts` types each event (browser
  and server), `eventCatalog.ts` describes it, `featureCatalog.ts` names the parts counted by
  `feature_used`. `catalogCoverage.test.ts` fails when an event is on no chart and has no
  `offDashboard` reason, when a chart's query asks for an event it does not declare, and when a
  chart does not filter test accounts. `noRawCapture.test.ts` lets only `lib/analytics/` and
  `game/server/analytics/` call PostHog.
- **Senders.** `trackEvent` (`lib/analytics/trackEvent.ts`) calls `posthog.capture(event,
properties)` with no options, so it cannot ask for `sendBeacon` today. `captureServerEvent`
  (`game/server/analytics/captureServerEvent.ts`) sends after the response, with the account id
  as distinct id and `is_admin`, `invited`, `team_id` as person properties.
- **PostHog in the browser.** `components/postHogProvider/postHogProvider.tsx` starts
  `posthog-js` 1.320.0 with default options (no consent mode, no `respect_dnt`) and sends
  `$pageview` by hand. It is mounted by three layouts: `app/(site)/layout.tsx`, `app/play/layout.tsx`
  and `app/ranking/layout.tsx`. `game/lib/analytics/gameAnalytics.ts` identifies the player by the
  account id (`identifyPlayer`) and resets on sign-out.
- **Consent today.** There is no cookie banner and no consent state for analytics anywhere in
  the site or the game. The only consent fields are the partner form's checkbox
  (`components/partnerForm/partnerForm.tsx`, `consented_at` in `lib/partners/savePartnerApplication.ts`)
  and the waiting list's line linking to the policy (`components/signupForm/signupForm.tsx`). The
  game's signup screen (`game/screens/signupScreen/signupScreen.tsx`) has no consent or policy
  text. The policy (`components/privacyPolicy/privacySections.ts`, updated 25 October 2026) lists
  "a origem do cadastro" only for the waiting list; game accounts list email, username, password,
  franchise, careers and games. It bases usage statistics on legitimate interest (LGPD art. 7º,
  IX) and lists what PostHog records in the game.
- **Campaign capture today (what RED-127 builds on).** `components/campaignCapture/campaignCapture.tsx`,
  mounted only in `app/(site)/layout.tsx`, reads `ref` and `utm_*` from the address
  (`lib/campaign/readCampaign.ts`: trims, at most 100 characters, `ref` lowercased and limited to
  `[a-z0-9-]{2,40}`) and saves them in `sessionStorage` (`lib/campaign/campaignStore.ts`, key
  `rzb-campaign`, the most recent visit wins, one tab only). The waiting list (`app/api/signup/route.ts`)
  and the partner form send it, and `signupOrigin` makes `source = ref ?? utm_source ?? 'website'`.
  `newsletter_signups` has `source`, `utm_medium`, `utm_campaign`, `utm_content`
  (`supabase/migrations/20261012152004_signup_campaign.sql`). Nothing captures a campaign on `/play`
  or `/ranking`, nothing keeps the referrer, and the game account keeps no origin. RED-127 is still
  in the backlog; nothing of it is on `main`.
- **Account creation.** Email signup calls `supabase.auth.signUp` in the browser
  (`game/lib/auth.tsx`), with the confirmation link back to `/play`; Google, Apple and Discord come
  back through `completeOAuthSignIn` (`game/server/auth/completeOAuthSignIn.ts`). `account_created`
  is sent from `verifyPlayer` (`game/server/session/verifyPlayer.ts`) the first time the game sees
  the account: `countNewAccount` (`game/server/analytics/countNewAccount.ts`) sets
  `users.signup_counted_at` once and reads the provider from `auth.users`. With email
  confirmation on, that first time is usually in the tab the confirmation link opens, so a value in
  `sessionStorage` of the signup tab is gone by then.
- **Plays.** The player does not pick plays. `executePlayAsync.ts` (`game/lib/gamePlay/`) asks
  for `auto` on every snap except the player's 4th-down decisions (`punt`, `field_goal`,
  `go_for_it`) and the automatic punt deep in their own half, and prefetches the next `auto` snap.
  Each request reaches the Server Action `playSnap` (`game/server/actions/games/playSnap.ts`),
  which runs `executeLivePlay` (`packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`)
  and answers the play actually run (`play.playType`) and whether it was a `replayed` answer. The
  opening kickoff is a separate action, `kickoff.ts`, which already sends `game_started`. Watched
  games use `watchSnap`; "simulate the rest" runs `executeLivePlay` inside the facade, not through
  `playSnap`.
- **Tutorial.** `game/lib/onboarding.tsx` (`OnboardingProvider`, mounted in
  `game/components/gameShell/gameShell.tsx`) marks the tutorial as always completed, and its
  `startTutorial`, `stopTutorial` and `goToStep` only log "Tutorial is disabled".
  `TutorialOverlay` and `WelcomeModal` (`game/components/onboarding/`) are mounted nowhere. The
  steps in `game/lib/tutorial/tutorialContent.ts` are in English and cover the franchise screen.
  RED-129 ("primeira partida guiada") builds the real tutorial and requires these three events.
- **Dashboards.** `lib/analytics/dashboards/` declares three dashboards (acquisition, engagement,
  retention). `chartQueries.ts` builds trends, funnels (event steps only, no property filter, no
  breakdown), weekly retention, stickiness and lifecycle charts. A trend's `math` is `total`,
  `dau` or `sum` only. The acquisition dashboard already has a 14-day funnel from `account_created`
  to `week_advanced`.
- **Personal data in events today.** `newsletter_signup` (browser) sends `email` and `name`. Every
  other event carries no email or name.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The owner sees where new players stop, by source (Priority: P1)

The owner opens one PostHog dashboard. It shows how many visitors create an account, choose a
team, get their first play, finish a game and come back within 1 to 7 days, and splits each step
by the source the person first came from (X, Instagram, a partner, direct).

**Why this priority**: it is the reason of the issue. The game is open to the public and traffic
comes in unmeasured. Without this the owner cannot tell whether an invite on X worked, and RED-129
has nothing to measure its effect against.

**Independent Test**: with the dashboard declared, `catalogCoverage.test.ts` passes, the funnel's
query asks for exactly its steps, and a chart test checks the steps' order, the 7-day window and
the breakdown by first-visit source.

**Acceptance Scenarios**:

1. **Given** the declared dashboards, **When** the catalog tests run, **Then** they pass and the
   funnel dashboard has the steps visitor, account created, team chosen, first play, game finished,
   in this order, split by source.
2. **Given** the declared dashboards, **When** the chart tests run, **Then** a return chart shows,
   by source, the share of new accounts that came back to the game on each of the 7 days after
   signing up.
3. **Given** the merge, **When** `/sync-dashboards` runs, **Then** Redzone's PostHog has the new
   dashboard and every chart answers with data or an empty state, never an error.

---

### User Story 2 - Every play of the player's live game is counted, the first one marked (Priority: P1)

When the player's live game runs a play, the server sends `play_called` with the game, the week,
the type of play run and whether it is the first play of that game.

**Why this priority**: "first play" is the funnel step where RED-129 found the loss. Without it the
funnel jumps from team chosen to game finished.

**Independent Test**: play a live game's snaps through `playSnap` in a server test and read
`serverEventsForTest('play_called')`.

**Acceptance Scenarios**:

1. **Given** a live game after its opening kickoff, **When** the first snap is played, **Then** one
   `play_called` is sent with `first_of_game: true`, the game's id and week, and the type of play
   run.
2. **Given** the same game, **When** the following snaps are played, **Then** each sends one
   `play_called` with `first_of_game: false`.
3. **Given** a snap answered again because the request was retried (`replayed`), **When** the
   answer returns, **Then** no second event is sent for that play.
4. **Given** a player watching another game, or using "simulate the rest", **When** plays run,
   **Then** no `play_called` is sent for them.
5. **Given** the page was reloaded mid-game, **When** the next snap is played, **Then** it is not
   marked as the first of the game.

---

### User Story 3 - Each visit to the game ends with one session event (Priority: P2)

When a person leaves the game, or stays idle for 30 minutes, the browser sends one
`session_ended` with how long the session lasted, how many games it started and finished, and the
last screen seen.

**Why this priority**: it answers "how long did they stay" and "where did they stop", the two
questions the dashboard cannot answer from server events. It is P2 because the browser can lose it
(a killed mobile tab), so it is read as a sample, not a count.

**Independent Test**: a browser test with fake timers mounts the game's session tracker, moves
between screens, then fires a page leave or lets 30 minutes pass, and checks the mocked
`trackEvent` calls.

**Acceptance Scenarios**:

1. **Given** a session on the Central and the roster, **When** the tab is closed, **Then** one
   `session_ended` is sent at once, past PostHog's batch queue (posthog-js 1.320.0 sends it by
   keepalive fetch), with the duration in seconds and `last_screen: 'roster'`.
2. **Given** a session with no activity for 30 minutes, **When** the limit passes, **Then** one
   `session_ended` is sent, with the duration up to the last activity.
3. **Given** a session already ended by idleness, **When** the tab is then closed with no new
   activity, **Then** nothing more is sent.
4. **Given** a session ended by idleness, **When** the person moves again, **Then** a new session
   starts and its own end is sent later.
5. **Given** a live game playing in a visible tab with no clicks for 30 minutes, **When** the time
   passes, **Then** the session does not end.
6. **Given** a session in which the player kicked off one game and finished it, **When** the
   session ends, **Then** it reports `games_started: 1` and `games_finished: 1`.
7. **Given** the leave and the idle end fire at the same moment, **When** both run, **Then** only
   one event is sent.

---

### User Story 4 - The account keeps where its owner first came from, only with consent (Priority: P2)

A person lands on redzoneboss.com from a link with UTM values, or from another site, and later
creates a game account. When the consent gate is on, the account keeps that first origin and
`account_created` carries it. When it is off, or the person's browser refuses tracking, nothing is
kept or sent.

**Why this priority**: the issue asks for it and the acceptance requires it, but its data only
flows once the founder approves the policy text. The funnel by source (User Story 1) already works
from PostHog's own first-visit source before that.

**Independent Test**: a server test creates an account with an origin captured, once with the
switch on and once with it off, and reads the account row and `serverEventsForTest('account_created')`.
A browser test checks the capture keeps the first origin and drops what it must.

**Acceptance Scenarios**:

1. **Given** the switch on and a visit to `/?utm_source=x&utm_medium=social&utm_campaign=perfil`,
   **When** the person creates an account by email and confirms it in another tab, **Then** the
   account stores `x`, `social`, `perfil` and `account_created` carries them.
2. **Given** the switch on and a visit from another site's link with no UTM, **When** the account
   is created, **Then** the account stores that site's domain as the referrer and no UTM.
3. **Given** the switch off, **When** the same visit and signup happen, **Then** nothing is kept in
   the browser, the account stores no origin and `account_created` carries no UTM or referrer.
4. **Given** the switch on and a browser that sends Global Privacy Control, **When** the account is
   created, **Then** nothing is kept or sent.
5. **Given** a first visit from X and a second from Instagram before signing up, **When** the
   account is created, **Then** it stores X.
6. **Given** a visit with `?ref=quarta-pra-uma&utm_source=x`, **When** the account is created,
   **Then** its source is `quarta-pra-uma`, as the waiting list already counts it.
7. **Given** a sign-in through Google, Apple or Discord, **When** the account is created, **Then**
   the origin is kept the same way as for email.

---

### User Story 5 - The tutorial events are ready for RED-129 (Priority: P3)

The catalog defines `tutorial_shown`, `tutorial_step_completed` and `tutorial_skipped`, with their
properties and descriptions, so RED-129 only adds the calls and the chart.

**Why this priority**: there is no tutorial on screen today, so nothing can send them. Defining
them now keeps the names and properties in one place and lets RED-129 start from them.

**Independent Test**: the catalog tests pass with the three entries present and marked
`offDashboard`.

**Acceptance Scenarios**:

1. **Given** the catalog, **When** the coverage test runs, **Then** the three events are described
   and each has an `offDashboard` reason naming RED-129.
2. **Given** the code, **When** searched, **Then** nothing sends them yet.

---

### Edge Cases

- A visit with UTM values but over 100 characters, or blank, keeps nothing for that value, as the
  waiting list's reading already does.
- A UTM value or referrer that holds an `@` is dropped, so an email pasted in a link never reaches
  the account or PostHog.
- A referrer from redzoneboss.com itself, a preview address or `localhost` is not kept: it is not
  an origin.
- A full referrer address is never kept, only its domain: a path or query can hold personal data.
- The person confirms the email on another device: that browser has no origin, so the account
  keeps none. Accepted (see Assumptions).
- A first-visit origin older than 30 days in the browser is dropped. Once an account records it,
  it is cleared from the browser.
- An account created before this ships has no origin. Nothing is filled in afterwards.
- Two tabs of the game are two sessions, each with its own `session_ended`.
- A tab the phone kills in the background may never send its `session_ended`. Accepted: the risk
  the issue names. Sending at once by keepalive fetch covers the normal leave (FR-008).
- The PostHog key is missing (local stack, tests): nothing is sent, and the session tracker and the
  origin capture do nothing harmful.
- An admin's events are sent as today; every chart filters admin and test accounts out.
- A live game played at `instant` speed through `simulateGame` runs no `playSnap`, so it sends no
  `play_called`; its `game_finished` is unchanged.

## Requirements _(mandatory)_

### Functional Requirements

**`play_called` (server)**

- **FR-001**: `playSnap` MUST send one `play_called` through `captureServerEvent` for each play the
  server runs for the player's own live game, after the play is saved.
- **FR-002**: Its properties MUST be `game_id`, `week`, `play_type` (the type actually run, as
  `play.playType` answers it, as the game records it: `run`, `pass`, `screen`, `draw`,
  `play_action`, `qb_sneak`, `punt`, `field_goal`, `kneel`, `spike`) and `first_of_game`
  (boolean).
- **FR-003**: `first_of_game` MUST be true for the first play `playSnap` runs in a game and false
  for every other. It MUST be decided from the game's saved state on the server, so a reload, a
  retry or a second tab never marks a second first play.
- **FR-004**: A `replayed` answer MUST NOT send the event. The opening kickoff (`kickoff.ts`,
  already counted as `game_started`), watched games (`watchSnap`) and the plays "simulate the rest"
  runs inside the facade MUST NOT send it.
- **FR-005**: Sending the event MUST NOT delay or fail the snap: it goes after the response, as
  every server event does.

**`session_ended` (browser)**

- **FR-006**: The game (`/play`) MUST track one session per tab. A session starts at the first
  activity in the tab, or at the first activity after a session ended.
- **FR-007**: A session MUST end when the person leaves the game (the page is hidden for good:
  closed, reloaded or navigated away, or the person goes from `/play` to another part of the site)
  or after 30 minutes with no activity. Activity is a pointer, key, touch or scroll input, the tab
  becoming visible, or a live game playing in a visible tab.
- **FR-008**: The end MUST send one `session_ended` through `trackEvent`, sent at once (past
  PostHog's batch queue) when the page is leaving. `trackEvent` MUST gain that option; no other
  code calls PostHog (`noRawCapture.test.ts` stays green). posthog-js 1.320.0 ignores a capture's
  `transport` and sends such an event by keepalive fetch, which is accepted; posthog-js is not
  upgraded for it.
- **FR-009**: Its properties MUST be `duration_seconds` (whole seconds from the start to the leave,
  or to the last activity on an idle end), `games_started` and `games_finished` (games the player
  kicked off and games that reached their end in this session, by snap, by "simulate the rest" or
  by instant simulation), each game counted once even when its kickoff or finishing snap is
  answered again (`replayed`), and `last_screen`.
- **FR-010**: `last_screen` MUST be the name of the game screen, the first segment after `/play`
  (`dashboard`, `roster`, `game`, `market`, ...; `entry` for `/play` itself), never a full address,
  an id or a query.
- **FR-011**: A session MUST send `session_ended` at most once, whatever fires (leave, idle, both
  at once, the leave after an idle end).

**Origin on the account (consent-gated)**

- **FR-012**: The origin MUST sit behind one switch in code that starts **off**. While it is off,
  the browser MUST NOT read or keep any origin for the account, the server MUST NOT store any, and
  `account_created` MUST carry none. The switch is turned on only in the same change that publishes
  the founder-approved privacy policy text that lists the account's origin (Assumptions). This
  issue does not change the policy.
- **FR-013**: Even with the switch on, a browser that sends Global Privacy Control MUST keep and
  send no origin.
- **FR-014**: With the switch on, the first visit to any page that loads analytics (the site, the
  game, the public ranking) that carries an origin MUST be kept in the browser for at most 30
  days, readable by the server, so it survives a new tab (the email confirmation link) and a
  provider's redirect. A later visit MUST NOT replace it. A visit with no origin keeps nothing.
- **FR-015**: The origin MUST be `utm_source`, `utm_medium`, `utm_campaign` and `referrer_domain`.
  `utm_source` takes a partner's `ref` when the link has one, otherwise `utm_source`, the meaning
  `signupOrigin` already gives the waiting list. Values MUST be read and cleaned by
  `lib/campaign/readCampaign.ts`'s rules.
- **FR-016**: `referrer_domain` MUST be the host of the referring page only, kept only when it is
  another site (not redzoneboss.com, a preview of it or `localhost`). Any value holding an `@`
  MUST be dropped.
- **FR-017**: When the account is created, by email or by a provider, the server MUST store the
  kept origin on the account, once, and `account_created` MUST carry `utm_source`, `utm_medium`,
  `utm_campaign` and `referrer_domain`, each `null` when absent. The browser's copy MUST then be
  cleared. The origin MUST be stored even when the account is first seen in another tab of the same
  browser (the confirmation link).
- **FR-018**: The waiting list's capture, form, route, storage and `newsletter_signup` event MUST
  NOT change. The account's origin lives in one place on the account. Both reuse the same reading
  and cleaning code; no second parser.
- **FR-019**: No new event and no new property MUST carry an email, a name, a username, a full
  address or an IP. A test MUST assert the exact property keys of `play_called`, `session_ended`
  and `account_created`.

**Tutorial events (defined for RED-129)**

- **FR-020**: The catalog MUST define three browser events: `tutorial_shown` (`tutorial`: the
  tutorial's id), `tutorial_step_completed` (`tutorial`, `step`: the step's id, `step_number`,
  `steps_total`) and `tutorial_skipped` (`tutorial`, `step`, `step_number`). Each MUST carry an
  `offDashboard` reason: the tutorial is disabled until RED-129 sends them and charts them. This
  issue MUST NOT send them or mount any tutorial.

**Dashboard**

- **FR-021**: A new dashboard, "Redzone · Funil de retenção", MUST be declared in
  `lib/analytics/dashboards/` and listed in `dashboardDefinitions.ts`.
- **FR-022**: Its funnel MUST have the steps `$pageview` (visitor), `account_created`,
  `franchise_chosen`, `play_called` with `first_of_game: true` (first play) and `game_finished`,
  ordered, within 7 days, split by the first page's source as PostHog records it
  (`$session_entry_utm_source` of the first page, first touch; no source shows as direct).
- **FR-023**: A return chart MUST show, for accounts created in the period, the share that came
  back to the game on each of the 7 days after signing up, split by the same source. Coming back
  means opening a game page (`$pageview` on `/play`) on a later day.
- **FR-024**: Charts MUST cover the new events: the median `session_ended` duration per day, the
  sessions by `last_screen`, and accounts created by stored `utm_source` (empty until the switch
  is on). `catalogCoverage.test.ts` MUST pass with every new event charted or carrying an
  `offDashboard` reason.
- **FR-025**: The chart builders MAY grow what these charts need (a step's property filter, a
  breakdown, daily retention, a median); the existing charts MUST keep the same queries.

**Tests**

- **FR-026**: Each requirement above MUST ship with a test that fails without it (constitution
  II): server tests with `serverEventsForTest` for `play_called` and `account_created` (switch on,
  switch off), a database test that the account stores the origin only with the switch on, browser
  tests with a mocked `trackEvent` for `session_ended` (leave, idle, no duplicate, activity of a
  playing game), browser tests for the capture (first visit wins, GPC, `@` dropped, external domain
  only, 30 days), and the catalog and chart tests.

### Key Entities

- **Session**: one tab's continuous stay in the game. It has a start, a last activity, counts of
  games started and finished and the last screen. It ends once.
- **First-visit origin**: `utm_source` (or the partner's `ref`), `utm_medium`, `utm_campaign` and
  the referring domain of the first visit that carried any of them. Kept in the browser at most 30
  days, then on the account.
- **Account origin**: the first-visit origin stored on the game account at creation, once. It
  lives and is deleted with the account.
- **Consent switch**: one code switch, off until the founder-approved policy text ships with it.
- **Play**: one snap the server runs in the player's own live game.

## Measurement _(mandatory)_

- **Events**, each one entry in `eventProperties.ts` and `eventCatalog.ts`:
  - `play_called` (server, `playSnap`): `game_id`, `week`, `play_type`, `first_of_game`.
  - `session_ended` (browser, sent at once by keepalive fetch on leave): `duration_seconds`,
    `games_started`, `games_finished`, `last_screen`.
  - `account_created` (server, existing) gains `utm_source`, `utm_medium`, `utm_campaign`,
    `referrer_domain`, each `null` while the switch is off or the visit had none.
  - `tutorial_shown`, `tutorial_step_completed`, `tutorial_skipped` (browser): defined only,
    `offDashboard` until RED-129.
- **Features**: none. No part of the game is added, so `featureCatalog.ts` does not change.
- **Dashboards**: a new dashboard "Redzone · Funil de retenção" with: the funnel by source
  (FR-022), the return in 1 to 7 days by source (FR-023), the median session duration, the
  sessions by last screen and the accounts by stored source (FR-024).
- **Reading the effect**: the funnel tells the owner which source brings people who reach the
  first play and a finished game; the last-screen chart tells where sessions stop. RED-129 compares
  the "first play to game finished" step before and after its tutorial.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the merge changes the
  analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the server tests, a live game played snap by snap sends exactly one
  `play_called` per play run and exactly one with `first_of_game: true`, retries and reloads
  included.
- **SC-002**: In the browser tests, every session ends with exactly one `session_ended`, across
  leave, idle, both at once and leave after idle: 0 duplicates, 0 missing.
- **SC-003**: With the switch on, a new account whose first visit had UTM values shows the same
  values in `account_created` and on the account; with it off, or with Global Privacy Control, 0
  origin values are stored and 0 are sent.
- **SC-004**: 0 email, name, username, full address or IP in the new events and properties
  (exact-keys test).
- **SC-005**: `catalogCoverage.test.ts` passes, and after `/sync-dashboards` the funnel dashboard
  in Redzone's PostHog answers split by source.
- **SC-006**: Within a week of the merge, the owner can read in PostHog how many new accounts
  reached their first play and how many came back within 7 days, split by source.

## Assumptions

- **Player notes**: none. Players see no change.
- **Home highlight**: none.
- **Design source**: none. No screen changes.
- **The consent gap is real and left to the founder.** No consent mechanism exists, and the policy
  does not list the account's origin. The issue forbids changing the policy without the founder,
  so the origin ships switched off (FR-012). Proposed policy text for the founder, PENDING
  FOUNDER, in Portuguese:
  - "O que guardamos", item "Contas do jogo", add: "a origem da primeira visita, quando houver: a
    fonte, o meio e a campanha do link pelo qual você chegou e o domínio do site que trouxe você
    até aqui."
  - "Ferramentas de análise", add after "as partes do jogo usadas": "as jogadas de cada partida,
    a duração de cada visita ao jogo e a última tela vista, e a origem da conta descrita acima".
  - Update `PRIVACY_UPDATED_AT`.
- **The usage events are covered by the current policy.** `play_called`, `session_ended` and the
  tutorial events are usage statistics on legitimate interest, like the events already listed
  ("as visitas às telas", "as escolhas feitas durante a partida"). They are sent from the merge.
  The wording above makes them explicit; the owner confirms this reading.
- **PostHog's own first-visit source** (`$initial_utm_source` and `$initial_referring_domain`,
  which `posthog-js` records for every visitor and keeps when the game identifies the account) is
  existing analytics, not new storage. The plan verifies that `posthog-js` 1.320.0 with this
  configuration sets them on identified persons.
- **`newsletter_signup` keeps sending the email and the name** to PostHog. That contradicts the
  "no email in events" rule of constitution VI, but the policy discloses it and it belongs to the
  waiting list, which only the founder may change. Flagged for the owner; out of scope.
- **The 30-minute idle limit** matches PostHog's session limit, so our sessions and PostHog's line
  up.
- **Event volume.** `play_called` sends one event per play, about 130 to 170 per live game. At
  today's traffic this is small; the owner watches PostHog's monthly event volume after the merge.
- **Confirming on another device** loses the origin: the cookie-less device has none. Accepted as
  rare.
- **RED-127** keeps the waiting list's attribution; this issue does not touch it. When RED-127
  reviews the policy text, it uses the same proposal above.
- **RED-129** sends the tutorial events, removes their `offDashboard` reasons and adds their chart.
