# Feature Specification: Every Snap on the Field, and Who Has the Ball

**Linear**: RED-77 (https://linear.app/redzonegame/issue/RED-77/replay-do-jogo-ao-vivo-kick-cam-e-o-que-falta-do-design-do-claude)

**Feature Branch**: `lpansarini/red-77-replay-do-jogo-ao-vivo-kick-cam-e-o-que-falta-do-design-do`

**Created**: 2026-10-15

**Status**: Clarified

**Input**: User description: "Linear RED-77, started on 2026-10-15 right after RED-74 merged (PR #37,
dddfbcc). After playing RED-74 the owner said 'eu gostei, mas ainda tá um pouco estranho quem tá
com a bola, e algumas jogadas não aparecem', and chose what enters here: a possession ring and arrow
on the resting ball, the ring switching team at a change of possession during a replay, and every
snap and kick replayed, a routine play in about 1.2 s."

## Original Issue

**RED-77: Replay do jogo ao vivo: Kick Cam e o que falta do design do Claude Design**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Medium · created
2026-10-15 · no comments · related to RED-74, RED-76 and RED-78. The description below is the issue as
it stood on 2026-10-15, after the owner's decisions were added to it.

> ## Contexto
>
> O dono pediu ao Claude Design o visual do replay dos lances. O export está em
> `~/Downloads/Endzone Simulator Career Mode (1).zip`, de 15/10/2026, com estas telas: Field Replay,
> Live Field Replay, Kick Cam, Field Goal Animations e Live Game.
>
> A RED-74 constrói a parte que o jogo já suporta:
>
> - campo novo;
> - trajetória da bola por tipo de jogada;
> - field goals: arco, acerto e erro com o lado;
> - palavras grandes e "reduzir movimento".
>
> O resto precisa de dados novos no motor ou de um visual maior. Fica aqui, para seguir depois da
> RED-74 até chegar ao design. A regra do dono é priorizar o que o jogo faz; o que for além se
> discute antes.
>
> ## O que falta
>
> - **Kick Cam:** uma visão 3D de trás das traves, desenhada em SVG, que abre sobre o campo em cada
>   chute e fica 4,25 s.
>   - O lance pausa por esse tempo.
>   - Antes do chute aparece um cartão do kicker: número, nome, tentativa e aproveitamento na
>     temporada.
>   - Precisa do caminho do extra point vindo do backend, do número do jogador e das estatísticas
>     de field goal da temporada no lance ao vivo.
> - **Field goal bloqueado:** o motor não tem bloqueio. Precisa de regra, estatística e tipo de
>   jogada.
> - **Replay de todo lance e de todo chute:** hoje só os destaques (ganhos de 20+, touchdowns,
>   turnovers) passam no campo. Por isso punts, kickoffs e extra points quase nunca aparecem. Mudar
>   isso mexe no ritmo do jogo.
>   - Decidido pelo dono em 15/10/2026, depois de jogar a RED-74: entra. Um lance comum (corrida ou
>     passe curto, punt, kickoff, extra point) passa em cerca de 1,2 s com um selo pequeno. Os
>     destaques continuam com 2,8 s.
> - **Quem está com a bola:** decidido em 15/10/2026, entra. A bola parada ganha um anel na cor do
>   time no ataque e uma seta para a end zone que ele ataca.
> - **Troca de posse durante o replay:** decidido em 15/10/2026, entra. Hoje as linhas são do time
>   que perdeu a bola até o fim do replay. O anel da bola troca de time no momento da interceptação
>   ou do retorno.
> - **Lado do passe:** o motor só escolhe a profundidade, e o passe sempre sai pelo meio do campo.
> - **Retorno de interceptação e de fumble:** o motor não calcula. A defesa pega a bola na linha.
> - **Página da transmissão:** saiu para a RED-78, a pedido do dono em 15/10/2026.
>
> ## Pronto quando
>
> - Cada item acima é decidido com o dono: entra, muda ou fica de fora.
> - O que entrar tem dado no motor, desenho seguindo o design e teste que falha sem a mudança.

## Clarifications

### Session 2026-10-15 (facts found in the code at main dddfbcc)

- **What reaches the field**: only a play or a follow-up that carries a highlight becomes a replay
  (a gain of 20 or more, a touchdown, a turnover, a field goal, a sack on third or fourth down, a
  fourth-down conversion, a late first down, a return touchdown, a two-point conversion). Every
  other snap moves the resting ball to its new spot and draws nothing.
- **What the server already sends**: a path for every snap, except when the ball didn't move (a
  kneel, a spike, a run stopped at the line), and for every kickoff follow-up (the kick and the
  return, or a touchback). Extra points and two-point tries come with no path.
- **Pace**: the next snap waits 2.8 s for each highlight; the "instant" speed skips replays.
- **Who has the ball**: the resting ball is the same brown ball for both teams; possession shows
  only in the down-and-distance banner under the field. The design's Live Game page shows it in the
  scoreboard and the caption bar (RED-78), not on the field.
- **Change of possession**: while a replay runs the field keeps the snap's lines and offense (RED-74
  FR-010), so on an interception the lines stay the losing team's until the replay is over.
- **The design's small badges** for routine plays (Live Game, Field Replay): "ATL +9 YARDS",
  "ATL +4 · FIRST DOWN", "INCOMPLETE", "SACK · ATL −7", "ATL RET 30 · OWN 27" (a kickoff run back),
  "PIT RET 7" (a punt run back), "TOUCHBACK", "XP GOOD".

### Session 2026-10-15 (the owner's answers, after playing RED-74)

- Q: Which plays replay? → A: every snap and every kick, punts, kickoffs and extra points included.
- Q: The pace? → A: a routine play replays in about 1.2 s with a small badge; highlights keep 2.8 s.
- Q: Who has the ball? → A: the resting ball gets a ring in the offense's color and an arrow toward
  the end zone it attacks.
- Q: A change of possession during a replay? → A: the ball's ring switches team at the moment of the
  interception or the return.

### Session 2026-10-16 (the owner's answers at the US1 checkpoint)

The checkpoint page (claude.ai/artifact/EkxUuvdkdCkyZhBQYxZ3Jf) put four calls with a proposed
answer each; the owner: "Faça o recomendado nas quatro e siga para a US2".

- Q: The design starts plays behind the line (the quarterback's drop, the handoff, the punter);
  RED-74 starts them at the line. → A: build it in RED-77, for every kind of play, highlights
  included.
- Q: The design curves a kickoff's return and angles a punt's. → A: returns stay straight up the
  middle; they come back with the return yards of RED-79.
- Q: A two-point try has no run or pass in the engine. → A: a good try is the ball carried from the
  2 into the end zone, a failed one only its badge at the 2; a run or a pass on the try goes to
  RED-79.
- Q: A kickoff badge's return is the return drawn (RET 33 · OWN 30) while the play's text says the
  engine's "return it 30 yards to their 30". → A: accepted until RED-79 computes real returns.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every snap shows on the field (Priority: P1)

A coach watching the live game sees every play drawn on the field: a 4-yard run, a short pass, an
incompletion, a punt and its return, the kickoff after a score, the extra point. Routine plays go by
quickly with a small badge; the big moments keep their full replay and big words.

**Why this priority**: it is what the owner missed most ("algumas jogadas não aparecem"); without it
most of the game happens off screen.

**Independent Test**: a 6-yard run with no highlight draws its ground trail and the badge "ATL +6
YARDS" for about 1.2 s, then the next snap comes.

**Acceptance Scenarios**:

1. **Given** a routine run or pass, **When** it plays, **Then** its path draws on the field with a
   small badge, and the next snap comes about 1.2 s later.
2. **Given** an incomplete pass, a sack or a short gain for a first down, **When** it plays,
   **Then** the badge reads as the design writes it ("INCOMPLETE", "SACK · ATL −7",
   "ATL +4 · FIRST DOWN").
3. **Given** a punt, **When** it plays, **Then** the kick's arc and the return draw, with the
   return's badge ("PIT RET 7") or "TOUCHBACK".
4. **Given** a kickoff after a score or at the half, **When** it follows the play, **Then** it draws
   too, in its own quarter's direction.
5. **Given** an extra point, **When** it follows a touchdown, **Then** its kick draws to the posts
   with "XP GOOD", or misses outside the upright.
6. **Given** a highlight (a touchdown, a turnover, a field goal), **When** it plays, **Then** it keeps
   its 2.8 s replay and its big word, as today.

---

### User Story 2 - The field shows who has the ball (Priority: P2)

Between snaps, the resting ball wears a ring in the color of the team with the ball and an arrow
toward the end zone it attacks, so the coach knows who has it without reading the banner.

**Why this priority**: the owner found possession unclear on the field; every snap now shows a
path, so the field must also say whose ball it is.

**Independent Test**: with the away team's ball in the second quarter, the resting ball shows a ring
in the away team's color and an arrow pointing the way the away team attacks in that quarter.

**Acceptance Scenarios**:

1. **Given** a team with the ball, **When** the field rests between snaps, **Then** the ball shows a
   ring in that team's color and an arrow toward the end zone it attacks.
2. **Given** a new quarter, **When** the teams change ends, **Then** the arrow points the new way.
3. **Given** a team color that blends into the grass, **When** the ring shows, **Then** it uses the
   team's second color, as the trails do since RED-74.

---

### User Story 3 - A change of possession shows when it happens (Priority: P3)

During the replay of an interception, a lost fumble or a kick, the ball's ring switches to the other
team at the moment the ball changes hands, so the coach sees the turnover happen.

**Why this priority**: the owner found the change of possession confusing; it builds on the ring of
User Story 2.

**Independent Test**: on an interception replay, the ball's ring is the offense's color until the
pick, then the defense's for the return.

**Acceptance Scenarios**:

1. **Given** an interception or a lost fumble, **When** its replay reaches the spot where the ball
   changed hands, **Then** the ring switches to the defense's color.
2. **Given** a punt or a kickoff that is run back, **When** the returner catches the ball, **Then**
   the ring switches to the returning team's color.
3. **Given** a touchback or a punt not run back, **When** the kick comes down, **Then** the ring
   switches to the receiving team.

---

### Edge Cases

- A snap where the ball didn't move (a kneel, a spike, a run stopped at the line): no path; its badge
  shows at the line ("NO GAIN" for a run, nothing for a kneel or a spike) for the short replay.
- A play with a highlight and follow-ups (a touchdown, the extra point, the kickoff): each replays in
  turn, the highlight for 2.8 s and the routine follow-ups for about 1.2 s.
- The end of a quarter after a routine play: the play's short replay, then the quarter's big word.
- The game's last snap: it replays, then the field rests.
- "Instant" speed: nothing replays, as today.
- "Reduce motion": a routine replay shows its last frame at once, like a highlight.
- A two-point try: it draws its run or pass if the server sends a path; it keeps its highlight.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every snap and every follow-up (kickoffs, extra points, two-point tries) MUST replay on
  the field when the game is not at the instant speed.
- **FR-002**: A play without a highlight MUST replay in about 1.2 s with a small badge; a highlight
  keeps its 2.8 s replay and its big word. The next snap MUST wait for the replays of the last play.
- **FR-003**: Routine badges MUST read as the design writes them: "+N YARDS", "+N · FIRST DOWN",
  "INCOMPLETE", "SACK · −N", a return "RET N · OWN N" or "RET N", "TOUCHBACK", "XP GOOD", and the
  team's abbreviation where the design puts it.
- **FR-004**: The server MUST send the path of an extra point (the kick to the posts, good or wide)
  and of a two-point try, like every other play.
- **FR-005**: Between snaps the resting ball MUST show a ring in the offense's color (its field
  color, as RED-74's trails) and an arrow toward the end zone the offense attacks in that quarter.
- **FR-006**: During a replay the ring MUST show who has the ball at that moment: the offense's
  until the ball changes hands (an interception, a lost fumble, a kick caught or downed by the other
  team), the other team's after.
- **FR-007**: With "reduce motion", the short replays MUST show their last frame at once, like the
  highlights.
- **FR-008**: Each new behavior and each new data field MUST have a test that fails without it.
- **FR-009**: A play's path MUST start where the design draws it: a pass from the quarterback's
  drop 6 yards behind the line, a run from the handoff 5 behind (a quarterback sneak at the line),
  a sack from at most 4 behind the line, a punt from the punter 13 behind; a field goal's holder
  stays 7 behind. The play's yards, the badge and the big word's line still count from the line.

### Key Entities

- **Routine replay**: a play with no highlight, drawn from its path in about 1.2 s with a small badge.
- **Possession ring**: the color around the ball, the team that has it at each moment of a replay
  and at rest.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In whole simulated games, every snap and kick whose ball moved draws on the field
  (checked over whole games, as RED-74 did for paths).
- **SC-002**: At the "fast" speed, a whole game takes at most about 3 minutes longer than before.
- **SC-003**: In the running game, at every rest between snaps, the field alone tells which team has
  the ball and which way it attacks.
- **SC-004**: On every change of possession replayed, the ring switches at the moment the ball
  changes hands.

## Assumptions

- The look of the short replay is the design's: the same trail, ball and marks as a highlight, faster,
  with the chip-style badge and no big word.
- The ring and the arrow are not in the Claude Design result; they follow its style (team color with
  a white edge, like the trails and badges) and the owner's description.
- Out of scope, as the owner decided on 2026-10-15 (see the questions below): the Kick Cam (RED-80,
  after the launch); a blocked field goal, the pass's side, interception and fumble return yards
  (RED-79, engine). The broadcast page is RED-78; the field in perspective is RED-76.
- The first task records RED-74's PR #37, merge dddfbcc, main's run and finish in
  `specs/074-ball-trajectory-replay/tasks.md` (T016), as RED-74 did for RED-73.

## Perguntas para o dono

Cada item ainda aberto da issue, com a resposta proposta entre parênteses. Respondidas em 15/10/2026:
vale a resposta proposta nas quatro. A Kick Cam foi para a RED-80; o field goal bloqueado, o lado do
passe e o retorno foram para a RED-79, de motor.

1. **Kick Cam:** a visão 3D de trás das traves em cada field goal e extra point, com o cartão do
   kicker, pausa o lance 4,25 s por chute: uns 35 s por jogo, com uns 8 chutes desses. Precisa do
   número do jogador e das estatísticas de field goal no lance ao vivo. (Fica de fora agora; volta
   numa issue própria depois do lançamento, se você ainda quiser.)
2. **Field goal bloqueado:** o motor não tem bloqueio. Entra com regra, taxa de bloqueio na faixa
   da NFL, estatística e desenho do design? (Fica de fora; vai para uma issue de motor junto com os
   itens 3 e 4.)
3. **Lado do passe:** o motor escolhe só a profundidade, e o passe sempre sai pelo meio. Entra a
   escolha de lado (esquerda, meio, direita) no motor, com o desenho seguindo? (Fica de fora; vai
   para a issue de motor.)
4. **Retorno de interceptação e de fumble:** a defesa pega a bola na linha. Entra o cálculo de
   jardas de retorno no motor, com faixas da NFL? (Fica de fora; vai para a issue de motor.)
