# Feature Specification: The Live Game Only Stops When the Player Stops It

**Linear**: RED-86 (https://linear.app/redzonegame/issue/RED-86/jogo-ao-vivo-pausa-sozinho-e-selo-de-turnover-on-downs-com-o-time)

**Feature Branch**: `lpansarini/red-86-jogo-ao-vivo-pausa-sozinho-e-selo-de-turnover-on-downs-com-o`

**Created**: 2026-10-22

**Status**: Draft

**Input**: User description: "Linear RED-86, filed on 2026-10-22 from the owner's first production
game after the RED-85 deploy: the game paused by itself, the turnover-on-downs badge named the
wrong team, and a quarter ended without its kickoff."

## Original Issue

**RED-86: Jogo ao vivo pausa sozinho e selo de turnover on downs com o time errado**

Team RedzoneGame · no project · no milestone · label Bug · priority High · created 2026-10-22 ·
no comments.

> ## Contexto
>
> Primeira partida em produção depois do deploy do RED-85 (2026-10-22, jogo
> `4352fd89-7534-46b8-bcd1-49019695dc14`, GB x IND, velocidade fast). O servidor respondeu todos
> os snaps com `ok` (p50 119 ms) e salvou as jogadas em ordem, mas a tela se comportou de um jeito
> confuso.
>
> ## Problemas
>
> 1. **Pausa sozinha.** No Q3 14:16, IND 1st & 10 na 46, o jogo parou com o botão Play habilitado
>    e sem mensagem de erro, sem o jogador pausar. Aconteceu duas jogadas depois do intervalo. O
>    intervalo chegou de forma incomum: o field goal do IND com 0:05 no Q2 e o kickoff do Q3 vieram
>    na mesma resposta. Depois disso o navegador pediu de novo snaps que o servidor já tinha jogado
>    (20:22:05 e 20:24:42 UTC, sem jogada nova salva).
> 2. **Selo do turnover on downs.** No Q1 12:05 o GB foi para a 4ª descida (4th & 2 na 80) e não
>    converteu. O destaque mostrou "IND · TURNOVER ON DOWNS", que se lê como se o IND tivesse
>    perdido a bola. Em `fieldHighlights.ts` todo turnover sem pontos é creditado ao time que fica
>    com a bola. Isso serve para interceptação e fumble, mas no turnover on downs o selo deve ser
>    do time que atacava.
> 3. **Kickoff perdido no fim do Q2.** Depois do field goal com 0:05 no Q2, o kickoff não aconteceu
>    no Q2: o jogo foi direto para o kickoff do Q3.
>
> ## Pronto quando
>
> - O jogo ao vivo só pausa quando o jogador pausa, numa decisão de 4ª descida ou num erro com
>   mensagem. Vale também na virada de quarto e no intervalo.
> - O turnover on downs mostra o time que atacava.
> - Um placar que termina o quarto com tempo sobrando ainda tem o kickoff no mesmo quarto.
> - Cada correção com um teste que falha sem ela.

### What production showed (2026-10-22, read from the function logs and the saved plays)

- 20:21:56 UTC: IND's 45-yard field goal at Q2 0:05 and GB's kickoff stamped Q3 15:00 were saved
  in one transaction (plays 3965 and 3966). No kickoff was played in Q2.
- 20:21:58: IND 11-yard pass, Q3 14:54 (play 3985). The screen then showed Q3 14:16, IND 1st & 10
  at the 46, with Play enabled and no message.
- 20:22:05 and 20:24:42: two snap requests answered `ok` with no new saved play; the next saved
  play (4005) is stamped 20:23:02.
- Q1 12:05: GB's 4th & 2 draw lost a yard (play 2768); the badge read "IND · TURNOVER ON DOWNS".

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game keeps going until the player stops it (Priority: P1)

A player watches a live game at any speed. Plays keep coming, through every quarter break and
halftime, until the player pauses, a 4th-down decision is the player's to make, the game ends, or a
play fails with a message on screen.

**Why this priority**: A game that stops by itself, with nothing on screen to say why, looks broken
to a new player. It is the first thing a launch audience would hit.

**Independent Test**: Play a whole live game at fast without touching it, with a score that ends
the first half and a computer-called snap asked ahead during the half's last replay, and check that
it never stops before the end except at the player's own 4th downs.

**Acceptance Scenarios**:

1. **Given** a live game at fast, **When** a score with seconds left ends the half and the second
   half's kickoff follows, **Then** the plays go on into the third quarter without the player
   pressing Play.
2. **Given** the next snap was asked for ahead during a replay, **When** that snap's answer
   arrives, **Then** the screen shows that play next and asks the server for the one after it,
   never for a snap the server has already played.
3. **Given** the game stopped for any reason other than the player, a 4th-down decision or the end,
   **When** it stops, **Then** a message says why and offers to go on.

---

### User Story 2 - A turnover on downs names the team that lost the ball (Priority: P2)

When an offense fails on 4th down, the play's badge names that offense, as a broadcast does.

**Why this priority**: The wrong team on the badge made the owner think the plays were out of
order. It is cheap to fix and removes the confusion.

**Independent Test**: Run a 4th down that falls short and check the badge's team.

**Acceptance Scenarios**:

1. **Given** GB fails on 4th down and IND takes over, **When** the highlight shows, **Then** it
   reads GB with "TURNOVER ON DOWNS".
2. **Given** IND intercepts a GB pass, **When** the highlight shows, **Then** it still reads IND
   with the interception, as today.

---

### User Story 3 - The half ends with the clock, not with a lost kickoff (Priority: P3)

Checked and found right (2026-10-22): IND's field goal snapped at Q2 0:05 and, like every field goal
in the game (Q2 4:01 → kickoff at 3:56), took 5 seconds, so it ran the half out. By the NFL's rules
no kickoff follows a score that ends the half; the kickoff stamped Q3 15:00 is the second half's
opening kickoff, by GB, the team that received the first. Nothing changes here.

### Edge Cases

- The player pauses while a snap asked ahead is still on its way: on Play, that snap shows next,
  once, and the game goes on from it.
- The player changes speed or runs Sim to End while a snap asked ahead is on its way: no snap is
  asked twice and none is skipped.
- A turnover on downs on the player's own team and on the computer's team: both name the offense.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The live game MUST NOT stop without the player's action except for the player's own
  4th-down decision, the end of the game, or a failed play shown with a message.
- **FR-002**: The live game MUST keep going across quarter breaks and halftime, including a half
  whose last play's answer carries the next quarter's opening kickoff.
- **FR-003**: Every snap the screen asks for MUST be the next one the server has to play; a snap
  already played is never asked again in normal play.
- **FR-004**: A snap asked for ahead MUST be shown exactly once, in order, whether the game was
  paused, sped up or slowed down in between.
- **FR-005**: A turnover-on-downs highlight MUST name the team that was on offense.
- **FR-006**: Interception, fumble and score highlights MUST keep naming the team they name today.
- **FR-007**: When the game stops on a failed play, its reason MUST show where the player looks
  during the game, above the field and its controls.
- **FR-008**: The check that the game is open, made before every game request, MUST answer within
  2 seconds and MUST NOT close a game it has already read as open because a later read failed.
- **FR-009**: Each fix MUST be covered by a test that fails without it.

### Key Entities

- **Live play**: one snap the server played, with its quarter, clock, down, distance, offense and
  the follow-up plays (try, kickoff) it brings.
- **Snap asked ahead**: the next computer-called snap requested while the previous play replays,
  shown when that replay ends.
- **Highlight badge**: the label and team shown on the field for a notable play.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In 10 whole live games at fast played without touching the controls (with the
  player's 4th downs answered), the game stops 0 times outside 4th-down decisions and the end.
- **SC-002**: In those games, 0 snap requests ask for a snap the server already played.
- **SC-003**: 100% of turnovers on downs in those games name the offense.
- **SC-004**: No game request waits more than 2 seconds on the check that the game is open.
- **SC-005**: The owner plays a production game through halftime at fast without the game stopping
  by itself.

## What the investigation found (2026-10-22)

- **Why the game stopped.** The snap request that played Q3 14:16 reached Vercel at 20:22:05 but
  its play was saved at 20:23:02, 57 s later, while the action itself took 218 ms (18 queries, a
  new play; a snap answered again takes 11). Before the action, every `/play` request goes through
  the proxy, which reads the `game` flag from Supabase's REST API with no time limit. The browser
  gave up after 15 s, paused and showed "Try again" under the field, off a laptop's screen; the
  player saw a paused game with Play enabled. The requests of 20:24:42 and 20:25:36 were the
  player's Play asking that snap again (11 queries each). The engine itself goes through the 4th
  down and the half without stopping (test `useGameEngineHalftime.test.ts`).
- **"Not linear".** The play order on the server was right. What looked out of order was the
  turnover-on-downs badge naming IND during GB's drive, and the stop.
- **The lost kickoff** was not lost: see User Story 3.

## Assumptions

- The owner's decision (2026-10-22): the turnover-on-downs badge names the offense.
- "Stops" means the screen waits with Play enabled; a 4th-down prompt is not a stop.
- A flag read that fails keeps the last answer read; a game never read open stays closed, as
  before. The owner turning the flag off still closes the game within 15 s of a successful read.
- The week's other games and Sim to End keep their behaviour from RED-85; only their interaction
  with a snap asked ahead is in scope.
- Requests made by the menu's link prefetch after the game (owner's screenshot, 2026-10-22) are
  Next's segment prefetch, not a refresh, and stay out of scope.
