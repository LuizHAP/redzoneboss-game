# Feature Specification: This Week's Agenda on the Central

**Linear**: RED-140 (https://linear.app/redzonegame/issue/RED-140/pauta-da-semana-lista-do-que-exige-decisao-agora-na-central)

**Feature Branch**: `lpansarini/red-140-pauta-da-semana-lista-do-que-exige`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-140: Pauta da semana: lista do que exige decisão agora na Central. A card at the top of the Central with at most 5 items ordered by urgency (game of the week, pending press conference, received trade offer, renewals near expiry, draft or offseason stage), plus item 0 'Jogar sua primeira partida' for an account that never finished a game. Each item shows a title and a one-line reason and links to the screen that already exists. Empty state 'Nada pendente. Avance a semana.' One server service returns the list already ordered and capped at 5. Resolving an item removes it without a reload. Deterministic order covered by tests. Each item only while its module is active. A new item type plugs in without changing the card. Events `agenda_shown` and `agenda_item_opened`."

## Original Issue

**RED-140: Pauta da semana: lista do que exige decisão agora na Central**

Project: Modo Carreira · Labels: Feature · Priority: Medium · Milestone: none · no comments.

> Esforço (revisão do CTO): P, 3 a 5 dias. Código por time externo.
>
> ## Problema
>
> A Central já tem os blocos nas abas certas ([RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas)), mas não diz, numa lista só, o que exige decisão agora. Quem volta na semana seguinte precisa descobrir isso sozinho. O novato não sabe o que fazer primeiro.
>
> ## Escopo mínimo
>
> Card no topo da Central com no máximo 5 itens, ordenados por urgência:
>
> 1. Jogo da semana.
> 2. Coletiva pendente.
> 3. Proposta de troca recebida.
> 4. Renovações perto do vencimento.
> 5. Draft ou etapa da offseason.
>
> Cada item mostra título e motivo em uma linha, e leva à tela que já existe. Estado vazio: "Nada pendente. Avance a semana."
>
> Pendência número 0: "Jogar sua primeira partida", para quem nunca terminou um jogo (0,5 a 1 dia). Liga a pauta ao diagnóstico de retenção ([RED-129](https://linear.app/redzonegame/issue/RED-129/retencao-primeira-partida-guiada-no-primeiro-acesso)).
>
> Um serviço único de pendências no servidor devolve a lista já ordenada e limitada a 5, em vez de 5 consultas na página.
>
> ## Fora do MVP
>
> Prazo de franchise tag, corte de elenco, patrocínio e reunião com o dono.
>
> ## Critérios de aceite
>
> - Com pendências, os itens aparecem sem rolar a página no celular (360 px) e no desktop.
> - Resolver um item o remove sem recarregar.
> - A ordem é determinística e coberta por teste. Cada tipo de item aparece só quando o módulo está ativo (por exemplo, draft só na offseason).
> - Um novo tipo de pendência entra sem mudar a estrutura do card.
> - Eventos `agenda_shown` e `agenda_item_opened` no catálogo do PostHog ([RED-130](https://linear.app/redzonegame/issue/RED-130/funil-de-retencao-eventos-de-uso-e-utm-de-primeira-visita-na-conta)).
>
> ## Dependências
>
> [RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas) (feita), módulos de coletiva, renovações, trocas e draft, e [RED-130](https://linear.app/redzonegame/issue/RED-130/funil-de-retencao-eventos-de-uso-e-utm-de-primeira-visita-na-conta) (eventos).
>
> ## Riscos
>
> Critério de urgência mal calibrado e item que some sem o jogador resolver. Calibrar com 2 ou 3 carreiras de teste.
>
> +++ Agent notes
>
> Spec completa: /var/lib/openbot/OpenBot/Shared/produto-specs-fase1.md (seção 1). Escrita pelo agente Produto e revisada pelo CTO.
>
> +++

The agent notes point to a full spec, `/var/lib/openbot/OpenBot/Shared/produto-specs-fase1.md`
(section 1). That file is not on this machine and could not be read. This spec works from the
issue text above and the code only.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, taking the most conservative
reasonable reading. The owner confirms or changes each one before `/speckit-plan`.

- Q: RED-128 already put a "Your decisions" card on the Central, built in the browser from the
  same data. Add a second card, or turn that one into the agenda? → A: Turn it into the agenda.
  One list, not two. The agenda takes the strip's place and its rows, adds the game of the week
  and item 0, and moves to the top of the Central (FR-001, FR-002). Decided unattended; owner to
  confirm.
- Q: The strip shows two rows the issue does not list: roster over the limit and job on the line.
  The issue puts "corte de elenco" out of the MVP. Drop them? → A: Keep them, after the issue's
  five types. They exist today, the owner approved them in RED-128, and dropping them would take
  information off the Central. "Out of the MVP" is read as "no new work on them". Decided
  unattended; owner to confirm.
- Q: What is the urgency order? → A: The issue's order, with item 0 first: first game (or game of
  the week), press conference, trade offers, renewals, draft, then the two kept rows, roster over
  the limit and job. This replaces RED-128's order (press, draft, roster, trades, renewals, job).
  The draft and the renewals never show together, so the change only puts trades above the draft
  (FR-004). Decided unattended; owner to confirm.
- Q: Item 0 and the game of the week point at the same game. Show both? → A: No. For an account
  that never finished a game, item 0 takes the game's place in the list. Otherwise the game of the
  week shows (FR-006). Decided unattended; owner to confirm.
- Q: The week-1 game cannot be played while the draft is open (`draftClosedGuard`). Show the game
  item then? → A: No. The game item, and item 0, show only while the coach's game can be played or
  resumed now. While the draft is open, the draft item says that week 1 waits for it (FR-005).
  Decided unattended; owner to confirm.
- Q: What does "resolving an item removes it" mean for the press conference, which is answered in
  place? → A: Once answered, it stops counting at once and leaves the pending list. Its effect
  stays visible in its place, as RED-128 shows it today, until the coach leaves the Central. The
  next read of the Central no longer lists it (FR-012). Decided unattended; owner to confirm.
- Q: The Central is in English and the issue's copy is Portuguese. Which language? → A: English,
  like the rest of the Central and the strip it replaces. "Nada pendente. Avance a semana." becomes
  "Nothing pending. Advance the week." and "Jogar sua primeira partida" becomes "Play your first
  game" (FR-015). RED-129's Portuguese trail lives on the live game screen and does not change this.
  Decided unattended; owner to confirm.
- Q: When more than 5 items are pending, what happens to the rest? → A: Only the first 5 show. No
  "more" link. The card's counter says how many show. Each hidden item comes up when one above it
  is resolved. `agenda_shown` records the total before the cap, so the owner can see how often the
  cap bites (FR-003, Measurement). Decided unattended; owner to confirm.
- Q: Keep the strip's `feature_used` clicks? → A: Yes. The rows that exist today keep sending the
  same `feature_used` names, so the chart "Cliques da Central por destino" keeps its history.
  Every item also sends `agenda_item_opened` (FR-018). Decided unattended; owner to confirm.

### Session 2026-11-28 (plan questions)

The plan left three points to the owner (plan.md, "Risks and open questions"). The owner was away;
each was decided unattended with the plan's proposal.

- Q: "Restart from zero", "Change Team" and "Reset Season" delete every career of the account, so
  item 0 comes back after them. Keep that? → A: Keep "Play your first game" after a restart tool.
  The tools' dialog already says the account starts over as a new one, and FR-007 reads saved
  games. Decided unattended; owner to confirm.
- Q: The draft row's reason says week 1 waits only when no pick is known. Change it? → A: No. The
  draft row keeps today's text (FR-005, "as today"). Decided unattended; owner to confirm.
- Q: What do the playoff game rows say? → A: "Wild Card game", "Divisional game", "Conference
  Championship", "Super Bowl". Decided unattended; owner to confirm.

## Design source

A new card at the top of the Central changes what every player sees, and no artboard was given.
The artboards must be drawn on the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira", next to the RED-128 boards
"Central · proposta (RED-128)" and "Central · proposta, celular, tema claro (RED-128)", before
`/speckit-plan`:

- "Central · pauta da semana (RED-140)": desktop, the agenda at the top with five items of
  different types, the week card below it.
- "Central · pauta da semana, celular (RED-140)": 360 px wide, the five items in the first screen
  with no scroll.
- "Central · pauta vazia (RED-140)": the empty state, desktop and phone.
- "Central · primeira partida (RED-140)": a new account, item 0 first, the first-game press
  conference second.
- Optional: the press conference item opened in place and after the answer.

Until they exist, the layout in this spec is a proposal. The build follows the artboards.

## What the code does today

Read on 2026-11-28 on `origin/main` (`81a11366`):

- **The Central.** `/play/dashboard` (`packages/website/app/play/dashboard/page.tsx`) reads the
  career snapshot on the server with `getHub` (`game/server/data/hub/getHub.ts`), which calls
  `loadHubSnapshot` (`packages/league/src/services/hub/hubSnapshotService.ts`). That one read
  already loads the press question, the draft, the renewals, the trade offers and the job, each
  `null` when its module is not active. The page hands the snapshot to `CareerHub`, and
  `HqPage` (`game/components/hq/hqPage/hqPage.tsx`) renders `HqContent`
  (`hqPage/components/hqContent/hqContent.tsx`).
- **Layout.** From `lg`, two columns (`1.5fr 1fr`). Left: `WeekGameCard` (order 1), then
  `DecisionsStrip` (order 2). Right: `TeamCard`, `DivisionTable`. Below `lg` the columns dissolve
  into one column in that order. `HqSkeleton` mirrors it.
- **The strip.** `game/components/hq/decisionsStrip/decisionsStrip.tsx`, titled "Your decisions",
  with a pill "N waiting" or "All clear". Its rows come from `buildDecisionRows`
  (`game/lib/career/decisionRows/buildDecisionRows.ts`), which runs **in the browser** on the
  snapshot: press, draft, roster over the limit, trades, renewals, job, in that order, each only
  when pending. A link row (`DecisionRow`) uses `HqLink`, which sends `feature_used`
  (`central.draft`, `central.roster_cut`, `central.trade_proposals`, `central.renewals`,
  `central.job`). The press row (`PressDecisionRow`) opens `PressBlock` in place; answering calls
  `answerPress` and shows the answered state without a reload. `PressViewTracker` sends
  `press_question_viewed`. Its empty state reads "Nothing waiting on you this week".
- **Game of the week.** `snapshot.weekCard` has `state` (`gameDay`, `inProgress`, `weekDone`,
  `noGames`, `seasonComplete`) and the coach's `game`. `WeekGameCard` shows Play, Resume or
  "Draft first", and while the draft is open its button goes to the draft. `draftClosedGuard`
  refuses week 1 while the draft is open.
- **When each module is active.** Press: `press.status === 'pending'` (a new career opens one at
  once, `openFirstGameQuestion` in `startCareer.ts`). Trades: `loadTradeProposalsBlock` returns
  `null` unless offers wait and the window is open. Renewals: `loadRenewalsBlock` returns `null`
  unless the season is completed and contracts end. Draft: `loadDraftBlock` returns `null` after
  week 1 or with no draft. A new career has no draft.
- **First game.** No column says an account finished a game. `game_finished` is sent by
  `playSnap` (by snap) and `finishGame` (simulate the rest), but analytics are not read back. A
  game's `status` becomes `completed` in `games`; seasons belong to a career (`seasons.career_id`),
  careers to an account (`careers.user_id`), and a career's team can change after a new job
  (`acceptJobOffer`). RED-129 (in progress, on its own branch, not merged) plans a
  `users.guided_game` column for its trail; that is a different fact ("trail done"), and this spec
  does not depend on it.
- **Navigation back.** Every career page is dynamic and reads the hub again when opened through a
  link or the career bar. The browser's back button may reuse Next's cached page.
- **Language.** The Central, the strip and its rows are English. The dashboards' chart names are
  Portuguese.
- **Analytics.** `feature_used` and its features (`lib/analytics/featureCatalog.ts`). The
  engagement dashboard (`lib/analytics/dashboards/engagementDashboard.ts`) has "Cliques da Central
  por destino", built on the strip's `feature_used` clicks. `funnelChart` takes step property
  filters.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The coach sees what needs a decision now (Priority: P1)

A coach opens the Central. At the top, one card lists what needs a decision this week, the most
urgent first, at most five items. Each item says what it is and why in one line, and one tap takes
the coach to the screen that already handles it.

**Why this priority**: it is the issue. A coach who comes back a week later has to find out alone
what is pending.

**Independent Test**: a server test builds the agenda from a snapshot with every module pending
and checks the items, their order and the cap. A screen test renders the Central with that agenda
at 360 px and checks the items sit above the week card.

**Acceptance Scenarios**:

1. **Given** a game day with a pending press conference and two trade offers, **When** the coach
   opens the Central, **Then** the agenda lists "Week N game", "Press conference" and "2 trade
   offers waiting", in that order, at the top of the page.
2. **Given** the same Central on a 360 px phone and on a desktop, **When** it loads, **Then** every
   agenda item is visible with no scroll.
3. **Given** any item, **When** the coach taps it, **Then** the existing screen opens: the live
   game, the Trades tab of the market, the renewals, the draft, the roster or the job page. The
   press conference opens in place.
4. **Given** seven pending items, **When** the Central loads, **Then** the first five by urgency
   show and the other two do not.

---

### User Story 2 - A new account is told to play its first game (Priority: P1)

An account that never finished a game opens the Central. The first item reads "Play your first
game" and opens that game.

**Why this priority**: the retention diagnosis behind RED-129 found the loss inside the first game.
Item 0 points the newcomer at it.

**Independent Test**: a server test with an account that has no finished game, then one with a
finished game, checks item 0 shows only in the first case.

**Acceptance Scenarios**:

1. **Given** a new career on week 1, **When** the coach opens the Central, **Then** the agenda lists
   "Play your first game" first and the first-game press conference second, and no separate game
   of the week.
2. **Given** the first game started but not finished, **When** the coach comes back, **Then** item
   0 still shows and resumes that game.
3. **Given** an account that finished one game, in any of its careers, **When** it opens the
   Central, **Then** item 0 never shows again, and the game of the week shows instead.

---

### User Story 3 - A resolved item leaves without a reload (Priority: P1)

The coach answers the press conference on the Central, or accepts a trade offer on the market and
comes back. The item is gone, with no page reload.

**Why this priority**: the issue's acceptance. A list that keeps resolved items loses trust.

**Independent Test**: a screen test answers the press conference and checks the counter drops at
once. A server test checks that the agenda built after a resolution no longer lists the item.

**Acceptance Scenarios**:

1. **Given** a pending press conference, **When** the coach answers it on the Central, **Then** it
   stops counting at once and its effect shows in its place, with no reload.
2. **Given** a trade offer item, **When** the coach answers every offer on the market and returns
   to the Central through the career bar or the back link, **Then** the trade item is gone.
3. **Given** the same return through the browser's back button, **When** the Central shows,
   **Then** the trade item is gone too.
4. **Given** the coach's game is finished, **When** the coach returns to the Central, **Then** the
   game item is gone.

---

### User Story 4 - Nothing pending says so (Priority: P2)

When nothing needs a decision, the card says "Nothing pending. Advance the week."

**Why this priority**: the card must not vanish or jump, and the coach should know the next step.

**Independent Test**: render the Central with an empty agenda.

**Acceptance Scenarios**:

1. **Given** the week's game played and nothing else pending, **When** the Central loads, **Then**
   the card shows "Nothing pending. Advance the week." in its place.

---

### User Story 5 - A new item type plugs in without changing the card (Priority: P2)

A developer adds a pending type (for example the franchise tag deadline, later). They add one
entry on the server. The card renders it with no change.

**Why this priority**: the issue's acceptance, and the out-of-MVP types will come.

**Independent Test**: a card test renders an agenda with an item type the card has never seen and
checks it shows its title, reason and link.

**Acceptance Scenarios**:

1. **Given** an agenda item of an unknown link type, **When** the card renders it, **Then** it
   shows the title, the reason and the link like any other.

---

### User Story 6 - The owner sees whether the agenda is used (Priority: P2)

The owner opens the engagement dashboard and sees how many coaches see the agenda, which items they
open, and whether item 0 leads to a finished first game.

**Why this priority**: constitution VI, and the issue's risk: the urgency order needs calibration
with real careers.

**Independent Test**: catalog and chart tests.

**Acceptance Scenarios**:

1. **Given** the Central with three items, **When** it shows, **Then** one `agenda_shown` is sent
   with `item_count: 3`.
2. **Given** an item, **When** the coach opens it, **Then** one `agenda_item_opened` is sent with
   its type and position.

---

### Edge Cases

- No season yet (`HqNoSeason`) or the hub read fails (`HqError`): no agenda and no event.
- A league with no career (`season.careerId` null): press, trades, renewals and draft are `null`,
  so only the game item can show.
- Draft open: no game item and no item 0. The draft item says week 1 waits for it.
- Draft complete, roster over the limit: the game item shows (the roster does not block the game)
  and the roster item shows below it.
- A bye week, or a week done: no game item. Item 0 waits for a week with a playable game.
- Playoffs: the game item names the round ("Wild Card game"). Out of the playoffs: no game item.
- Season complete: renewals can show; there is no game.
- The press conference expires when the next game is played: the item goes with it.
- Two tabs: each reads its own agenda; a resolution in one shows in the other on its next read.
- A coach fired and hired by another team keeps their finished games, so item 0 never comes back.
- More than five pending: the cap hides the rest with no hint. Accepted for the MVP (Clarifications).

## Requirements _(mandatory)_

### Functional Requirements

**The card**

- **FR-001**: The Central MUST show one agenda card at the top of the page, above the week card,
  on the phone and on the desktop. It replaces the "Your decisions" strip; the Central MUST NOT show
  both.
- **FR-002**: The agenda MUST carry every row the strip shows today (press, trades, renewals, draft,
  roster over the limit, job), with the same titles, reasons, links and in-place press answer, plus
  the game of the week and item 0.

**The list, on the server**

- **FR-003**: One server function MUST build the agenda and return it already filtered, ordered and
  cut to at most 5 items, together with the number pending before the cut. It MUST run inside the
  Central's existing server read (`getHub`), from the data that read already loads plus one read
  for item 0. No item is chosen, ordered or dropped in the browser.
- **FR-004**: The order MUST be fixed: item 0 or the game of the week, press conference, trade
  offers, renewals, draft, roster over the limit, job. The same input MUST always give the same
  list.
- **FR-005**: Each type MUST show only while its module is active:

  | Type         | Shows when                                                              | Title (English)                     | Reason, one line                                      | Opens                     |
  | ------------ | ----------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------- | ------------------------- |
  | `first_game` | the account never finished a game and its game can be played now        | "Play your first game"              | opponent and kickoff, or "In progress" with the clock | the live game             |
  | `game`       | `weekCard.state` is `gameDay` or `inProgress` with a game, draft closed | "Week N game" or the playoff round  | opponent and kickoff, or "In progress" with the clock | the live game             |
  | `press`      | `press.status === 'pending'`                                            | as today                            | as today                                              | opens in place            |
  | `trades`     | `tradeProposals.count > 0`                                              | as today ("2 trade offers waiting") | as today (deadline, weeks left)                       | `marketAddress('trades')` |
  | `renewals`   | `renewals.leaving > 0`                                                  | as today ("3 players to renew")     | as today                                              | `gamePaths.renewals`      |
  | `draft`      | `draft.state` is `on_clock` or `waiting`                                | as today                            | as today                                              | `gamePaths.draft`         |
  | `roster_cut` | `draft.rosterOver !== null`                                             | as today                            | as today                                              | `gamePaths.roster`        |
  | `job`        | `job.status` is `pressure` or `hot_seat`                                | as today                            | as today                                              | `gamePaths.job`           |

  "As today" means the text `buildDecisionRows` writes on `main`.

- **FR-006**: Item 0 and the game item MUST NOT show together. An account that never finished a
  game gets item 0 in the game's place.
- **FR-007**: "Finished a game" MUST be read on the server from saved games: the account has at
  least one `completed` game of its team, in a season of any of its careers, played by snap,
  "simulate the rest" or instant simulation. Nothing in the browser decides it. Existing accounts
  that already finished a game MUST NOT see item 0.
- **FR-008**: Each item MUST carry its type, title, one-line reason, destination and tone (urgent
  or normal). The press item also carries the question, so it can be answered in place.

**Showing and resolving**

- **FR-009**: Each item MUST show its title and its reason on one line where the width allows, and a
  tap target of at least 44 px on a phone. Items are links, reachable by keyboard; the press item
  is a button that opens in place, as today.
- **FR-010**: With up to five items, all of them MUST be visible with no scroll on a 360 × 640
  phone and on a 1280 × 720 desktop, under the game's header and career bar.
- **FR-011**: The card MUST render any item type the same way. A new link type MUST need only a new
  entry in the server function (and its event value), with no change to the card.
- **FR-012**: Answering the press conference on the Central MUST take it off the pending count at
  once, with no reload. Its effect stays in its place until the coach leaves the Central.
- **FR-013**: An item resolved on another screen MUST be gone when the coach comes back to the
  Central by any route: a link, the career bar, or the browser's back button. A full page reload
  MUST NOT be needed.
- **FR-014**: With no item, the card MUST stay in its place and show "Nothing pending. Advance the
  week."
- **FR-015**: The card's copy MUST be English, like the rest of the Central. The heading is "This
  week" with the counter ("N pending", or "All clear" when empty). Final wording follows the
  artboards.
- **FR-016**: The loading skeleton (`HqSkeleton`) MUST match the new order.

**Measurement**

- **FR-017**: The browser MUST send one `agenda_shown` per visit to the Central once the card shows,
  and one more when the week advances while the Central stays open. A refresh of the same week
  (after a press answer) MUST NOT send it again.
- **FR-018**: Opening an item MUST send one `agenda_item_opened`. The rows that exist today MUST
  keep sending their `feature_used` as they do now; the new types send none.
- **FR-019**: The events MUST be one entry each in `eventProperties.ts` and `eventCatalog.ts` and
  charted in `engagementDashboard.ts` (Measurement). `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-020**: Each requirement MUST ship with a test that fails without it: the server function's
  order, cap and module rules (every type alone, everything pending, more than five, item 0 against
  the game item, draft open), the "finished a game" read on a test database, the card with items,
  empty, the press answer and an unknown type, the Central's order at 360 px, and the two events
  with a mocked `trackEvent`.

### Key Entities

- **Agenda**: the ordered list of at most five items for the coach's current week, plus the number
  pending before the cut. Built on the server on each read of the Central.
- **Agenda item**: a type, a title, a one-line reason, a destination and a tone. The press item adds
  its question.
- **Item type**: one of `first_game`, `game`, `press`, `trades`, `renewals`, `draft`, `roster_cut`,
  `job`. Its rule says when it shows and where it sits in the order.
- **Finished game**: a saved game of the coach's team with status `completed`, in a season of one of
  the account's careers.

## Measurement _(mandatory)_

- **Events** (browser, through `trackEvent`; only the browser knows the card was seen or tapped):
  - `agenda_shown`: `item_count` (0 to 5), `pending_count` (before the cut), `top_item` (the first
    item's type, or `null`), `first_game` (whether item 0 is in the list), `week`.
  - `agenda_item_opened`: `item` (the type), `position` (1 to 5), `item_count`.
- **Features**: none new. The existing `central.*` features keep their clicks (FR-018).
- **Dashboard** "Redzone · Engajamento" (`engagementDashboard.ts`) gains:
  - "Pauta da semana vista e seguida": coaches who saw the agenda and coaches who opened an item,
    per day.
  - "Itens da pauta abertos": `agenda_item_opened` by `item`, last 90 days.
  - "Pauta: da primeira partida ao jogo terminado": funnel `agenda_shown` with `first_game: true`,
    `agenda_item_opened` with `item: first_game`, `game_finished`, within 7 days.
  - "Pautas por número de pendências": `agenda_shown` by `pending_count`, to see how often the cap
    of five hides items.
  - "Cliques da Central por destino" keeps its query; its description says the clicks now come from
    the agenda.
- **Reading the effect**: the share of coaches who open an item after seeing the agenda, which
  types they open first, and whether item 0 leads to a finished first game. The owner uses the item
  and pending charts to calibrate the order with 2 or 3 test careers, as the issue asks.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the analytics change.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the server tests, every combination of pending modules gives the same list on
  every run, in the order of FR-004, with at most five items.
- **SC-002**: At 360 × 640 and at 1280 × 720, every item of a five-item agenda is visible with no
  scroll.
- **SC-003**: After a press answer on the Central, the counter drops at once with 0 page reloads;
  after a resolution elsewhere, the item is absent on the next visit to the Central by any route.
- **SC-004**: A new account sees "Play your first game" first; an account with one finished game
  never sees it.
- **SC-005**: An item type unknown to the card renders with no change to the card's code.
- **SC-006**: `catalogCoverage.test.ts` passes, and within a week of the merge the owner can read in
  PostHog how many coaches saw the agenda and which items they opened.

## Assumptions

- **Player notes**: derived from this spec; players see the new card.
- **Home highlight**: none in the header, on purpose. Proposal for the owner, in Portuguese:
  "Pauta da semana — A Central agora lista o que pede decisão, do jogo da semana às renovações."
  The owner adds it to the header if it deserves the home.
- **The full product spec** named in the agent notes is not available here. Anything it adds beyond
  the issue text is out of this spec.
- **Out of the MVP**, as the issue says: the franchise tag deadline, sponsorship and the owner
  meeting. The roster cut row already exists and stays, with no new work (Clarifications).
- **The game item duplicates the week card's Play button** right below it. Accepted: the agenda is
  meant to be the one list of what is pending.
- **The empty copy says "Advance the week"** even when the next step is starting the season.
  Accepted for the MVP; the week card below shows the exact button.
- **RED-129** is not a dependency. If it merges first, its `guided_game` state is not used for item
  0, which asks whether a game was finished, not whether the trail was seen.
- **Performance**: item 0 adds one small read to the Central's server read, and nothing when the
  week's game cannot be played.
- **Risks** (from the issue): a badly calibrated order, and an item that leaves before the coach
  resolves it. The second is covered by FR-005 (each item follows its module's own state) and
  FR-013; the first by the charts above.
