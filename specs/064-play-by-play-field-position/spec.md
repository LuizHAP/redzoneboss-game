# Feature Specification: The Play-by-Play Shows Where Each Play Started, on the Right Side

**Linear**: RED-64 (https://linear.app/redzonegame/issue/RED-64/play-by-play-mostra-o-lado-do-campo-errado-e-a-posicao-depois-da)

**Feature Branch**: `lpansarini/red-64-play-by-play-mostra-o-lado-do-campo-errado-e-a-posicao`

**Created**: 2026-10-13

**Status**: Clarified

**Input**: User description: "Linear RED-64, started with /start-issue on 2026-10-13 right after
RED-63 merged ('bora pro próximo'). The next of the issues another agent wrote from the owner's
promo video edit (RED-63..70)."

## Original Issue

**RED-64: Play-by-play mostra o lado do campo errado e a posição depois da jogada**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-13 · no comments · no relations.

> ## Contexto
>
> No play-by-play do jogo ao vivo (GB x IND, semana 2, jogo
> `9aca6e9a-f1c8-4cf2-a8c8-4d43955dcac4`), a linha de cada jogada não bate com o banco:
>
> | seq  | jogada no banco               | linha no banco (ataque) | o play-by-play mostra |
> | ---- | ----------------------------- | ----------------------- | --------------------- |
> | 3274 | GB 3ª e 10, passe incompleto  | 70 (Opp 30)             | at Opp 30             |
> | 3281 | GB 4ª e 10, field goal errado | 70 (Opp 30)             | at Packers 30         |
> | 3135 | GB 4ª e 14, punt              | 31 (Own 31)             | at Packers 17         |
> | 3140 | IND 1ª e 10, holding          | 17 (Own 17)             | at Packers 9          |
>
> Quem lê acha que um passe incompleto levou a bola de 31 para 17. No banco a bola não andou.
>
> Duas causas em `playByPlayCommentary.tsx` e `executeBackendPlay.ts`:
>
> - `FieldPositionDisplay` (`playByPlayCommentary.tsx:409`) troca "Own" pelo nome do time da casa
>   sem olhar quem está com a bola. Uma jogada do IND no próprio campo sai como "Packers".
> - A linha vem de `nextDown.fieldPosition` (`executeBackendPlay.ts:223`), que é a posição depois
>   da jogada. Em punt, penalidade e field goal errado, isso mostra onde a bola parou, não de onde
>   saiu.
>
> `formatCommentary` também tem nomes fixos de fallback ('Vikings', 'Packers' em
> `playByPlayCommentary.tsx:209-210`).
>
> ## Pronto quando
>
> - Cada linha do play-by-play mostra a posição antes do snap.
> - O lado do campo leva o nome do time dono daquele lado (ou Own/Opp em relação ao ataque), com o
>   time de fora com a bola também.
> - Teste com o visitante com a bola no próprio campo e com punt, penalidade e field goal errado.

## Clarifications

### Session 2026-10-13 (defaults proposed when the spec was written)

Facts found in the code while starting (main at 465bc84):

- **Where the row's position comes from**: each play-by-play row is built from the server's answer
  to the play. The row takes the position of the next down (after the play), although the same
  answer also carries the line the play started from, offense-relative, as the plays table stores
  it.
- **Whose side**: the row turns "Own" into the home team's name, whoever has the ball, and leaves
  "Opp" as it is. The row already shows the offense's badge right before the position.
- **Same words elsewhere**: the field and the 4th down prompt label the ball "Own N" / "Opp N" from
  the offense's side ("Own 43" in the prompt).
- **Fixed names**: the description cleanup maps two team ids to the away and home teams' names, or
  to "Vikings" and "Packers", whatever teams play.
- Only the plays from the server carry a position; kickoffs and tries listed after a play do not.

Each open point got a default; the owner confirms or changes them in "Perguntas para o dono".

- Q: Which position does a row show? → A: the line the play started from, never the next down.
- Q: How is the side named? → A: "Own N" / "Opp N" from the side of the team with the ball, the
  same words the field and the 4th down prompt use, right after that team's badge
  ("1st & 10 [IND] at Own 17"). Alternative: the abbreviation of the team whose half it is, NFL
  style ("at IND 17", "at GB 30").
- Q: And midfield? → A: the same label the field shows for the 50.
- Q: The fixed "Vikings"/"Packers" names? → A: they go; a team id in a description becomes that
  team's own name.
- Q: Past games? → A: the play-by-play of a game is built while it is played, so the fix shows on
  plays played after it; nothing stored changes.

### Session 2026-10-13 (owner's answer)

The owner took the proposed answer ("recomendado"): "Own N" / "Opp N" from the side of the team with
the ball, right after its badge, as the field and the 4th down prompt say it.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Each row shows where the play started (Priority: P1)

A coach reading the play-by-play during or after a drive sees, on each row, the down, the distance,
the team with the ball and the spot the play started from. The ball only moves between rows when a
play moved it.

**Why this priority**: the rows show where the ball ended up instead, so an incomplete pass reads as
if it moved the ball, and punts, penalties and missed field goals read as plays from the wrong spot.
It showed in the promo video.

**Independent Test**: play a punt, a penalty and a missed field goal; each row shows the spot of the
snap.

**Acceptance Scenarios**:

1. **Given** the user's team punts on 4th and 14 from its own 31, **When** the row appears,
   **Then** it reads "4th & 14 [GB] at Own 31", not where the punt landed.
2. **Given** a holding penalty on 1st and 10 from the offense's own 17, **When** the row appears,
   **Then** it shows Own 17, not the spot after the penalty.
3. **Given** a missed field goal on 4th and 10 from the opponent's 30, **When** the row appears,
   **Then** it shows Opp 30.
4. **Given** an incomplete pass on 3rd and 10 from the opponent's 30, **When** the row appears,
   **Then** it shows Opp 30, the same spot as the 4th down row after it.

---

### User Story 2 - The side belongs to the team with the ball (Priority: P1)

Whichever team has the ball, home or away, the side of the field in each row is named from that
team's point of view.

**Why this priority**: a visitor's play on its own side reads today as if it were on the home
team's side ("at Packers 17" for Indianapolis' own 17).

**Independent Test**: the away team runs a play from its own 17; the row says Own 17 after the away
team's badge, and never names the home team.

**Acceptance Scenarios**:

1. **Given** the away team has the ball at its own 17, **When** the row appears, **Then** it reads
   "[IND] at Own 17".
2. **Given** the home team has the ball at the opponent's 30, **When** the row appears, **Then** it
   reads "[GB] at Opp 30".

---

### User Story 3 - Descriptions name the teams that play (Priority: P3)

A description that carries a team id shows that team's name, never a fixed name from another game.

**Why this priority**: the server's descriptions use player names and abbreviations today, so this
is rarely visible; it is a trap for the next text that carries a team id.

**Independent Test**: a description with "team-min" in a game between other teams shows "Vikings"
(Minnesota's own name), not the away team's name.

**Acceptance Scenarios**:

1. **Given** a CLE x GB game, **When** a description mentions "team-gb", **Then** it shows
   "Packers"; **When** it mentions "team-min", **Then** it shows "Vikings", not "Browns".

### Edge Cases

- A play from the 50 shows the same label the field shows for the 50.
- A touchdown, a turnover or a safety still shows the spot of the snap.
- Kickoffs and tries listed after a play keep showing no position.
- The team filter (all / home / away) is unchanged.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Each play-by-play row MUST show the spot the play started from.
- **FR-002**: The spot MUST be named from the side of the team with the ball ("Own N" / "Opp N"),
  with the words the field and the 4th down prompt use, for the home and the away team alike.
- **FR-003**: No row MUST name the home team's side for a play of the away team, or the other way
  round.
- **FR-004**: A team id in a description MUST become that team's name, with no fixed names tied to
  one game.
- **FR-005**: Each fix MUST ship with a test that fails without it: the away team on its own side, a
  punt, a penalty and a missed field goal.

### Key Entities

- **Play-by-play row**: down, distance, team with the ball, spot of the snap, description.
- **Spot of the snap**: the line the play started from, offense-relative.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For every play row of a game, the spot shown matches the play's own line in the
  stored play-by-play (100% of rows, home and away plays).
- **SC-002**: Two rows in a row show different spots only when the play between them moved the ball,
  a penalty was enforced, or possession changed.
- **SC-003**: No row of the away team's plays shows the home team's name as the side, and vice versa.

## Assumptions

- The server's answer already carries the line of the snap; no server change is needed.
- Past games keep their stored plays; their rows are built again from the plays as they are played.
- Out of scope: the end-of-game field goal count (RED-65), the field visualization and the 4th down
  prompt (already right), past games.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondida em 13/10/2026: vale a
resposta proposta.

1. **Como nomear o lado do campo em cada linha:** "Own 17" / "Opp 30" do ponto de vista do time com
   a bola, as mesmas palavras do campo e do prompt de 4ª descida, logo depois do badge do time
   ("1st & 10 [IND] at Own 17")? A outra opção é o jeito da TV americana, com a sigla do dono
   daquele lado do campo ("at IND 17", "at GB 30"). (Own/Opp, igual ao resto do jogo.)
