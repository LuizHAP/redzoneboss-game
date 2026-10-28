# Feature Specification: Roster, Schedule and Standings in the career's design

**Linear**: RED-26 (https://linear.app/redzonegame/issue/RED-26/aplicar-o-novo-design-em-roster-schedule-e-standings)

**Feature Branch**: `lpansarini/red-26-aplicar-o-novo-design-em-roster-schedule-e-standings`

**Created**: 2026-10-28

**Status**: Draft

**Input**: User description: "RED-26: Aplicar o novo design em Roster, Schedule e Standings"

## Original Issue

**RED-26: Aplicar o novo design em Roster, Schedule e Standings** (until 2026-10-28: "… Standings e
jogo ao vivo")

Team RedzoneGame · project Modo Carreira · milestone Fase 1 · Central e abas · label Improvement · no
priority · created 2026-10-06 · no comments.

> **Atualizado em 2026-10-28:** o jogo ao vivo saiu do escopo, porque já foi refeito na RED-78. O
> design aprovado não desenha Roster, Schedule nem Standings. O dono decidiu desenhar essas telas
> antes no Claude Design, a partir do brief na seção "Pedido de 2026-10-28" do handoff (link em
> Referências). A construção começa quando o design estiver aprovado.
>
> ## Contexto
>
> A RED-9 cria a barra da carreira e a Central já no design novo, aprovado no Claude Design, e com
> ela a base visual do app: cores, fontes e componentes. As telas que já existem (Roster, Schedule,
> Standings e o jogo ao vivo) só ganham a barra de abas na RED-9 e continuam no visual antigo. Para o
> app ficar num padrão só, elas precisam passar para o design novo.
>
> ## Escopo
>
> - Roster, Schedule e Standings no design novo, com a mesma base visual da Central, sem mudar o
>   conteúdo nem o comportamento de cada tela.
> - O jogo ao vivo no design novo: placar, campo, narração, placar dos outros jogos e os modais de
>   decisão.
> - Reaproveitar os componentes criados na RED-9, sem duplicar estilos.
> - Tirar dessas telas o que a barra da carreira já resolve, como os links "Dashboard" e os
>   cabeçalhos repetidos com o time.
>
> ## Pronto quando
>
> - As quatro telas seguem o design aprovado, no desktop e no celular.
> - Nenhuma tela de carreira usa mais o visual antigo.
> - Os testes existentes de cada tela continuam passando.
>
> ## Referências
>
> - Design: Redzone Boss, handoff para o Claude Design: https://claude.ai/artifact/XgCGLGcjepHCWYuNpwjCrU
> - Plano, seção 2 (telas de hoje): https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

### Decisions of 2026-10-28

- The live game left the scope: RED-78 already rebuilt it.
- The approved Claude Design export had no Roster, Schedule or Standings. The owner asked for them to
  be drawn on the project's Design canvas, "Redzone Boss Admin"
  (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira", and approved them the same
  day. Those artboards are this spec's design source: `Roster`, `RosterPlayer`, `Schedule`,
  `Standings`, `StandingsTeam`, `CareerChrome`, and the phone versions in the light theme.
- From now on every issue that needs a new screen is drawn on that canvas first (owner's rule).
- Player photos are a separate issue, RED-99, which builds on these screens.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Roster in the career's look (Priority: P1)

A player opens Roster from the career bar and sees their squad in the same look as the Central: the
four counters, the status tabs with their counts, the filters and the sort, and the players grouped
by position in a dense list (or a grid). Clicking a player opens Player Details in the same look, with
the same sections and actions as today.

**Why this priority**: the Roster is the career's management screen and the most visibly old one.

**Independent Test**: open `/play/roster`, switch tabs, filter, sort, switch list and grid, open a
player and run an action; compare with the `Roster` and `RosterPlayer` artboards.

**Acceptance Scenarios**:

1. **Given** a career with players in every status, **When** the player opens Roster, **Then** the
   page shows the four counters (Active of 53, Inactive, Injured Reserve, Practice Squad), the five
   status tabs with counts, and the players grouped by position with number, name, starter mark,
   OVR coloured by band, status, age, height, weight, experience, salary and contract years.
2. **Given** the Roster, **When** the player switches to Grid, **Then** the same players show as cards
   grouped by position.
3. **Given** a player row, **When** it is clicked, **Then** Player Details opens with Player Details and
   OVR Analysis tabs and the actions the player's status allows, as today.
4. **Given** a status tab with no players, **When** it is chosen, **Then** "No players in this
   category" shows.

---

### User Story 2 - Schedule in the career's look (Priority: P1)

The player opens Schedule and sees the week selector, their own game of the week first and larger,
then the other games of the week; the Playoffs tab shows each conference's seeds and the bracket.

**Why this priority**: the Schedule is opened every week.

**Independent Test**: open `/play/schedule`, pick weeks, open the Playoffs tab; compare with the
`Schedule` artboard.

**Acceptance Scenarios**:

1. **Given** a week with the player's game, **When** Schedule opens, **Then** "Your game" shows both
   teams with logos, home and away, the score and status, the date and the stadium, above "Other
   games".
2. **Given** the week selector, **When** a week or playoff round is picked, **Then** its games show and
   the chosen week is marked.
3. **Given** the Playoffs tab, **When** it opens, **Then** each conference's seeds and the bracket show.

---

### User Story 3 - Standings in the career's look (Priority: P1)

The player opens Standings and finds the five tabs (Standings, Rankings, Players, Games, Compare) and
the team view in the same look, with the same data and filters as today.

**Why this priority**: the third career tab; the app is in one look only when all three move.

**Independent Test**: open `/play/standings`, go through every tab and open a team; compare with the
`Standings` and `StandingsTeam` artboards.

**Acceptance Scenarios**:

1. **Given** the Standings tab, **When** it opens, **Then** each division shows Team, W-L-T, PCT and +/-,
   the player's team marked "You", and a team opens the team view.
2. **Given** Rankings, Players, Games and Compare, **When** each opens, **Then** it keeps today's
   filters, columns and highlights in the new look.
3. **Given** the team view, **When** it opens, **Then** it shows the record, scoring, offense,
   turnovers and penalties, special teams, per-game averages and the game history.

---

### Edge Cases

- **Phone (390 px)**: the career bar's tabs, the status tabs and the week selector scroll sideways;
  wide tables scroll inside their block; the page never scrolls sideways.
- **Light and dark themes**: every screen follows the game's theme tokens in both.
- **Loading, empty and error states**: each screen keeps the ones it has today, restyled.
- **A team without a logo**: the team mark falls back to the abbreviation, as elsewhere in the game.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Roster, Schedule and Standings MUST follow the "Carreira" artboards of the design canvas
  in layout, type, colours and spacing, at 1440 px and 390 px, in both themes.
- **FR-002**: Each screen MUST keep today's content, data, filters, tabs, actions and navigation; no
  data or action is added or removed.
- **FR-003**: Each screen MUST drop its own page header (team gradient, title, Back, Home, Refresh):
  the career bar already names the team and the screen.
- **FR-004**: The screens MUST reuse the Central's building blocks (blocks with an uppercase title,
  team marks, outcome chips, game rows) instead of new copies of the same styles.
- **FR-005**: Every control MUST stay reachable by keyboard, with visible focus, and the texts MUST
  keep a contrast of at least 4.5:1 in both themes.
- **FR-006**: The screens' existing tests MUST keep passing, changed only where they assert the old
  markup.

## Measurement _(mandatory)_

- **Events**: none new. This is a visual change of screens whose visits `$pageview` already counts;
  the events they send today (`roster_status_changed`, `feature_used`) keep firing as they do.
- **Dashboards**: no change.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Side by side with the artboards at 1440 and 390 px, in both themes, each screen shows
  the same structure and data; the differences left are listed and approved by the owner.
- **SC-002**: No screen of the career (HQ, Roster, Schedule, Standings) keeps the old look.
- **SC-003**: Every action available today on these screens still works from the new screens.

## Assumptions

- The artboards use real data from a local career; the screens show whatever the career has.
- Where the artboards hold a placeholder (OVR attribute values, the bracket), the build uses what the
  screen shows today.
- Player photos are not part of this issue (RED-99).
