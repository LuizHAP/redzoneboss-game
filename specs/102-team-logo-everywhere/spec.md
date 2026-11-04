# Feature Specification: A team's logo wherever its abbreviation shows

**Linear**: RED-102 (https://linear.app/redzonegame/issue/RED-102/logo-do-time-em-todo-lugar-onde-aparece-a-sigla)

**Feature Branch**: `lpansarini/red-102-logo-do-time-em-todo-lugar-onde-aparece-a-sigla`

**Created**: 2026-11-04

**Status**: Draft

**Input**: User description: "RED-102: Logo do time em todo lugar onde aparece a sigla"

## Original Issue

**RED-102: Logo do time em todo lugar onde aparece a sigla**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · created 2026-11-04 ·
related RED-59 · no comments.

> ## Contexto
>
> Visto no jogo ao vivo (`/play/game/<id>`): os outros jogos da semana, abaixo do campo, mostram só
> a sigla do time (PHL, AZN...), sem o logo. A decisão de 4th down no modal de pausa também mostra
> só `GBY` e `TPA` em texto.
>
> A RED-59 colocou o logo onde o `TeamMark` já era usado (Central, calendário, classificação,
> escolha de franquia, placar e lista de jogadas). Ficaram de fora os lugares que escrevem a sigla
> como texto.
>
> ## Escopo
>
> - Trocar a sigla em texto pelo `TeamMark` (com a sigla como reserva) onde ela identifica um time:
>   - faixa dos jogos da semana (`weekScoreboard`) e seus destaques;
>   - decisão de 4th down e demais prompts táticos, incluindo o modal de pausa;
>   - painéis de estatística, resumo final do jogo, coin toss, legenda da jogada e replay;
>   - confrontos recentes, histórico de jogos e comparação de times.
> - Os dados dos jogos da semana passam a levar cores e `logoUrl` de cada time, para o `TeamMark`
>   poder desenhar.
> - Com a liga de demonstração carregada continua valendo a regra da RED-59: nenhum logo real
>   aparece, e volta a caixa com a sigla.
>
> ## Pronto quando
>
> - Nenhuma tela do jogo mostra a sigla de um time sem o logo (ou a caixa de reserva do `TeamMark`).
> - Um teste de cobertura falha se um componente novo escrever `abbreviation` fora do `TeamMark`.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The week's other games show their logos (Priority: P1)

A player in a live game sees the strip of the week's other games under the field. Each game shows
both teams' logos next to the abbreviations and scores.

**Why this priority**: it is what the owner saw missing; the strip is on screen for the whole game.

**Independent Test**: render the strip with games whose teams have a logo and others that do not.

**Acceptance Scenarios**:

1. **Given** a week game whose teams have a logo, **When** the strip shows it, **Then** each team
   shows its logo next to its abbreviation.
2. **Given** a team with no logo (the demo league), **When** the strip shows it, **Then** the
   `TeamMark` box in the team's colors with its abbreviation stands in.
3. **Given** a game's score changes during play, **When** the strip updates, **Then** the logos stay
   and the live status keeps working.

---

### User Story 2 - The decisions and the pause show the teams' logos (Priority: P1)

The 4th-down decision (and the other tactical prompts), on screen or inside the pause modal, show
the deciding team's logo and both teams' logos in the score line.

**Independent Test**: render the prompt with logo teams and without.

**Acceptance Scenarios**:

1. **Given** the 4th-down decision for a team with a logo, **When** it shows, **Then** the header
   carries that team's logo and the score line carries both logos.
2. **Given** the game paused, **When** the Decisions tab shows the prompt, **Then** it looks the
   same as outside the pause.

---

### User Story 3 - Every other label of a team carries its logo (Priority: P2)

The game's statistic panels, final summary, coin toss, play caption, play-by-play team badges,
recent meetings, game history and team comparison show the logo wherever a team's abbreviation
labels a row, a column or a header.

**Independent Test**: the coverage test (FR-005) lists every component that writes an
abbreviation and fails for one outside the allowed list.

**Acceptance Scenarios**:

1. **Given** any screen of the game, **When** a team's abbreviation labels a row, a column or a
   header, **Then** a logo (or the `TeamMark` box) appears with it.
2. **Given** a new component that writes `abbreviation` in its markup, **When** the tests run,
   **Then** the coverage test fails unless the file is on the allowed list with its reason.

---

### Edge Cases

- A logo that fails to load falls back to the box, as `TeamMark` already does.
- The demo league: no team has a logo, so every place shows the box with the abbreviation.
- The dark theme uses the dark logo variant, as `TeamMark` already does.
- Texts that are sentences and not labels stay text: the play-by-play descriptions the server
  writes, the replay's word lines, the "OVR edge" sentence and the abbreviation painted in the field's
  end zone. They are on the allowed list.
- A narrow screen keeps each row on one line; the mark is small there (`xs`).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The week scoreboard and its highlights MUST show each team's logo (or the box) with
  its abbreviation; the week's game data MUST carry each team's name, abbreviation, colors and
  `logoUrl`.
- **FR-002**: The tactical prompts MUST show the deciding team's logo in the header and both teams'
  logos in the score line, in and out of the pause modal.
- **FR-003**: The statistic panels, the final summary, the coin toss, the play caption, the
  play-by-play team badges, recent meetings, game history and the team comparison MUST show the
  logo (or the box) with each team label.
- **FR-004**: One component (`TeamLabel`: the `TeamMark` plus the abbreviation) MUST be what those
  places use, so the fallback, the dark variant and the broken-image handling stay in one place.
- **FR-005**: A test MUST fail when a component under the game's `components` or `screens` writes a
  team's abbreviation in its markup outside `TeamMark` and `TeamLabel`, unless the file is on a
  list that gives the reason.
- **FR-006**: With the demo league loaded no real logo appears anywhere (RED-59's rule); the box
  with the abbreviation shows instead.

### Key Entities _(include if feature involves data)_

- **Team mark data**: a team's city, name, abbreviation, primary and secondary colors and optional
  `logoUrl`, already what `TeamMark` takes. Week games and the game history gain it for both teams.

## Measurement _(mandatory)_

None. A presentation change that adds no behavior to count.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a live game, 100% of the week strip's teams show a logo or the box.
- **SC-002**: The coverage test lists every file that writes an abbreviation, and each one is
  either rewritten to use the mark or allowed with a reason.
- **SC-003**: Opening the game page, the pause modal and the Standings with the real league loaded
  shows the logo of every team named.

## Assumptions

- The logos themselves exist (RED-59, migration `team_logos`); this issue only places them.
- `TeamMark` stays the one drawing a logo or its box; `xs` hides the abbreviation in the box, so
  `TeamLabel` writes the abbreviation beside it.
- Server-written play descriptions are free text and stay so.
