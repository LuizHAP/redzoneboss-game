# Feature Specification: Playoffs without your team: simulate the rest or watch the games

**Linear**: RED-94 (https://linear.app/redzonegame/issue/RED-94/simular-o-resto-dos-playoffs-quando-o-time-esta-fora)
and RED-95 (https://linear.app/redzonegame/issue/RED-95/assistir-aos-jogos-dos-outros-times-como-espectador)

**Feature Branch**: `lpansarini/red-94-simular-o-resto-dos-playoffs-quando-o-time-esta-fora`

**Created**: 2026-10-26

**Status**: Draft

**Input**: User description: "RED-94: Simular o resto dos playoffs quando o time está fora", joined
with RED-95 by the owner on 2026-10-26 ("Juntar RED-94 e RED-95": the choice between simulating
the rest and watching is one feature, built together).

## Original Issue

The owner merged the two issues into this one spec on 2026-10-26. Both are copied verbatim.

**RED-94: Simular o resto dos playoffs quando o time está fora**

Team RedzoneGame · project Modo Carreira · milestone Fase 2 · Temporada e carreira · label
Improvement · no priority · created 2026-10-26 · no comments.

> ## Contexto
>
> Com o RED-12, um time que não se classificou ou foi eliminado precisa clicar "Advance" rodada a
> rodada (Wild Card, Divisional, finais de conferência, Super Bowl) sem ter jogo nenhum. Validando
> em produção em 2026-10-26, isso ficou cansativo: são até quatro cliques sem nada para fazer.
>
> ## Escopo
>
> - Quando o time está fora dos playoffs (`missedPlayoffs` ou `eliminated`), o card da semana
>   oferece um botão para simular o resto dos playoffs, além do avanço rodada a rodada.
> - O jogador escolhe entre duas opções: simular o resto (esta issue) ou assistir aos jogos
>   (RED-95). Com a RED-95 pronta, o card mostra as duas lado a lado; antes dela, só a simulação.
> - Um clique joga as rodadas que faltam em sequência pelo mesmo caminho do avanço de hoje
>   (`advanceSeasonWeek`), então rodadas, finishes, campeão e eventos ficam registrados igual.
> - O jogador cai na tela do campeão, com o bracket completo e os placares de cada rodada, e o botão
>   de começar a próxima temporada.
> - Uma falha no meio para na última rodada fechada, sem deixar a temporada inconsistente.
>
> ## Pronto quando
>
> - Um time eliminado no Wild Card chega à tela do campeão com um clique.
> - O resultado (rodadas, finishes, campeão) é o mesmo que avançar rodada a rodada com a mesma seed.
> - O evento de analytics do avanço registra o uso do atalho.

**RED-95: Assistir aos jogos dos outros times, como espectador**

Team RedzoneGame · project Modo Carreira · no milestone · label Feature · no priority · created
2026-10-26 · no comments.

> ## Contexto
>
> Hoje só o jogo do próprio time pode ser acompanhado jogada a jogada; os outros são simulados no
> avanço e aparecem só com o placar. Num playoff sem o time do jogador (ou no Super Bowl), seria bom
> poder assistir ao jogo, sugestão do dono em 2026-10-26.
>
> ## Escopo
>
> - Abrir um jogo de outros times da semana (prioridade: playoffs e Super Bowl) num modo só de
>   leitura da tela de jogo ao vivo.
> - As jogadas aparecem no ritmo do jogo ao vivo, sem chamar jogadas nem decisões táticas;
>   velocidade ajustável e "ir para o fim".
> - O jogo assistido é o mesmo que o avanço registra: assistir não muda o resultado.
> - É a outra opção da escolha da RED-94: com o time fora dos playoffs, o jogador decide entre
>   simular o resto e assistir. Escolher assistir abre o próximo jogo da rodada, e dá para simular o
>   resto a qualquer momento.
>
> ## Pronto quando
>
> - Dá para assistir ao Super Bowl de uma temporada em que o time do jogador não chegou.
> - O placar e o play-by-play assistidos batem com os que ficam registrados.
> - Sair no meio e avançar a semana termina o jogo normalmente.

## Clarifications

### Session 2026-10-26

- Q: Which games can be watched? → A: Only in the playoffs, in the rounds the player's team does not
  play (out, eliminated, or its bye as the 1 seed); regular-season games stay as today.
- Q: What do the round's other games do while one is watched? → A: They play at the same time in
  the background, as during the player's own live game; the player can switch to any of them still
  being played.
- Q: Where is the full bracket after the season? → A: On the HQ once the season is complete, for
  every player, with every round's scores.
- Q: What does watching look like? → A: Like a Brasfoot round: every game of the round together on
  a fast clock, touchdowns easy to follow; one game can be opened on the live broadcast and the
  player goes back to the round from it.
- Q: How long does a round take at the default speed? → A: About two minutes, with a short hold on
  each touchdown.
- Q: Does an opened game keep FAST SIM to jump to its end? → A: No (owner, 2026-10-26): FAST SIM
  belongs to the player's own games, maybe a paid feature later; an opened game keeps play/pause
  and speed, and skipping to the end is the round screen's.
- Q: May the round-by-round advance stop simulating playoff games without the player's team on the
  unseeded instant path, and decide them with the seeded week player instead? → A: Yes (owner,
  "faça a decisão recomendada"); the regular season is unchanged.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Simulate the rest of the playoffs in one click (Priority: P1)

A player whose team missed the playoffs, or was knocked out, sees two choices on the week card:
simulate the rest of the playoffs, or watch the games. Simulating plays every remaining round in
order and lands the player on the season-complete card with the champion and the button to start
the next season.

**Why this priority**: it removes up to four clicks with nothing to do, the complaint that started
RED-94, and it is the exit from watching as well (Story 2).

**Independent Test**: with a career whose team lost in the Wild Card, press "Simulate the rest"
once and check that the HQ shows the season-complete card with the Super Bowl champion and the
start-next-season button, with no further click.

**Acceptance Scenarios**:

1. **Given** the playoffs are set and the team missed them, **When** the player presses "Simulate
   the rest", **Then** the Wild Card, Divisional, conference championships and Super Bowl are played
   and closed in order, and the HQ shows the season-complete card.
2. **Given** the team was eliminated in the Divisional round, **When** the player presses it,
   **Then** only the rounds still to play are played, and the HQ shows the season-complete card.
3. **Given** the team has a game in the current round, **When** the week card shows, **Then**
   neither choice is offered; **Given** it is on its bye as the 1 seed, **Then** only "Watch the
   games" is offered.
4. **Given** the shortcut is running, **When** a round closes, **Then** the card names the round
   being played, and no action can be pressed until it ends.

---

### User Story 2 - Watch the round, Brasfoot style (Priority: P1)

With the team out, the player chooses to watch. A round screen opens with every game of the round
side by side, like a Brasfoot round: each game's teams, score, quarter and clock, and who has the
ball, all running at once on a fast clock (a whole round takes about two minutes at the default
speed). Every touchdown and field goal pops up as it happens, with the team, the time and who
scored, and the round pauses on it for a moment so the player can follow it. The player can change
the speed, skip to the end of the round, or simulate the rest at any moment.

**Why this priority**: it is RED-95's whole value, shaped by the owner as Brasfoot's round screen
(2026-10-26): follow the touchdowns easily, faster than a live game.

**Independent Test**: with the team out of the playoffs and the Super Bowl as the current round,
choose "Watch the games", follow it to the final on the round screen and check that the final score
and every scoring play shown match the ones saved for that game.

**Acceptance Scenarios**:

1. **Given** the team is out and a round is about to be played, **When** the player chooses "Watch
   the games", **Then** the round screen opens with every game of the round at kickoff, and their
   clocks run together.
2. **Given** the round is running at the default speed, **When** no one pauses it, **Then** the
   whole round reaches its finals in about two minutes, overtime aside.
3. **Given** a game scores, **When** the round screen shows it, **Then** the score changes, the
   scoring play appears in the round's feed with the team, quarter, clock and description, and the
   round holds briefly before going on.
4. **Given** the round screen, **When** the player changes the speed or skips to the end, **Then**
   the clock runs faster or slower, or every game jumps to its final, with the same finals either
   way.
5. **Given** the round ended, **When** the player sees the finals, **Then** the screen offers to
   watch the next round (when the season goes on and the team is not in it), to simulate the rest,
   or to go back to the HQ.
6. **Given** a watched round, **When** the season is checked afterwards, **Then** every game's saved
   score, play-by-play and stats are exactly what the round screen showed.

---

### User Story 3 - Open one game of the round (Priority: P2)

From the round screen, the player opens one game and follows it on the live game broadcast they
know (field, scoreboard, play-by-play), read-only: no play calls, no tactical decisions, no coin
toss. The rest of the round moves along with it. The player can go back to the round screen at any
moment, and finds every game where it now is.

**Why this priority**: the owner kept the single-game broadcast as a way in from the round
(2026-10-26); it matters for the Super Bowl or a close game, less for every game.

**Independent Test**: during a watched Wild Card round, open one game at halftime, follow it a
quarter, go back to the round: the other games moved on with it, and the opened game's play-by-play
holds every play from kickoff.

**Acceptance Scenarios**:

1. **Given** the round screen, **When** the player opens a game still being played, **Then** its
   broadcast opens where the game is, with the plays so far in its play-by-play.
2. **Given** an opened game, **When** it plays, **Then** the screen offers no play call, no
   4th-down or other tactical decision, no coin toss choice and no FAST SIM, and keeps play/pause,
   speed, simulate the rest and back to the round.
3. **Given** an opened game, **When** the player goes back to the round, **Then** every game of the
   round shows where it now is, and the round runs on from there.

---

### User Story 4 - Leave mid-round without breaking the season (Priority: P2)

The player can leave the round screen or an opened game half-way, go back to the HQ, and advance or
simulate the rest; every game ends as it would have, and the season moves on normally.

**Why this priority**: RED-95 asks for it explicitly, and the live game is where the season has
broken before (a reopened finished game counted twice, RED-71).

**Independent Test**: leave a watched Wild Card round at halftime, press "Simulate the rest" on the
HQ, and check that the season ends with every game of that round at the result it was heading to.

**Acceptance Scenarios**:

1. **Given** the player left a watched round mid-way, **When** they advance or simulate the rest,
   **Then** every game ends with the result it was going to have, counted once.
2. **Given** a round is half-watched, **When** the player opens it again, **Then** it continues from
   where it was, without starting over and without changing any result.
3. **Given** a watched round has ended, **When** the player reopens it or one of its games, **Then**
   the finals show and nothing is counted again.

---

### User Story 5 - Same season whatever the path (Priority: P1)

Whether the player simulates the rest, watches some games, watches all of them, or advances round by
round, the season left behind is the same: the same games, scores, finishes, champion and season
events.

**Why this priority**: a path that produced a different or partial season would corrupt the career's
history, the honors and the next season's start.

**Independent Test**: on copies of the same career at the same point, finish the playoffs once round
by round, once with "Simulate the rest", and once watching the Super Bowl; compare every playoff
game's teams and score, every team's finish and the champion.

**Acceptance Scenarios**:

1. **Given** identical careers whose team lost in the Wild Card, **When** they finish the playoffs
   by different paths, **Then** all end with the same playoff games and scores, the same finish for
   every team and the same champion.
2. **Given** any of those paths, **When** the player starts the next season, **Then** it starts
   exactly as after advancing round by round.

---

### User Story 6 - A failure leaves a usable season (Priority: P2)

If something fails while rounds are being simulated, the shortcut stops at the last round it closed.
The season stays consistent there, the card says the playoffs did not finish advancing, and the
player can try again, watch, or advance round by round.

**Why this priority**: rare, but a half-advanced season with no way forward would strand the career.

**Independent Test**: make the advance of the conference championships fail, press "Simulate the
rest", and check that the Divisional round is closed, the season sits at the conference
championships, the card shows the failure with a retry, and the retry finishes the season.

**Acceptance Scenarios**:

1. **Given** the advance of a round fails, **When** the shortcut stops, **Then** every earlier round
   stays closed and the season sits at the failed round, as if advanced round by round up to there.
2. **Given** the shortcut stopped on a failure, **When** the player presses "Try again", **Then** it
   continues from that round and ends on the season-complete card.

### Edge Cases

- The player presses "Simulate the rest" twice, or in two tabs: no round is closed twice and the
  season ends once.
- A round's games are still being played when the shortcut reaches it: it waits for them as the
  round-by-round advance does, instead of failing.
- The team is eliminated in the conference championship: only the Super Bowl is left, for both
  choices.
- The player leaves the HQ while the shortcut runs: the rounds already closed stay closed; on
  return the card shows the season where it is.
- A watched game goes to overtime: the round screen keeps it running after the others reach their
  finals.
- Two tabs watch the same round: both show the same games; the round only moves forward.
- The player opens a watched round's or game's address after the season moved on: the finals are
  shown, read-only.
- The season is already complete: the card shows the season-complete view and no choice.

## Requirements _(mandatory)_

### Functional Requirements

**The choice**

- **FR-001**: When the player's team is out of the playoffs (missed them, or eliminated) and the
  current playoff round is still to be played, the week card MUST offer two actions side by side:
  "Simulate the rest" and "Watch the games". The round-by-round advance stays available.
- **FR-002**: Watching MUST be offered only in the playoffs, in a round the player's team does not
  play: out of the playoffs, eliminated, or on its bye as the 1 seed. During that bye only "Watch
  the games" is offered, since the team is still alive; "Simulate the rest" is not. Other teams'
  regular-season games stay as today, not watchable.
- **FR-002a**: Neither action MUST be offered while the team has a playoff game to play in the
  current round, before the playoffs are set, or after the season is complete.

**Simulate the rest**

- **FR-003**: One press MUST play and close every remaining playoff round in order, each through
  the same advance the round-by-round button uses, until the Super Bowl closes the season.
- **FR-004**: While it runs, the card MUST name the round being played, and every action MUST be
  disabled.
- **FR-005**: When the Super Bowl closes, the HQ MUST show the season-complete card (champion, the
  Super Bowl score, the team's season and the start-next-season button).
- **FR-006**: Once the season is complete, the HQ MUST show the full playoff bracket with every
  round's matchups and scores, for every player whichever path finished the playoffs.
- **FR-007**: A failure while advancing a round MUST stop the shortcut at the last round it closed,
  leave the season consistent there, and show the failure with a retry that continues from there.

**Watch the games**

- **FR-008**: "Watch the games" MUST open the round screen: every game of the current round with
  teams, score, quarter, clock and possession, running together on one round clock.
- **FR-008a**: At the default speed a whole round MUST take about two minutes of real time,
  overtime aside. The player MUST be able to change the speed and skip to the end of the round.
- **FR-009**: Every touchdown and field goal MUST appear as it happens, in the round's feed with
  team, quarter, clock and the play's description, highlighted on its game; the round MUST hold
  briefly on a touchdown before going on.
- **FR-010**: The player MUST be able to open any game of the round still being played on the live
  game broadcast, read-only (no play call, tactical decision or coin toss choice), joining it where
  it is, with its play-by-play so far; and go back to the round screen, where every game shows where
  it now is.
- **FR-011**: When the round ends, the screen MUST offer: watch the next round (when the season goes
  on and the player's team does not play in it), simulate the rest, or go back to the HQ.
- **FR-012**: "Simulate the rest" MUST stay reachable from the round screen and from an opened game,
  when the week card would offer it.
- **FR-013**: The score, play-by-play and stats saved for every watched game MUST be exactly what the
  round screen and the broadcast showed.
- **FR-014**: Leaving a round or an opened game mid-way, then advancing or simulating, MUST end every
  game with the result it was going to have, counted once. Reopening MUST continue or show the
  finals, never restart a game or count it again.

**Both paths**

- **FR-015**: The season left behind (playoff games and scores, every team's finish, champion,
  season events) MUST be the same whichever path finishes the playoffs: round by round, the
  shortcut, or watching any number of games.
- **FR-016**: Advancing round by round and the player's own live games MUST keep working as today.
- **FR-017**: The analytics MUST tell apart a round closed by the shortcut, by a watch and round by
  round, and MUST record each watched round and each game opened from it.

### Key Entities

- **Week card**: the HQ card for the current week. It gains the two choices when the team is out.
- **Playoff bracket**: the 14 seeds and every round's matchups and scores, shown on the HQ once the
  season is complete.
- **Playoff round**: one playoff week (Wild Card, Divisional, conference championships, Super Bowl).
- **Round screen**: every game of a playoff round the team does not play, on one fast clock, with a
  feed of scoring plays.
- **Watched game**: a playoff game of two other teams. Its plays are decided by the engine before
  they are shown, as the week's other games are today, so the round screen and the broadcast only
  reveal them.

## Measurement _(mandatory)_

- **Events**: `week_advanced` (server) gains a property telling a shortcut advance, a watch's
  advance and a round-by-round one apart, and one saying whether the player's team was out of the
  playoffs. Two new server events: one when a watch opens (the round
  screen, or one game from it), with the round and whether it joined at kickoff, mid-way or at the
  end; one when a watch reaches the end (of the round, or of the opened game), saying whether it was
  watched or skipped to the end (a watch opened and never ended was left). `playoffs_started` and
  `season_completed` stay as they are, sent once by the advance that triggers them.
- **Features**: a `feature_used` entry for the "Watch the games" choice and one for "Simulate the
  rest" on the week card.
- **Dashboards**: the engagement dashboard gains a chart of how players out of the playoffs finish
  them (shortcut, round by round, watching), a chart of watches by round and view, and how watches
  end.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player eliminated in the Wild Card reaches the season-complete card with one click,
  where it took four.
- **SC-002**: A player whose team did not reach the Super Bowl can watch it from kickoff to final,
  on the round screen or opened on its own.
- **SC-002a**: At the default speed, a round without overtime goes from kickoff to its finals in 90
  to 150 seconds.
- **SC-003**: For the same starting season, every path produces the same champion, the same finish
  for all 32 teams and the same score in every playoff game.
- **SC-004**: Every watched game's saved score and play-by-play match what was shown, in 100% of
  checked games.
- **SC-005**: After a failure in any round, or leaving a watched game, the season can always be
  finished with no manual repair.
- **SC-006**: The owner can see how many players out of the playoffs simulate, watch, or advance
  round by round.

## Assumptions

- The labels are "Simulate the rest" and "Watch the games", in English like the rest of the game.
- The shortcut runs while the player stays on the HQ, one round after another, like pressing the
  advance repeatedly; it is not a background job that survives closing the page. Leaving mid-way
  keeps the rounds already closed.
- "The same seed" means the same saved season state: neither path makes random choices of its own.
- An opened game reuses the live game broadcast; only the controls that make the player call plays
  or decide are absent.
- "Possession" on the round screen is the team with the ball after the last play shown; no field
  graphic per game on the round screen.
- No change to the regular season's flow, nor to how the player's own games are played.
