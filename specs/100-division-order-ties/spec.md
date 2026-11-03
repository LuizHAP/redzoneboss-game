# Feature Specification: Division tables ordered like the playoff seeds

**Linear**: RED-100 (https://linear.app/redzonegame/issue/RED-100/ordem-das-divisoes-ignora-empates-e-contradiz-os-seeds)

**Feature Branch**: `lpansarini/red-100-ordem-das-divisoes-ignora-empates-e-contradiz-os-seeds`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "RED-100: Ordem das divisões ignora empates e contradiz os seeds"

## Original Issue

**RED-100: Ordem das divisões ignora empates e contradiz os seeds**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · no priority · created
2026-10-28 · no comments.

> ## Contexto
>
> Visto no quickstart da RED-26 (PR #74), numa carreira dos Packers 2026 com a temporada encerrada.
>
> A tabela da AFC East no Standings põe os Bills (7-9-0, .438) em 1º e os Jets (7-8-1, .469) em 2º.
> Os seeds dos playoffs, que contam o empate como meia vitória, dão aos Jets o título da divisão
> (seed 3). Na NFC West, os Rams (9-6-1, .594) aparecem acima dos 49ers (9-5-2, .625).
>
> A causa está em `packages/shared/src/utils/divisionOrder/divisionOrder.ts`: a ordem é vitórias,
> depois saldo de pontos, e os empates não contam. O mesmo helper ordena a tabela de divisão do
> Standings (`divisionStandings.tsx`) e a da Central
> (`packages/league/src/domains/hub/buildDivisionTable`).
>
> ## Escopo
>
> - As tabelas de divisão do Standings e da Central ordenam pelo aproveitamento (PCT, com empate
>   como meia vitória), igual aos seeds.
> - O desempate segue a mesma regra que os seeds usam, para o 1º da tabela ser sempre o campeão da
>   divisão nos playoffs.
> - Um teste com os casos acima (7-9-0 contra 7-8-1 e 9-6-1 contra 9-5-2) falha com a ordem de hoje.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The division leader is the division champion (Priority: P1)

A player opens the Standings screen or the Central and reads a division table. The team in first
place is the team that wins the division in the playoffs, and the teams below it follow the same
order the league uses to decide seeds.

**Why this priority**: today the table tells the player one thing and the playoff bracket another.
It looks like a bug in the game and erodes trust in every other number on screen.

**Independent Test**: load a finished season in which a team with a tie has a better win
percentage than a team with more wins, open the division in the Standings and in the Central, and
compare its first place with that division's seed.

**Acceptance Scenarios**:

1. **Given** a division where one team is 7-9-0 (.438) and another is 7-8-1 (.469), **When** the
   table is shown, **Then** the 7-8-1 team is above the 7-9-0 team.
2. **Given** a division where one team is 9-6-1 (.594) and another is 9-5-2 (.625), **When** the
   table is shown, **Then** the 9-5-2 team is above the 9-6-1 team.
3. **Given** a finished regular season, **When** the Standings division table is compared with the
   playoff seeds, **Then** the first team in every division is the one holding that division's seed.

---

### User Story 2 - Standings and Central agree (Priority: P1)

The division table in the Standings and the one in the Central show the same order for the same
division at the same moment.

**Why this priority**: both come from the same ordering today, and the fix must not leave one of
them behind.

**Independent Test**: open both screens on the same career and compare the order of every division.

**Acceptance Scenarios**:

1. **Given** any division, **When** the Standings table and the Central table are shown, **Then**
   the teams appear in the same order.

---

### User Story 3 - Teams level on win percentage are ordered by the league's tiebreak (Priority: P2)

When two or more teams in a division have exactly the same win percentage, the table orders them
by the same tiebreak rule the playoff seeds apply, never by an order of its own.

**Why this priority**: it is what keeps the first place equal to the division champion when the top
of a division is tied.

**Independent Test**: build a division with two teams level on win percentage and check that the
table puts first the team the seeds make division champion.

**Acceptance Scenarios**:

1. **Given** two teams with the same win percentage, **When** the table is shown, **Then** the
   order matches the order the season's standings give those teams.

---

### Edge Cases

- A team with no games played (preseason, week 1 not played): win percentage is zero and the table
  keeps a stable order.
- Every team in a division level on record: the order is the league's tiebreak, and it does not
  change between reloads.
- A season in progress: the table follows the same rule, with the games played so far.
- A team with only ties: a tie counts as half a win, so it ranks above a team with the same games
  and no points.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The Standings division table MUST order teams by win percentage, with a tie counting
  as half a win, highest first.
- **FR-002**: The Central's division table MUST order teams exactly as the Standings table does.
- **FR-003**: Teams level on win percentage MUST be ordered by the same tiebreak rule the playoff
  seeds use.
- **FR-004**: For a finished regular season, the first team of each division table MUST be the team
  that holds that division's playoff seed.
- **FR-005**: The `position` shown for each row MUST follow the new order.
- **FR-006**: A test MUST cover 7-9-0 against 7-8-1 and 9-6-1 against 9-5-2, and MUST fail with the
  order the game has today.

### Key Entities _(include if feature involves data)_

- **Division table row**: a team's record in its division (wins, losses, ties, win percentage,
  points for and against) and its position.

## Measurement _(mandatory)_

None. A fix to an existing order that adds no behavior to count.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a finished season, 100% of divisions show as first place the team that holds the
  division's playoff seed.
- **SC-002**: For the two cases in the issue (AFC East and NFC West of the Packers 2026 career),
  the team with the better win percentage is above the other.
- **SC-003**: The Standings and the Central show the same order for 100% of divisions.

## Assumptions

- The league's seeds already apply the right rule (win percentage with ties as half a win, then
  their tiebreak); the table adopts it and does not redefine it.
- The tiebreak beyond win percentage is whatever the seeds apply today, and this issue does not
  change it. How the table gets it (reusing the seeds' own order or sharing its rule) is a planning
  decision.
- The overall league and conference tables are out of scope; the issue covers the division tables.
- The columns and layout of the tables do not change, only their order and the position numbers.
