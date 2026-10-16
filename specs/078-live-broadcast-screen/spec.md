# Feature Specification: The Live Game as a Broadcast

**Linear**: RED-78 (https://linear.app/redzonegame/issue/RED-78/nova-tela-do-jogo-ao-vivo-no-formato-de-transmissao-live-game-do)

**Feature Branch**: `lpansarini/red-78-nova-tela-do-jogo-ao-vivo-no-formato-de-transmissao-live`

**Created**: 2026-10-16

**Status**: Clarified

**Input**: User description: "Linear RED-78, started on 2026-10-16 right after RED-77 merged (PR #38,
b2bb6d36). The owner, on 2026-10-15, asked for the Claude Design Live Game page in an issue of its
own, after RED-74."

## Original Issue

**RED-78: Nova tela do jogo ao vivo no formato de transmissão (Live Game do Claude Design)**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Medium · created
2026-10-15 · no comments · related to RED-74, RED-76 and RED-77.

> ## Contexto
>
> O export do Claude Design de 15/10/2026 (`~/Downloads/Endzone Simulator Career Mode (1).zip`) traz a
> tela **Live Game**: o jogo ao vivo montado como uma transmissão em volta do campo com o replay da
> RED-74. Ela estava como "página da transmissão" na RED-77. O dono pediu, em 15/10/2026, para fazer
> essa tela numa issue própria, depois da RED-74.
>
> ## O que o design mostra
>
> - O campo com o replay de cada lance (o da RED-74) no alto.
> - Uma faixa de legenda abaixo do campo com o quarto, o relógio, a descida e distância e a descrição
>   do lance.
> - Controles de PLAY / PAUSE, avançar e velocidades, mais uma barra de progresso.
> - Painéis do drive e das estatísticas do jogo (PASSING, RUSHING, TOTAL YARDS, TURNOVERS).
> - A palavra FINAL com o placar no fim do jogo.
>
> ## Pontos a decidir com o dono
>
> - **Replay de todo snap:** no design, cada snap passa no campo, incluindo kickoffs e extra points.
>   Hoje só os destaques passam, e esse item está na RED-77 porque muda o ritmo do jogo.
> - **Faixa de legenda:** a RED-76 também prevê uma; as duas devem virar uma só.
> - **Nomes de jogadores:** a legenda e algumas palavras grandes usam nomes ("HARLAN TO REYES · 18
>   YDS"). O lance ao vivo hoje não manda todos esses nomes.
> - **A tela atual:** se ela some ou se continua como opção.
>
> ## Pronto quando
>
> - Cada ponto acima é decidido com o dono.
> - A tela segue o design e cobre os dois temas e o celular.
> - Cada parte nova tem teste que falha sem ela.

## Clarifications

### Session 2026-10-16 (facts found in the design and the code at main b2bb6d36)

- **The design's page** (`Live Game.dc.html`, shot at 1280 and 390 px), top to bottom:
  - a header with the logo and "LIVE · WEEK 7";
  - a scoreboard bar: each team's abbreviation in a box, its nickname, its timeouts as three marks,
    a ball beside the team with the ball, its score; in the middle the quarter, the clock and the
    down and distance;
  - the field with the replay; under it a caption row: the offense's abbreviation in a chip, the
    play's description, and the controls (◀, PLAY/PAUSE, ▶, FAST SIM, a speed of 1×, 0.5× or
    0.25×); a progress bar under the row;
  - a PLAY-BY-PLAY list, newest first: the clock, the down and distance with the spot, a tag (+9,
    RET 30, INC, TD), the description; the play on the field is lit, and a click replays that play;
  - a drive panel (PLAYS, YARDS, TIME) and a TEAM STATS panel (TOTAL YARDS, PASSING, RUSHING,
    TURNOVERS, each team's number on its side);
  - at the end of the game, FINAL with the score across the field.
- **The design's controls are a demo player's:** ◀ and ▶ step through a scripted set of replays,
  FAST SIM plays them at 1.8×, the speed button slows a replay down, the progress bar is the script's
  progress. The design is dark only, and at 390 px its scoreboard runs past the screen (a score and an
  abbreviation cut off).
- **The current screen** (`liveGameUi/liveGameBroadcast`): a header with "REDZONE BOSS LIVE", a show
  field toggle, a mute toggle (the game has no sound, so it does nothing) and fullscreen; a
  scoreboard; the field; the controls (start, pause and resume, next play, the speeds "fast" and
  "detailed", "Sim to End"); the week's other games; a help footer ("Press ESC…", keyboard
  shortcuts). The play-by-play, the player stats and the tactical decisions live in the pause window
  (ESC). The 4th down decision, the coin toss, the kickoff and the final summary open over the page.
- **Already there since RED-77:** every snap and kick replays on the field; the ball shows who has
  it. The issue's first point is done.
- **Data:** the score, the clock, the down and distance, the timeouts, the possession, both teams'
  totals (total, passing and rushing yards, turnovers) and the play log are on the page today. The
  drive (its plays, yards and time) is not kept: the state resets it on every play. The play's
  description comes from the server and carries the players' last names the engine knows ("Kirk
  completes deep pass for 30 yards TOUCHDOWN!"); the big words' lines use team abbreviations.

### Session 2026-10-16 (the owner's answers)

- Q: The controls step back and forth through plays, and a click on the list replays a play. → A:
  no going back and forth ("não sei se eu gosto esse vai e volta, não faz sentido"): no ◀ and ▶, and
  no replay from the list. The list shows the plays ("eu queria que mostrasse as plays, mas sem a
  opção de ir e voltar"). FAST SIM is today's "Sim to End" ("sim até o end até pode ser").
- Q: The current screen, the caption row, player names. → A: the proposed answers ("para as demais
  pode ser o recomendado"): the new screen replaces the current one; the caption row is built here
  and RED-76 builds on it; the caption uses the server's description.
- Q: A light theme the design doesn't draw. → A: yes ("a tela clara também pode fazer").

### Session 2026-10-16 (the owner's answers at the US1 checkpoint)

- Q: The week's other games keep their old look under the broadcast. → A: the same games, in the
  broadcast's colors and more compact ("faça o recomendado nas duas").
- Q: The N key still runs the next play while paused. → A: it goes too: the game only moves on with
  PLAY.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game reads like a broadcast (Priority: P1)

A coach opens a live game and sees it laid out as the design's broadcast: the scoreboard bar on top,
the field with its replay, the play's caption with the controls right under it, and the game's
progress, on a phone as well as a wide screen, in the light and the dark theme.

**Why this priority**: it is the issue's core, the screen the owner asked for.

**Independent Test**: a game at the 1st and 10 on ATL's 27 in the 4th quarter, 2:35 left, ATL with
the ball, shows "Q4", "2:35" and "1ST & 10" in the scoreboard, ATL's ball marker and timeouts, and
under the field the ATL chip with the last play's description.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** the screen shows, **Then** the scoreboard bar holds both
   teams (abbreviation box, nickname, three timeout marks with the used ones dimmed, score) and, in
   the middle, the quarter, the clock and the down and distance; the team with the ball has the ball
   marker.
2. **Given** a play just ran, **When** its replay plays, **Then** the caption row under the field
   shows the offense's abbreviation chip and the play's description.
3. **Given** the controls, **When** the coach uses them, **Then** they run the real game: play and
   pause, the speeds, the simulation to the end; there is no stepping back or forth (see FR-004).
4. **Given** the game's progress, **When** quarters go by, **Then** the progress bar fills with the
   share of the game's time played.
5. **Given** a phone (390 px wide), **When** the screen shows, **Then** nothing runs past the screen
   and the scoreboard, the field, the caption and the controls stay readable.
6. **Given** the light theme, **When** the screen shows, **Then** every text stays readable, as in
   the dark theme the design draws.

---

### User Story 2 - The game's story on the page (Priority: P2)

Below the field, the coach follows the game without opening a window: the play-by-play list, the
current drive, and both teams' numbers, updated with every play.

**Why this priority**: the design puts them on the page; today they hide in the pause window.

**Independent Test**: after a 9-yard pass on the drive's first play, the list's top row reads the
clock, "1ST & 10 · ATL 27", "+9" and the play's description; the drive panel shows 1 play, 9 yards;
the team stats show both teams' totals.

**Acceptance Scenarios**:

1. **Given** plays have run, **When** the list shows, **Then** they come newest first, each with its
   clock, its down and distance with the spot, a short tag (the gain, INC, a return, TD, FG) and its
   description; the play on the field is lit, a big play's mark is amber.
2. **Given** a drive, **When** a play of it runs, **Then** the drive panel shows its plays, yards and
   time, and starts over when the ball changes hands.
3. **Given** the team stats, **When** a play runs, **Then** total yards, passing, rushing and
   turnovers show for each team on its side.

---

### User Story 3 - The end of the game (Priority: P3)

When the game ends, FINAL with the score crosses the field before the summary opens.

**Why this priority**: it rounds the broadcast off; the game works without it.

**Independent Test**: after the last snap, the field shows FINAL with "ATL 21 – 17 CHI".

**Acceptance Scenarios**:

1. **Given** the game's last snap, **When** its replays end, **Then** FINAL with the final score
   shows on the field, then the final summary opens as it does today.

---

### Edge Cases

- Before kickoff (the coin toss and the kickoff windows): the scoreboard shows 0–0 and Q1 15:00, the
  caption shows no play.
- Overtime: the quarter reads OT; the progress bar is full.
- A 4th down decision: its window opens over the page as today, and the game waits.
- A play the server failed to run: the error banner with its retry shows as today, under the field.
- A long description: it wraps on a phone, never pushing the controls off the screen.
- A finished game opened again: the page shows its final state and FINAL, as today's page does.
- Reduce motion: FINAL and the replays show their last frame at once (RED-74/RED-77).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The live game MUST be laid out as the design's broadcast: header, scoreboard bar, field
  with its replay, caption row with the controls, progress bar, then the play-by-play list, the drive
  panel and the team stats panel.
- **FR-002**: The scoreboard bar MUST show for each team its abbreviation box, nickname, timeouts left
  (three marks), score and, for the team with the ball, a ball marker; in the middle the quarter
  (OT in overtime), the clock and the down and distance.
- **FR-003**: The caption row MUST show the offense's abbreviation chip and the description of the
  play on the field, as the server wrote it.
- **FR-004**: The controls MUST run the real game: PLAY/PAUSE starts, pauses and resumes it; FAST SIM
  simulates the rest of the game (today's "Sim to End"); the speed button cycles the game's speeds and
  names the current one. The design's ◀ and ▶ are left out: the game goes one way.
- **FR-005**: The progress bar MUST show the share of the game's regulation time played.
- **FR-006**: The play-by-play list MUST show the game's plays newest first, each with its clock, down
  and distance with the spot, a short tag and its description; the play on the field MUST be lit. The
  list only shows: a click on it replays nothing.
- **FR-007**: The drive panel MUST show the current drive's plays, yards and time, kept across plays
  and started over at each change of possession.
- **FR-008**: The team stats panel MUST show total yards, passing yards, rushing yards and turnovers
  for both teams.
- **FR-009**: At the end of the game, the field MUST show FINAL with the final score before the final
  summary opens.
- **FR-010**: The screen MUST work at phone width (no horizontal scroll, readable scoreboard) and in
  both themes.
- **FR-011**: What the current screen does and the design doesn't show MUST keep working: the 4th
  down decision, the coin toss and kickoff, the final summary, the error banner, the week's other
  games (in the broadcast's colors, compact), the pause window's details (ESC) and the keyboard
  shortcuts but N, which goes with the design's stepping.
- **FR-012**: Each new part MUST have a test that fails without it.

### Key Entities

- **Drive**: the plays of one possession: how many, the yards gained, the game time they took.
- **Play-by-play row**: one play as the list shows it: clock, down and distance with the spot, tag,
  description, whose play.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Side by side with the design at 1280 px, every block of the design's page is on the
  screen, in its order, with the design's type, colors and spacing in the dark theme.
- **SC-002**: At 390 px, nothing runs past the screen, and the score, the clock and the down and
  distance are readable without zooming.
- **SC-003**: In the light theme, every text on the screen keeps a contrast of at least 4.5:1 against
  its background.
- **SC-004**: Over a whole game, the drive panel's plays and yards match the play-by-play's, and the
  team stats match the final box score.
- **SC-005**: Every control does what its label says, checked in the running game.

## Assumptions

- The new screen replaces the current one; there is no switch back (see the questions below).
- The caption row is the one both RED-78 and RED-76 call for: built here as the Live Game design
  draws it. RED-76 keeps the field in perspective, the caption's tags and the leaders' panels.
- Player names: the caption uses the server's description, which already carries the names the
  engine knows; the big words keep their team lines (RED-74). Names in the words wait for the engine.
- The Kick Cam stays out (RED-80). The header keeps the design's "LIVE · WEEK n".
- The week's other games stay on the page, below the panels, since the design has no place for them.

## Perguntas para o dono

Cada ponto ainda aberto, com a resposta proposta entre parênteses. O primeiro ponto da issue (replay
de todo snap) já está feito pela RED-77. Respondidas em 16/10/2026: 4 e 5 como abaixo; nas demais vale
a resposta proposta, e a tela clara entra.

1. **A tela atual:** a nova substitui a atual ou fica uma opção para trocar? (Substitui; não fica
   opção. O que a atual faz e o design não mostra continua: decisão de 4ª descida, cara ou coroa,
   kickoff, resumo final, banner de erro, jogos da semana, a janela de pausa com ESC e os atalhos.
   Sai o botão de mudo, que não faz nada, e o de esconder o campo.)
2. **Faixa de legenda:** a RED-76 também prevê uma. (Fica aqui, como o design da Live Game desenha:
   o chip do time e a descrição do lance. A RED-76 fica com o campo em perspectiva, as etiquetas da
   faixa e os painéis de líderes, em cima desta mesma faixa.)
3. **Nomes de jogadores:** a legenda e algumas palavras grandes do design usam nomes. (A legenda usa
   a descrição do servidor, que já traz os sobrenomes que o motor conhece; as palavras grandes ficam
   com as linhas por time da RED-74. Nomes nas palavras ficam para quando o motor mandar todos.)
4. **Os controles:** respondido em 16/10/2026: sem ◀ e ▶ (sem ir e voltar); FAST SIM é o "Sim to
   End". Ficam PLAY/PAUSE, o botão de velocidade e a barra com o tempo de jogo já corrido.
5. **Rever um lance da lista:** respondido em 16/10/2026: não entra; a lista só mostra os lances.
6. **Tema claro:** o design é só escuro. (A tela segue o design no escuro e ganha a versão clara com
   as mesmas cores de time e contraste de leitura.)
