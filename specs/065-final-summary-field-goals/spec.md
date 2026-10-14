# Feature Specification: The Final Summary Counts Every Field Goal of the Game

**Linear**: RED-65 (https://linear.app/redzonegame/issue/RED-65/resumo-do-fim-de-jogo-conta-field-goals-errados)

**Feature Branch**: `lpansarini/red-65-resumo-do-fim-de-jogo-conta-field-goals-errados`

**Created**: 2026-10-14

**Status**: Clarified

**Input**: User description: "Linear RED-65, started on 2026-10-14 right after RED-71 merged (PR #28,
476fef3; the owner said 'mergeado'). The next of the video issues RED-63..70 (Medium, lowest
number)."

## Original Issue

**RED-65: Resumo do fim de jogo conta field goals errados**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-13 · no comments · related to RED-63.

> ## Contexto
>
> No fim do jogo GB x IND da semana 2 (jogo `9aca6e9a-f1c8-4cf2-a8c8-4d43955dcac4`), o modal Game
> Final mostrou "Field Goals 1/1 - 1/1".
>
> Pelos plays do jogo no banco:
>
> - GB: 1 tentativa, 0 convertidos (seq 3281, 47 jardas NO GOOD). Deveria aparecer 0/1.
> - IND: 2 tentativas, 2 convertidos (seq 3286, 87 jardas, que vem do bug da decisão repetida, e
>   seq 4144, 21 jardas). Deveria aparecer 2/2.
>
> A contagem sai de `teamStatsTracker.ts:71` e `playSummary.ts:102`.
>
> ## Pronto quando
>
> - Tentativas e acertos de field goal no Game Final batem com os plays do jogo, para os dois
>   times.
> - Teste com um field goal errado e dois certos no mesmo jogo.

## Clarifications

### Session 2026-10-14 (facts found and defaults proposed when the spec was written)

Facts found in the code and the local database (main at 476fef3):

- **Where the summary's numbers come from**: during a live game, the screen adds up each team's
  stats play by play, giving each play to the team that had the ball before the snap. The server
  counts the same thing (`teamStatsTracker.ts`), and its count isn't what the summary shows.
- **What happened in GB x IND**: GB's missed 47-yarder (seq 3281) and IND's 87-yarder (seq 3286)
  were saved 19 ms apart. That was RED-63's double snap: two plays sent from the same screen state,
  before it learned the ball had changed hands. Both were counted from that state:
  - IND's 87-yarder went to GB;
  - its update overwrote the one for GB's miss, so GB showed 1/1 instead of 0/1;
  - IND's 21-yarder (seq 4144) was a normal snap 4 seconds after the play before, so IND showed
    1/1 instead of 2/2.

  RED-63 (merged as 465bc84) sends one play at a time, so this path is closed.

- **What still breaks the count**: "Sim to End" plays the rest of the game on the server, and the
  screen then takes only the final score and clock. The summary keeps the stats of the plays run in
  the browser. On 2026-10-14 (RED-71's check), CLE x GB ended 23 x 13 after "Sim to End". The
  summary showed field goals 0/0 - 0/0, while the game's plays had 3/3 for CLE and 2/2 for GB.
- **Where the whole game is**: when a game ends, the server stores its box score, built from all
  its plays (RED-71 shows it when a finished game is reopened). The box score has field goals,
  yards, turnovers and punts. It keeps 0 for first downs and possessions.

Defaults for the open points; the owner confirms or changes them in "Perguntas para o dono".

- Q: Which count does the summary show after "Sim to End"? → A: the whole game's, as the server
  stored it. That is the same box score a reopened finished game shows (RED-71), so the two
  summaries always agree.
- Q: And first downs and possessions, which the box score keeps at 0? → A: out of this issue. They
  read as the box score keeps them, the same as on a reopened game. Filling them in the box score
  is its own issue, RED-72.
- Q: And a game played to the end in the browser? → A: the summary keeps adding up play by play,
  which matches the plays since RED-63. A test with one missed and two made field goals in the same
  game pins it, as the issue asks.

### Session 2026-10-14 (owner's answer)

The owner took the proposed answer ("sim para a pergunta"). After "Sim to End", the summary shows the
whole game's numbers as the server stored them, the same ones a reopened game shows. First downs and
possessions read as the box score keeps them; filling them is RED-72, filed the same day at the
owner's yes.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The summary after "Sim to End" counts the whole game (Priority: P1)

A coach who plays part of a game and then presses "Sim to End" sees, in the final summary, every
field goal the game had: the ones kicked in the browser and the ones the server played.

**Why this priority**: today the summary only counts the plays run in the browser. A game finished
on the server reads 0/0 field goals, or fewer than it had.

**Independent Test**: play until one team has missed a field goal, press "Sim to End" on a game
where two more are made, and compare the summary with the game's plays.

**Acceptance Scenarios**:

1. **Given** a game where the home team missed a field goal in the browser, and the away team made
   two after "Sim to End", **When** the summary appears, **Then** it reads 0/1 for the home team
   and 2/2 for the away team.
2. **Given** any game finished with "Sim to End", **When** the summary appears, **Then** its field
   goals, yards, turnovers and punts are the same as when the game is reopened later.

---

### User Story 2 - A game played to the end counts its field goals right (Priority: P2)

A coach who plays a whole game in the browser sees each team's field goal attempts and makes as
the game's plays have them.

**Why this priority**: the count the issue reported came from RED-63's double snap, which is fixed.
This story pins that a missed field goal and two made ones in the same game add up right.

**Independent Test**: one team misses a field goal and the other makes two, all as normal snaps; the
summary reads 0/1 and 2/2.

**Acceptance Scenarios**:

1. **Given** a home team's missed field goal and two made by the away team, each its own snap,
   **When** the game ends, **Then** the summary reads 0/1 for the home team and 2/2 for the away
   team.

### Edge Cases

- "Sim to End" pressed before any field goal: the summary shows the server's count, 0/0 included.
- The server can't give the whole game's numbers (the request fails): the summary keeps the
  browser's numbers rather than none.
- A blocked field goal counts as an attempt, not a make.
- A made field goal's try and kickoff that follow it are not field goals.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: After "Sim to End", the final summary MUST show each team's field goal attempts and
  makes for the whole game, as the game's plays have them.
- **FR-002**: After "Sim to End", the summary's other numbers that the server stores for the whole
  game (yards, turnovers, punts) MUST come from the same count.
- **FR-003**: A game played to the end in the browser MUST keep counting each field goal for the
  team that kicked it.
- **FR-004**: When the whole game's numbers can't be read, the summary MUST still appear, with the
  numbers it has.
- **FR-005**: Each fix MUST ship with a test that fails without it. The issue's case (one missed and
  two made field goals in the same game) MUST be covered for both the browser-played game and
  "Sim to End".

### Key Entities

- **Final summary**: the "Game Final" screen with the score and both teams' stats.
- **Box score**: each team's numbers for the whole game, stored by the server when the game ends.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For every finished game, the summary's field goal attempts and makes equal the game's
  field goal plays for both teams (100% of games, played to the end or with "Sim to End").
- **SC-002**: A game's summary right after "Sim to End" and the same game reopened later show the
  same field goals, yards, turnovers and punts.

## Assumptions

- RED-63's fix (one play at a time) is on main; the double snap that produced the reported numbers
  can't happen anymore.
- RED-71's stored box score and its reading from the game's details are on main.
- Out of scope: first downs and possessions in the box score (RED-72), the live play
  count of a game in progress, past games' summaries.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondida em 14/10/2026: vale a resposta
proposta.

1. **Depois do "Sim to End":** o resumo mostra os números do jogo inteiro como o servidor guardou,
   os mesmos de quando o jogo é reaberto? (Sim. Field goals, jardas, turnovers e punts batem com
   as jogadas. Posses e first downs aparecem como o box score guarda, 0 hoje, e corrigir isso fica
   na issue separada.)
