# Feature Specification: Game details on the Central

**Linear**: RED-42 (https://linear.app/redzonegame/issue/RED-42/detalhes-dos-jogos-na-central-horario-do-kickoff-relogio-ao-vivo)

**Feature Branch**: `lpansarini/red-42-detalhes-dos-jogos-na-central-horario-do`

**Created**: 2026-11-08

**Status**: Draft

**Input**: User description: "RED-42: Detalhes dos jogos na Central: horário do kickoff, relógio ao vivo, divisão e estádio."

## Original Issue

**RED-42: Detalhes dos jogos na Central: horário do kickoff, relógio ao vivo, divisão e estádio**

Team RedzoneGame · project Modo Carreira · no milestone · label Feature · created 2026-10-08 · no
comments.

> ## Contexto
>
> O design aprovado da Central mostra dados dos jogos que o snapshot da HQ não tem. O RED-9 seguiu o
> design em tudo que a spec cobre, e o que vai além ficou registrado em
> `specs/009-career-hub/design-backlog.md` (issue proposta A).
>
> ## Escopo
>
> - Horário do kickoff de cada jogo ("4:25 PM", "SUN 8:20 PM"). Hoje `games.scheduled_date` guarda só
>   a data. Mostrar no cabeçalho e no centro do card da semana, em Around the league e no calendário.
> - Quarter e relógio dos jogos ao vivo ("Q3 9:30") em Around the league e no card do jogo em
>   andamento, levando o relógio do worker para o snapshot.
> - Tag de jogo de divisão ("In division · NFC North") e o estádio do mandante embaixo do confronto no
>   card da semana.
> - Placar do jogo em andamento ("14 – 17") no card. Depende do RED-36: hoje o Resume reinicia o jogo,
>   então o placar guardado enganaria.
>
> ## Pronto quando
>
> - O snapshot da HQ traz, por jogo, o horário do kickoff, o relógio quando ao vivo, se é jogo de
>   divisão e o estádio do mandante.
> - A Central mostra cada um onde o design mostra, em 1440 e 400 px.
> - O placar do jogo em andamento só aparece depois do RED-36.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See when each game kicks off (Priority: P1)

A player opens the Central and sees the kickoff time of the week's games: in the header and the
center of the week card, in Around the league and in the calendar. A game today shows only the
time ("4:25 PM"); a game on another day shows the day too ("SUN 8:20 PM").

**Why this priority**: The kickoff is the most visible gap against the approved design and every
other detail hangs off the same per-game data.

**Independent Test**: Open the Central in a career with a scheduled week; each game, in every place
the design shows a kickoff, carries a time, and games on different days show their day.

**Acceptance Scenarios**:

1. **Given** the week's game is scheduled for today, **When** the player opens the Central, **Then**
   the week card's header and center show the kickoff as a time ("4:25 PM").
2. **Given** a game is scheduled for another day of the week, **When** the Central lists it in
   Around the league or the calendar, **Then** it shows the day and the time ("SUN 8:20 PM").
3. **Given** a season created before this change, **When** the player opens the Central, **Then**
   every game still shows a kickoff and none shows an empty or broken one.

---

### User Story 2 - Follow live games from the Central (Priority: P2)

While games are being played, the player sees each live game's quarter and clock ("Q3 9:30") in
Around the league and on the card of the game in progress.

**Why this priority**: It makes the Central feel alive, but it depends on the kickoff data being in
place and is useful only while a game runs.

**Independent Test**: With a game running, the Central shows its quarter and clock and they keep
advancing with the game; once the game ends the live label is gone.

**Acceptance Scenarios**:

1. **Given** a game is in progress in the third quarter with 9:30 on the clock, **When** the
   Central shows it, **Then** it reads "Q3 9:30" in Around the league and on the card.
2. **Given** a game has not started or has ended, **When** the Central shows it, **Then** no live
   quarter or clock appears.

---

### User Story 3 - Know the matchup's context (Priority: P2)

On the week card the player sees whether the game is a divisional matchup ("In division · NFC
North") and the home team's stadium under the matchup ("Lambeau Field").

**Why this priority**: Both come from data the league already has, and the design shows them under
the matchup.

**Independent Test**: A divisional game shows the tag with the division's name and a
non-divisional game shows none; every game shows its home stadium.

**Acceptance Scenarios**:

1. **Given** both teams share a division, **When** the week card shows the game, **Then** it carries
   "In division · <conference and division>".
2. **Given** the teams are in different divisions, **When** the week card shows the game, **Then** no
   division tag appears.
3. **Given** any game on the week card, **When** it is shown, **Then** the home team's stadium
   appears under the matchup.

---

### Edge Cases

- A game whose home team has no stadium on record: the stadium line is left out, not shown empty.
- A game that crosses midnight in the league's time zone shows the day it kicks off on.
- A live game whose clock the Central cannot read yet shows no quarter and clock rather than a
  stale or zeroed one.
- The 400 px layout has less room: kickoff, tag and stadium wrap or shorten without overlapping the
  matchup or the buttons.
- The score of the player's game in progress is not shown (see Assumptions).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every game MUST have a kickoff time, and the Central's game data MUST carry it.
- **FR-002**: The Central MUST show the kickoff in the week card's header and center, in Around the
  league and in the calendar, as a time for today's games and as day plus time for other days.
- **FR-003**: Seasons that exist before this change MUST get kickoff times too, so no game shows
  without one.
- **FR-004**: The Central's game data MUST carry the quarter and clock of every game in progress,
  and the Central MUST show them ("Q3 9:30") in Around the league and on the card of the game in
  progress.
- **FR-005**: A game that is not in progress MUST NOT show a quarter or a clock.
- **FR-006**: The Central's game data MUST say whether a game is a divisional matchup and name the
  division, and the week card MUST show "In division · <division>" under the strength bar only for
  divisional games.
- **FR-007**: The week card MUST show the home team's stadium under the matchup.
- **FR-008**: The Central MUST NOT show the score of the player's game in progress until a game can
  resume from where it stopped (RED-36).
- **FR-009**: Each item MUST sit where the approved design places it, at 1440 px and at 400 px,
  without overflow or overlap.

### Key Entities

- **Game**: gains a kickoff time, and for a game in progress a quarter and a clock.
- **Matchup context**: derived from the two teams: whether they share a division, the division's
  name and the home team's stadium.

## Measurement _(mandatory)_

- **Events**: None. The details are information on a screen the Central already shows; nothing new
  is clicked or decided.
- **Features**: None.
- **Dashboards**: None.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of the games the Central lists, in the new and in the existing seasons, show a
  kickoff.
- **SC-002**: A live game's quarter and clock on the Central never trail the game by more than the
  Central's usual refresh interval.
- **SC-003**: Every divisional game on the week card shows the tag with the right division, and no
  non-divisional game shows it.
- **SC-004**: The Central matches the approved design for these items at 1440 px and 400 px, with no
  horizontal scroll and no overlapping text.

## Assumptions

- The kickoff time follows the NFL's usual slots (Thursday night, Sunday 1:00 PM and 4:05/4:25 PM,
  Sunday night, Monday night), assigned by the game's position in its week, and is shown in Eastern
  Time for every player, as the league's schedule is.
- Kickoff times are worked out from the schedule when the Central loads, so seasons that exist
  before this change get them with no migration and no played game changes.
- The score of the game in progress waits for RED-36, as the issue says. Today Resume restarts the
  game, so a stored score would mislead. It is a follow-up and not part of this spec.
- "The playoff schedule hasn't been generated yet." in Around the league belongs to the playoff
  work, not to this issue.
- The design is the one linked in `specs/009-career-hub/design-backlog.md` (issue proposed as A).
