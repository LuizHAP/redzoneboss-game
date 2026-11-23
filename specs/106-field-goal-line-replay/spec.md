# Feature Specification: Goal-line defense and replay after a touchdown

**Linear**: RED-106 (https://linear.app/redzonegame/issue/RED-106/campo-com-jogadores-defesa-na-linha-de-gol-e-replay-depois-do)

**Feature Branch**: `lpansarini/red-106-campo-com-jogadores-defesa-na-linha-de`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "RED-106: Campo com jogadores: defesa na linha de gol e replay depois do touchdown. Two fixes seen while testing RED-21: near the goal line the deep defenders stand past the end line, and after a touchdown the Replay goes away while the extra point and the kickoff are on the field."

## Original Issue

**RED-106: Campo com jogadores: defesa na linha de gol e replay depois do touchdown**

Team RedzoneGame · project Modo Carreira · milestone Fase 6 · Partida em campo · label Improvement ·
created 2026-11-21 · no comments.

> ## Contexto
>
> Visto no teste da RED-21 (jogadores no campo ao vivo), num jogo da carreira local.
>
> ## Escopo
>
> - Na linha de gol, a defesa fica dentro do campo: os safeties e os corners não passam da linha de fundo; a profundidade da defesa encolhe dentro da end zone.
> - Depois de um touchdown, o Replay da jogada continua disponível enquanto o extra point e o kickoff passam no campo, e o replay mostra a jogada do touchdown.
>
> ## Pronto quando
>
> - Numa jogada na linha de 3 jardas, nenhum defensor fica além da linha de fundo.
> - Depois de um touchdown de passe ou corrida, o Replay revê a jogada do touchdown.

## Design source

No new screen: the field and the Replay control of RED-21 (`Live · Campo com jogadores`,
`Live · Replay do lance em câmera lenta`). The owner asked for these two fixes after the RED-21 test on
2026-11-21.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The defense lines up inside the field at the goal line (Priority: P1)

On a snap close to the opponent's goal line, the defense's deep players (safeties and corners) line up
inside the end zone, closer to the line of scrimmage than in the open field, and never past the end
line.

**Independent Test**: Sketch a snap from the opponent's 3: every defender's line-up spot is inside the
field, before the end line.

**Acceptance Scenarios**:

1. **Given** a snap from the opponent's 3-yard line, **When** the play is drawn, **Then** every
   defender lines up at least a yard short of the end line.
2. **Given** a snap from midfield, **When** the play is drawn, **Then** the defense lines up as it does
   today.
3. **Given** any snap, **When** the play runs, **Then** no player moves past an end line or a sideline.

### User Story 2 - Replay the touchdown while the try and kickoff are on the field (Priority: P1)

After a touchdown run or pass, the field shows the extra point (or two-point try) and the kickoff. The
Replay stays offered meanwhile and replays the touchdown play with its players.

**Independent Test**: After a touchdown, while the extra point is on the field, press Replay: the
touchdown play runs again with its players.

**Acceptance Scenarios**:

1. **Given** a touchdown play followed by its extra point and kickoff, **When** they are on the field,
   **Then** Replay is offered and replays the touchdown play.
2. **Given** a later play with players, **When** it comes to the field, **Then** Replay replays that
   play instead.
3. **Given** a replay of an earlier play, **When** it ends, **Then** the field shows again what it was
   showing.

### Edge Cases

- A punt or a field goal after a play with players: Replay replays the last play with players, as the
  last play the field could draw.
- The start of a quarter or a half, when teams switch ends: the replay draws the play on the side it
  was played on.
- A reopened game shows no Replay until its next play with players.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The sketch MUST line every defender up at least one yard short of the end line, shrinking
  the depth of the deep players inside the end zone when the line of scrimmage is close to it.
- **FR-002**: No player's position in a sketch MAY be past an end line or a sideline.
- **FR-003**: The Replay MUST stay offered after a play with players while plays without players (tries,
  kickoffs, punts, field goals) are on the field, and MUST replay the most recent play with players.
- **FR-004**: A replayed play MUST be drawn on the side of the field it was played on, and the field
  MUST return to what it was showing when the replay ends.
- **FR-005**: Analytics stay as RED-21 defined them; no new event.

### Key Entities

- **Last play with players**: the most recent play the field drew with its 22 players, kept for the
  Replay until a newer one replaces it.

## Measurement _(mandatory)_

No new event: `live_play_replayed` and the `live.replay` feature of RED-21 already count replays,
including the ones after a touchdown.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For snaps from every yard line, no defender lines up past the end line.
- **SC-002**: After 100% of touchdown runs and passes, Replay is offered and replays the touchdown.

## Assumptions

- The depth scales down only when the deep players would not fit; the open-field line-up is unchanged.
- "The last play with players" is kept in the browser for the current page; a reopened game starts
  without one.
