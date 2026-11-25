# Feature Specification: TURNOVER ON DOWNS across the field

**Linear**: RED-108 (https://linear.app/redzonegame/issue/RED-108/campo-faixa-de-turnover-on-downs)

**Feature Branch**: `lpansarini/red-108-campo-faixa-de-turnover-on-downs`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "RED-108: Campo: faixa de turnover on downs. A 4th down stopped near the end zone is drawn with the players reaching the goal and nothing says what happened, so it looks like a touchdown."

## Original Issue

**RED-108: Campo: faixa de turnover on downs**

Team RedzoneGame · project Modo Carreira · milestone Fase 6 · Partida em campo · label Improvement ·
created 2026-11-23 · no comments.

> ## Contexto
>
> Visto jogando depois da RED-106: uma jogada perto da end zone que não vira touchdown (um 4th down parado, um passe incompleto na end zone) é desenhada com os jogadores chegando perto do gol e nada no campo diz o que aconteceu. Fica parecendo touchdown. Hoje a faixa grande só aparece em touchdown, interception, safety, fumble, field goal que decide o jogo e fim de quarto (`packages/website/game/lib/gamePlay/bigWords.ts`).
>
> ## Escopo
>
> - Um 4th down que não converte mostra a faixa "TURNOVER ON DOWNS" na cor da defesa, como "INTERCEPTED", no campo com jogadores e no replay só da bola.
> - Passe incompleto continua só com o selo pequeno (decisão do dono em 2026-11-23: uma faixa em cada incompleto viraria ruído).
>
> ## Pronto quando
>
> - Num 4th down parado, a faixa "TURNOVER ON DOWNS" aparece no campo, com teste.
> - Nenhuma outra jogada ganha faixa nova.

## Design source

No new screen: the big word of the live field, as RED-21's artboards and the existing words
(INTERCEPTED, SAFETY) draw it. The owner chose this option on 2026-11-23.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A stopped 4th down says so (Priority: P1)

A coach watches a 4th down near the goal line fall short. When the ball stops, "TURNOVER ON DOWNS"
crosses the field in the defense's colors, with the line "DET · BALL AT DET 3" under it, on the
field with players and on the ball-only replay alike.

**Independent Test**: Show a turnover on downs on the field: the word reads TURNOVER ON DOWNS in
the defense's colors, with the defense and the spot under it.

**Acceptance Scenarios**:

1. **Given** a 4th down run or pass that does not convert, **When** the field shows it, **Then**
   TURNOVER ON DOWNS crosses the field in the defense's colors, after the ball stops.
2. **Given** the same play on the ball-only replay, **When** it plays, **Then** the same word shows.
3. **Given** an incomplete pass on 1st to 3rd down, **When** the field shows it, **Then** no word
   shows, as today.

### Edge Cases

- A turnover on downs at midfield: the line reads "BALL AT MIDFIELD".
- A 4th down that converts is a routine play: no word.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A turnover on downs MUST show the big word TURNOVER ON DOWNS in the defense's team
  colors, with a line naming the defense and the spot where it takes the ball.
- **FR-002**: The word MUST show on the field with players and on the ball-only replay.
- **FR-003**: No other play MAY gain a big word.

## Measurement _(mandatory)_

No new event: the word is part of the live field's replay, already measured by the live game's
events; nothing new is chosen or clicked.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of turnovers on downs show the word on the field.
- **SC-002**: The words of every other play stay as they are.

## Assumptions

- "The defense's color" is the team that takes the ball, as INTERCEPTED uses the intercepting team.
- The word keeps the size of the other team words; at the field's narrowest width it still fits.
