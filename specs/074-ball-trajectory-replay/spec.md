# Feature Specification: The Live Field Draws the Ball's Path for Each Kind of Play

**Linear**: RED-74 (https://linear.app/redzonegame/issue/RED-74/lances-no-campo-com-a-trajetoria-da-bola-por-tipo-de-jogada)

**Feature Branch**: `lpansarini/red-74-lances-no-campo-com-a-trajetoria-da-bola-por-tipo-de-jogada`

**Created**: 2026-10-15

**Status**: Clarified

**Input**: User description: "Linear RED-74, started on 2026-10-15 after RED-73 merged (PR #36,
40d8dee). The owner chose it ('pode ser a red-74 então') and offered to ask Claude Design for the look
if a brief is needed. One of the launch visuals taken from the RotoBot video."

## Original Issue

**RED-74: Lances no campo com a trajetória da bola por tipo de jogada**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Medium · created
2026-10-15 · no comments · no relations (RED-75 and RED-76 relate to it).

> ## Contexto
>
> Hoje o replay do lance no campo ao vivo (`highlightReplay.tsx`, `BallPath`) desenha uma linha reta
> do ponto de partida até onde a bola parou, com um selo como "ATL +22 YARDS". Passe, corrida e
> chute ficam iguais.
>
> Referência: vídeo da RotoBot ([post no X](https://x.com/rotobot_ai/status/2110512433282625965)), um
> jogo simulado Seahawks @ Broncos. O dono quer isso já no lançamento. Cada lance desenha o caminho
> da bola na cor do time com a bola:
>
> - **Passe:** um arco do QB até o ponto da recepção, depois o traço da corrida após a recepção.
> - **Corrida:** um traço rente ao chão, com o desvio do corredor.
> - **Kickoff, punt e field goal:** um arco alto e longo.
>
> A bola anda pelo traço. Os momentos fortes ganham uma palavra grande por cima do campo
> ("INTERCEPTED", "End of Q1").
>
> O motor já calcula as jardas no ar e as jardas depois da recepção
> (`backend/src/simulation/yardage/yardage.ts`). Mas o destaque do lance só leva o ponto de partida e
> o ganho total (`FieldHighlight.path`: `startYardLine` e `yardsGained`). Para separar o arco do
> passe da corrida depois da recepção, a jogada precisa levar o ponto da recepção até a tela.
>
> ## Pronto quando
>
> - **Passe completo:** arco até o ponto da recepção, depois o traço da corrida.
> - **Passe incompleto:** arco até onde a bola caiu.
> - **Interceptação:** arco até o interceptador, depois o retorno na cor do outro time.
> - **Corrida:** traço rente ao chão até onde a bola parou.
> - **Kickoff, punt e field goal:** arco alto do chute, e o retorno quando houver.
> - A bola anda pelo traço.
> - Palavra grande por cima do campo em touchdown, interceptação, fumble, safety e fim de quarto.
> - Funciona com o ataque indo para os dois lados (quartos ímpares e pares) e nos dois temas.
> - Teste que confere o desenho de cada tipo de jogada.

## Clarifications

### Session 2026-10-15 (facts found, and the owner's answers)

Facts found in the code (main at 40d8dee):

- **What a play tells the screen today**: the play type, the result, the yard line before the snap,
  the total yards and a highlight (a kind and a label such as "+22 YARDS", "TOUCHDOWN", "INTERCEPTION").
  Plays that follow a snap (the kickoff after a score, the extra point, the two-point try) come with a
  type, a result, a description and a highlight, and no yards at all.
- **What the engine knows and drops**:
  - a completed pass: the air yards and the yards after the catch are summed into one number inside
    the engine;
  - an incomplete pass: the target's depth is known when the play is called, then 0 yards;
  - an interception: no spot and no return yards;
  - a run: the side (left, middle, right) only reaches the description text;
  - a punt and a kickoff: the kick's distance and the return are computed, then only the net result is
    kept (the opening kickoff alone sends them);
  - a field goal: its distance reaches only the description and the label.
- **The field** is drawn with positioned blocks, goal line to goal line, flat and seen from above; the
  replay draws a straight trail and slides the ball along it in one second, then shows the badge.
  Nothing on the field marks the end of a quarter, and nothing in the game follows the system's
  "reduce motion" setting.
- **The same highlight** also feeds the week ticker's last-play line for the other games.
- **A likely bug found on the way**: the plays after a snap take the snap's quarter, so the second
  half's opening kickoff could be drawn toward the first half's direction.

The owner took the proposed answers on 2026-10-15 ("ok, então pode começar"); he asked Claude Design for
the look with the brief, and the data part starts before the design arrives:

- Q: Where do the paths come from? → A: the engine keeps, for each play, what the drawing needs and
  sends it with the play: the catch point and the run after it, the target's depth on an incomplete
  pass, the interception's spot and return, the run's side, the kick's distance and the return on
  punts and kickoffs (also the kickoffs after a score), and the field goal's distance. Nothing is
  invented on the screen.
- Q: Which big words? → A: TOUCHDOWN, INTERCEPTED, FUMBLE, SAFETY, and "End of Q1", "Halftime", "End
  of Q3" between quarters; in English, like the rest of the game. The current badge stays for the
  other highlights (+22 YARDS, a sack, a field goal).
- Q: The look? → A: the owner asks Claude Design with a brief (arc and trail styles over the green
  field in any team color, the ball, the big words, the timing), while the data part is built; the
  drawing follows the design.
- Q: Reduce motion? → A: when the system asks for less motion, the whole path shows at once with the
  ball at its end, and the big words appear without movement.
- Q: The quarter bug? → A: fixed here, since a kickoff's arc must point the right way.

### Session 2026-10-15 (the field goal checkpoint)

The owner saw the field goals next to the prototype and took the proposed answers ("Faça o
recomendado, qualquer coisa alteramos depois"):

- Q: The field's lines during a replay? The game gets the next play and the replay together, so the
  field showed the next play's line of scrimmage and first down while the last one replayed. → A: the
  field shows the replayed play's lines and its side of the field (its quarter) while each highlight
  replays, then the next play's. Kicks show no first-down line, as in the design.
- Q: The decisive kick's line where the design shows none? → A: "GAME-WINNING 47-YD FG · ATL 20–17
  CHI · 0:00" when the kick ends the game, "GO-AHEAD …" when it takes the lead with time left (no
  clock), "GAME-TYING …" when it ties; under a miss "47-YD ATTEMPT WIDE RIGHT · CHI 17–17 ATL".
- Q: The other big words? → A: all of them, each with the design's line under it: TOUCHDOWN "ATL ·
  24-YD PASS · ATL 21–17 CHI", INTERCEPTED "NYJ · RETURN TO PIT 41", FUMBLE "BALL IS LOOSE", SAFETY
  "CHI +2 · ATL 14–12 CHI", the quarter's end "ATL 7 – 3 CHI".
- Q: The new game screen (the design's Live Game page)? → A: its own issue, RED-78, after this one;
  RED-77 keeps the rest of the design.

### Session 2026-10-15 (after the running game)

The owner played it and found three things off ("ainda tá um pouco estranho quem tá com a bola, e
algumas jogadas não aparecem"):

- Q: A dark team color disappears on the grass (GB's green, CHI's navy)? → A: fixed here (the edge
  case "a team color close to the field's green"): what the replay draws on the grass takes the
  team's second color when its first is closer than 70 to the grass (CIE76) and the second stands
  out by 10 more; the badge and the words keep the first color.
- Q: Who has the ball, and the change of possession during a replay? → A: RED-77: the resting ball
  gets a ring in the offense's color and an arrow toward the end zone it attacks; during a replay the
  ring changes team at the pick or the return.
- Q: Plays that never show (short runs and passes, punts, kickoffs, extra points)? → A: RED-77:
  every snap replays; a routine play in about 1.2 s with a small badge, highlights keep 2.8 s.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Passes and runs draw their real path (Priority: P1)

A coach watching the live game sees a pass fly in an arc to where it was caught, then the run after
the catch along the ground; an incomplete pass falls where it was thrown; an interception flies to
the defender and comes back the other way; a run stays on the ground, to its side.

**Why this priority**: most snaps are passes and runs; it is what the owner liked most in the video.

**Independent Test**: for a completed pass of 8 air yards and 7 after the catch, the replay draws an
arc over 8 yards and a ground trail over 7, in the offense's color, the right way for the quarter.

**Acceptance Scenarios**:

1. **Given** a completed pass, **When** its replay shows, **Then** an arc goes from the line of
   scrimmage to the catch point and a ground trail from there to where the play ended.
2. **Given** an incomplete pass, **When** its replay shows, **Then** an arc goes to the target's depth
   and stops there.
3. **Given** an interception, **When** its replay shows, **Then** an arc goes to the interception spot,
   then the return runs back in the defense's color.
4. **Given** a run to the left, **When** its replay shows, **Then** a ground trail bends to the left
   side and ends where the run did.
5. **Given** the second half, **When** any of these replays, **Then** it points the way the offense
   attacks in that quarter.

---

### User Story 2 - Kicks fly high and their returns run back (Priority: P2)

Kickoffs, punts and field goals fly in a high arc for the kick's real distance; a return runs back
from where the ball came down; a field goal's arc reaches the goalposts.

**Why this priority**: kicks are less frequent but the most visible arcs in the video.

**Independent Test**: a punt of 45 yards returned 8 draws a high arc of 45 yards and a return trail of
8 in the receiving team's color.

**Acceptance Scenarios**:

1. **Given** a punt or a kickoff with a return, **When** its replay shows, **Then** a high arc covers
   the kick and a ground trail the return, in the returning team's color.
2. **Given** a touchback, **When** its replay shows, **Then** the arc ends in the end zone, with no
   return.
3. **Given** a field goal, **When** its replay shows, **Then** the arc reaches the goalposts.
4. **Given** the kickoff after a score or at the half, **When** its replay shows, **Then** it is drawn
   too, the right way.

---

### User Story 3 - Big moments get big words (Priority: P3)

A touchdown, an interception, a fumble and a safety put a big word over the field; the end of each
quarter and the half put "End of Q1", "Halftime", "End of Q3".

**Why this priority**: the finishing touch on the replay.

**Independent Test**: a touchdown's replay shows "TOUCHDOWN" over the field; the end of the first
quarter shows "End of Q1".

**Acceptance Scenarios**:

1. **Given** a touchdown, an interception, a fumble or a safety, **When** its replay shows, **Then** the
   matching word shows over the field after the path.
2. **Given** the clock running out in a quarter, **When** the next quarter starts, **Then** the field
   shows the quarter's end, or "Halftime".
3. **Given** the system's "reduce motion", **When** any replay shows, **Then** the path appears at once
   and the words appear without movement.

### Edge Cases

- A path that ends in an end zone (touchdown, touchback): it stops at the back of the end zone.
- A sack: a short ground trail backward, under the badge.
- A play with no path data (an older game, a missing field): today's straight trail.
- Replays at "instant" speed: skipped, as today.
- A team color close to the field's green: the path stays visible (the design defines how).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Each snap MUST send the data its drawing needs: catch point and run after the catch,
  incomplete target depth, interception spot and return, run side, kick distance and return, field
  goal distance.
- **FR-002**: Kickoffs after a score or at the half MUST send their kick and return too, with the
  quarter they happen in.
- **FR-003**: The replay MUST draw, per play type: pass arc plus ground trail; incomplete arc;
  interception arc plus return in the other team's color; run ground trail to its side; kick high arc
  plus return; field goal arc to the goalposts.
- **FR-004**: The ball MUST move along the path, and the path MUST point the way the offense attacks
  in that quarter.
- **FR-005**: Big words MUST show for touchdown, interception, fumble, safety, at the end of each
  quarter and the half, and IT'S GOOD / NO GOOD on a decisive field goal (one that ties or takes the
  lead in the fourth quarter under 2:00, or in overtime; amendment of 2026-10-15, from the design).
- **FR-006**: With "reduce motion", paths and words MUST show without movement.
- **FR-007**: Each play type's drawing and each data field MUST have a test that fails without it.
- **FR-008**: A missed field goal MUST pass outside the upright on the side it missed; the engine
  keeps that side from the same roll, with no extra random number (amendment of 2026-10-15).
- **FR-009**: The field and the replay MUST follow the Claude Design result where the game supports
  it (research D7, D8); the rest goes to RED-77.
- **FR-010**: While a highlight replays, the field MUST show that play's line of scrimmage, first
  down and side of the field; the next play's come after (amendment of 2026-10-15).
- **FR-011**: Each big word MUST carry the design's line under it, from the play's own numbers and
  the score right after it (amendment of 2026-10-15).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Every play type in FR-003 draws its own shape, checked by a test per type.
- **SC-002**: For whole simulated games, every snap's path data adds up to the play's total yards.
- **SC-003**: In the running game, a field goal, a long pass, a run and a turnover each show their own
  path, both directions. Punts and kickoffs show when they are highlights (a return touchdown) until
  RED-77 replays every snap.

## Assumptions

- The field stays flat and seen from above; the perspective view is RED-76.
- The look (colors, thickness, glow, words' typeface and timing) follows the Claude Design result;
  until then a plain version ships behind the same data.
- Out of scope: the coin toss (RED-75), the perspective and the caption bar (RED-76), the kickoff modal's
  own animation, and the week ticker's text.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 15/10/2026: vale a resposta
proposta nas cinco; o design foi pedido ao Claude Design.

1. **Dados do motor:** o motor passa a mandar, em cada lance, o que o desenho precisa (ponto da
   recepção, jardas depois da recepção, profundidade do passe incompleto, ponto e retorno da
   interceptação, lado da corrida, distância do chute e retorno, distância do field goal)? Nada é
   inventado na tela. (Sim.)
2. **Palavras grandes:** TOUCHDOWN, INTERCEPTED, FUMBLE, SAFETY e, entre os quartos, "End of Q1",
   "Halftime", "End of Q3", em inglês como o resto do jogo; o selo de hoje continua para os outros
   destaques (+22 YARDS, sack, field goal)? (Sim.)
3. **Visual:** você pede ao Claude Design com o brief que eu mandar, enquanto eu faço a parte de
   dados; o desenho segue o design? (Sim.)
4. **Reduzir movimento:** com "reduzir movimento" ligado no sistema, o traço aparece inteiro de uma
   vez e as palavras sem animação? (Sim.)
5. **Bug do quarto:** o kickoff do segundo tempo pode estar sendo desenhado para o lado do primeiro;
   corrijo aqui, já que o arco do kickoff precisa apontar certo? (Sim.)
