# Feature Specification: PostHog Events for the Beta, a Typed Catalog and Dashboards That Grow With Every Feature

**Linear**: RED-93 (https://linear.app/redzonegame/issue/RED-93/eventos-do-posthog-para-o-beta-catalogo-tipado-eventos-de-uso-e)

**Feature Branch**: `lpansarini/red-93-eventos-do-posthog-para-o-beta-catalogo-tipado-eventos-de`

**Created**: 2026-10-25

**Status**: Draft

**Input**: User description: "Linear RED-93, filed 2026-10-25 from the owner's three messages in the
session: 'Talvez agora subindo bastante gente e usando, seria legal se adicionasse alguns eventos do
posthog importantes, para eu validar o uso, como as pessoas estão usando, e talvez criar alguns
dashboards interessantes pra eses eventos'; 'adicionar um harness também para adicionar novos eventos
estruturados, para eu identificar o que as pessoas gostam tambem'; 'para que novas coisas que sejam
feitas no futuro, já sempre nasçam com eventos novos e alterações nos dashboards'. On how to reach
Redzone's PostHog project: 'relogar o conector e também adicionar novos eventos'."

## Original Issue

**RED-93: Eventos do PostHog para o beta: catálogo tipado, eventos de uso e dashboards**

Team RedzoneGame · no project · no milestone · no labels · priority High · created 2026-10-25 · no
comments.

> ## Contexto
>
> Pedido de 2026-10-25, com o beta recebendo muita gente: "seria legal se adicionasse alguns eventos
> do posthog importantes, para eu validar o uso, como as pessoas estão usando, e talvez criar alguns
> dashboards interessantes pra esses eventos". Depois: "adicionar um harness também para adicionar
> novos eventos estruturados, para eu identificar o que as pessoas gostam também".
>
> Hoje o jogo manda cinco eventos, todos do navegador (`game/lib/analytics/gameAnalytics.ts`):
> `game_login`, `franchise_chosen`, `game_started`, `game_finished` e `week_advanced`. O site manda
> `newsletter_signup` e os cliques do `WrapperLink`. Bloqueadores de anúncio derrubam o
> `posthog-js`, então parte dos jogadores não aparece.
>
> ## Escopo
>
> 1. **Catálogo tipado de eventos**: um único arquivo com o nome de cada evento, suas propriedades
>    (tipadas), de onde sai (navegador ou servidor) e o que mede. As funções de envio aceitam só
>    eventos do catálogo, com as propriedades certas. Um teste falha se uma chamada usar um evento
>    fora do catálogo ou se um evento não tiver descrição. Adicionar um evento vira: uma entrada no
>    catálogo e a chamada.
> 2. **Envio pelo servidor** (`posthog-node`) para os eventos do funil, ligados ao id da conta (o
>    mesmo do `identify`), para não perder quem usa bloqueador.
> 3. **Eventos novos**: conta criada (método email/Google/Apple/Discord), nome de usuário escolhido,
>    entrada com provedor, jogadas chamadas na mão e no automático, resultado do jogo, temporada e
>    playoffs, mudanças no elenco, velocidade da partida, telas e recursos usados.
> 4. **Dashboards** no projeto do Redzone no PostHog: aquisição (funil da visita ao primeiro jogo),
>    engajamento (ativos por dia/semana, jogos, jogadas) e retenção. O dono reconecta o conector do
>    PostHog à conta do Redzone.
> 5. Política de privacidade atualizada com o que passa a ser medido.
> 6. **Toda funcionalidade nova nasce medida** (pedido de 2026-10-25: "para que novas coisas que
>    sejam feitas no futuro, já sempre nasçam com eventos novos e alterações nos dashboards"):
>    - os dashboards ficam declarados no repositório, ao lado do catálogo, cada gráfico citando os
>      eventos do catálogo que usa;
>    - um teste falha quando um evento do catálogo não aparece em nenhum gráfico, a menos que a
>      entrada diga por que fica de fora;
>    - um comando do projeto (`/sync-dashboards`) aplica essas definições no PostHog do Redzone pelo
>      conector, sem duplicar o que já existe;
>    - o modelo de spec do Spec Kit ganha a seção "Medição" (eventos e mudanças nos dashboards), o de
>      tasks a tarefa correspondente, e a regra entra no `CLAUDE.md` e na constituição.
>
> ## Fora
>
> Email nos eventos do jogo (continua só o id da conta).

## User Scenarios & Testing _(mandatory)_

The "user" here is the owner reading Redzone's PostHog during the closed beta, and the developer
(or agent) who adds the next feature.

### User Story 1 - The owner sees how the beta is used (Priority: P1)

The owner opens Redzone's PostHog and finds three dashboards, Acquisition, Engagement and Retention,
already filled: how many accounts were created and how, how many of them reached a franchise, a
first game and a second week, how many people play each day and week, how their games end, which
fourth-down calls they make, and how many come back the next week.

**Why this priority**: the beta is filling up now; without this the owner cannot tell whether
people play past the first screen.

**Independent Test**: play the funnel once on a stack wired to a PostHog project (sign up, choose a
franchise, play a game, advance a week) and read every step on the Acquisition funnel.

**Acceptance Scenarios**:

1. **Given** a new invited player, **When** they create an account, choose a franchise, finish a
   game and advance a week, **Then** each step is one event tied to their account, and the
   Acquisition funnel counts them through every step.
2. **Given** a player whose browser blocks PostHog, **When** they do the same, **Then** the funnel
   steps still arrive, because they are sent by the server.
3. **Given** the owner and the other admins play too, **When** the owner reads a dashboard,
   **Then** admins are left out by default.

### User Story 2 - The owner sees what people like (Priority: P1)

Beyond the funnel, the owner sees which parts of the game people actually use: which screens and
Central blocks they open, whether they change the game speed or pause, how they answer fourth-down
prompts and whether they let the coach call them, and what they change in the roster and the
settings.

**Why this priority**: it decides what to build next.

**Independent Test**: use a feature once and see it in the Engagement dashboard's "Features used"
chart, by number of players.

**Acceptance Scenarios**:

1. **Given** a player changes the speed of a live game, **When** the owner reads Engagement,
   **Then** "speed changed" shows with the speed chosen.
2. **Given** a player opens a Central block, **When** the owner reads "Features used", **Then**
   that block shows with the number of players who used it.

### User Story 3 - A new event is one catalog entry and one call (Priority: P1)

A developer adding something to the game names its event in the catalog (name, what it measures,
its properties and their types, browser or server) and calls the send function. Using a name the
catalog does not have, or the wrong properties, does not compile; a catalog entry without a
description or without a dashboard chart (or a written reason for not having one) fails the tests.

**Why this priority**: the owner asked for structured events that every future feature uses; this
is what makes the rest repeatable.

**Independent Test**: add an event to the catalog without a chart and watch the test fail; call
the send function with a property the entry lacks and watch the typecheck fail.

**Acceptance Scenarios**:

1. **Given** an event missing from the catalog, **When** code tries to send it, **Then** the
   typecheck fails.
2. **Given** a catalog entry no dashboard chart uses and no reason given, **When** the tests run,
   **Then** they fail naming the event.
3. **Given** a chart that names an event the catalog lacks, **When** the tests run, **Then** they
   fail naming the chart.

### User Story 4 - Every future feature is born measured (Priority: P2)

When the next issue goes through Spec Kit, its spec has a "Measurement" section listing the events
it adds and the dashboard changes, its tasks include adding them, and after its merge the
dashboards in PostHog are brought up to date by one command.

**Why this priority**: the owner's third message; it pays off from the next issue on.

**Independent Test**: run `/speckit-specify` on a sample feature and find the Measurement section;
run `/sync-dashboards` twice and see the second run change nothing.

**Acceptance Scenarios**:

1. **Given** a new spec, **When** it is written, **Then** it has a Measurement section (events
   added or changed, dashboard charts added or changed, or "none" with the reason).
2. **Given** the dashboard definitions in the repository, **When** `/sync-dashboards` runs against
   Redzone's PostHog, **Then** each dashboard and chart exists once and matches its definition;
   running it again changes nothing.
3. **Given** the PostHog connector points at another account (today: syncHR), **When**
   `/sync-dashboards` runs, **Then** it stops before writing and says which project it sees.

### Edge Cases

- PostHog not configured (tests, a local stack without the key): every send is a no-op on the
  browser and the server, and nothing fails.
- PostHog down or slow: the player's action never waits on it or fails because of it.
- A game action retried (the same snap or the same finish asked twice): the event counts once.
- Events sent before the account exists (the sign-up form) and after it (the server): they meet on
  the same person.
- Old events (`game_started`, `game_finished`, `franchise_chosen`, `week_advanced`, `game_login`)
  keep their names so the history before this change stays in the same charts.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: One catalog MUST define every analytics event the site and the game send: name,
  what it measures, where it is sent from (browser or server), its properties with their types,
  and the dashboard charts that use it or the reason none does.
- **FR-002**: The send functions (browser and server) MUST accept only catalog events with their
  declared properties; anything else fails the typecheck.
- **FR-003**: Tests MUST fail when a catalog entry has no description, when an event is used by no
  chart and gives no reason, or when a chart names an event outside the catalog.
- **FR-004**: The funnel and outcome events MUST be sent by the server, tied to the account id the
  browser already identifies with, and never with the email: account created (with the method:
  email, Google, Apple or Discord), signed in (with the method), username chosen, franchise chosen,
  game started, game finished (result, score, week, whether it was played to the end or
  simulated), week advanced (the week reached), roster status changed, settings changed.
- **FR-005**: The browser MUST send the interaction events only it sees: live game speed changed,
  paused, "the coach decides" switched on or off, fourth-down decision (including "let the coach
  decide"), and feature used (a typed list of features, such as each Central block's link, the live
  game's panels and the theme switch). The tutorial is switched off in the game today, so it has no
  events; resuming is left out because the game also resumes by itself.
- **FR-006**: The person in PostHog MUST carry whether they are an admin, invited, and their
  franchise, so dashboards can leave admins out and break down by team.
- **FR-007**: Sending an event MUST never delay or fail the player's action, and a retried action
  MUST count once.
- **FR-008**: The repository MUST declare the dashboards (Acquisition, Engagement, Retention) and
  their charts against the catalog's events.
- **FR-009**: A project command (`/sync-dashboards`) MUST create or update those dashboards in
  Redzone's PostHog through the connector, without duplicates, and refuse to write to a project
  other than Redzone's.
- **FR-010**: The spec template MUST gain a Measurement section and the tasks template a
  measurement task; `CLAUDE.md` and the constitution MUST state that every feature ships its events
  and dashboard changes, and that `/sync-dashboards` runs after its merge.
- **FR-011**: The privacy page MUST describe what the game now measures (actions in the game tied
  to the account id, never the email).

### Key Entities

- **Event**: a named fact about one person (an account, or an anonymous visitor on the site), with
  typed properties, sent from the browser or the server.
- **Feature**: a named part of the game a player can use, counted through "feature used".
- **Dashboard / Chart**: a named view in PostHog over catalog events, declared in the repository.

## Measurement

This feature is the measurement itself: the catalog, the events in FR-004 and FR-005, and the
three dashboards in FR-008. The chart list lives in the dashboard definitions (`plan.md` names the
file).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For any day of the beta, the owner reads from the dashboards, without writing a
  query: accounts created, players active, games finished, and the share of new accounts that
  reached a first finished game.
- **SC-002**: Every catalog event shows up in at least one dashboard chart, or has a written reason
  for not doing so (enforced by tests).
- **SC-003**: Adding a new event takes one catalog entry and one call; nothing else in the code
  changes.
- **SC-004**: Funnel events from players with an ad blocker are counted (sent by the server).
- **SC-005**: `/sync-dashboards` run twice in a row makes no change the second time.

## Assumptions

- The owner reconnects the PostHog connector to Redzone's account (`/mcp`) before
  `/sync-dashboards` runs; until then the dashboards are only declared in the repository.
- The free PostHog plan is enough: per-snap events are left out (a game has about 130 snaps); the
  live game sends only the player's own decisions.
- Pageviews already cover which screens people open; "feature used" covers actions within a
  screen.
- Error tracking, session replay settings and surveys are not part of this issue.
- Server events use the PostHog key the site already has (`NEXT_PUBLIC_POSTHOG_KEY`) and its host.
