# Feature Specification: A Finished Game's Box Score Counts First Downs, Third Downs, Time of Possession and Possessions

**Linear**: RED-72 (https://linear.app/redzonegame/issue/RED-72/box-score-de-jogo-terminado-guarda-0-em-first-downs-posses-3a-descida)

**Feature Branch**: `lpansarini/red-72-box-score-de-jogo-terminado-guarda-0-em-first-downs-posses-3`

**Created**: 2026-10-15

**Status**: Clarified

**Input**: User description: "Linear RED-72, started on 2026-10-15 after the video issues RED-63..70
merged (RED-70 as 2b8f19f, PR #34). The owner said 'ok, pode continuar'. A finished game's box
score keeps 0 in first downs, possessions, third downs and time of possession."

## Original Issue

**RED-72: Box score de jogo terminado guarda 0 em first downs, posses, 3ª descida e tempo de posse**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-14 · no comments · related to RED-71 and RED-65.

> ## Contexto
>
> O box score de cada jogo (`team_game_stats`) sai das jogadas salvas, no fim do jogo, por
> `computeTeamGameStatsFromPlays` (`packages/backend/src/services/stats/teamGameStatsCalculator.ts`).
> First downs, 3ª descida (tentativas e conversões), tempo de posse e posses ficam de propósito no
> valor padrão (0 e `00:00`). O comentário da função diz que o log de jogadas não dá para derivar
> esses números com segurança.
>
> Visto em 14/10/2026 na checagem do RED-71 (CLE x GB, semana 3, local). Ao reabrir o jogo
> terminado, o "Game Final" mostra o box score guardado: jardas, turnovers, punts e field goals
> certos, mas "Possessions: 0" e "First Downs 0 - 0" para os dois times. Depois do RED-65, o resumo
> do "Sim to End" também vai ler esse box score, então o mesmo 0 aparece ali.
>
> O jogo ao vivo e os jogos de fundo já contam esses números na memória (`trackTeamStats` e
> `recordPossession`, em `services/backgroundGameSimulation/teamStatsTracker.ts`): first downs, 3ª
> descida, tempo de posse e posses. Essa contagem se perde quando o jogo termina.
>
> ## O que pode ser feito
>
> - Guardar no box score a contagem do worker no fim do jogo (`finalizeGame`), para os campos que as
>   jogadas não dão. Fica com o mesmo número que a tela usou durante o jogo, mas some se o backend
>   reiniciar no meio da partida.
> - Ou derivar das jogadas: first down quando a próxima jogada do mesmo time é 1ª descida, posse
>   quando o time com a bola muda. Funciona depois de um restart, mas precisa tratar penalidade,
>   turnover e as jogadas que vêm depois de um placar (try e kickoff).
>
> ## Pronto quando
>
> - O box score de um jogo terminado tem first downs, posses, 3ª descida e tempo de posse que batem
>   com o jogo.
> - O "Game Final" de um jogo reaberto e o do "Sim to End" mostram esses números.
> - Teste que falha com os 0 de hoje.

## Clarifications

### Session 2026-10-15 (facts found, and the owner's answers)

Facts found in the code and the local database (main at 2b8f19f):

- **Two writers of the box score.**
  - Games played snap by snap (the coach's live game, its "Sim to End", and the week's background
    games) are closed by one finalization step, which builds the box score from the saved plays.
    It leaves first downs, third downs, time of possession and possessions at 0 and "00:00".
  - Games simulated all at once by the older instant engine store those numbers from that engine's
    own count. Locally, 15 games of week 3 went that way (e.g. ATL x CHI: 18 and 19 first downs,
    10 and 9 possessions, 29:01 and 31:28), but they keep only their scoring plays.
  - Locally, 98 of the 128 stored team box scores have 0 first downs: all of weeks 1, 2 and 4 and
    the snap-by-snap games of week 3.
- **The game counts these numbers while it runs**, in memory, after each snap: a first down when a
  run or pass gains the distance (a fumble doesn't count); a third-down attempt for each run or pass
  on 3rd down, converted when it gains the distance; the clock each play takes, for the team with the
  ball; a possession each time a team gets the ball. No screen shows this count: during a live game
  the screen keeps its own in the browser. It is lost when the game ends, and after a backend
  restart.
- **Each saved play keeps** the down, the distance, the yard line, the team with the ball and the
  game clock as they were before the snap, in order. That is what the in-memory count reads too.
- **The end-of-game screens show first downs and possessions** from the stored box score (the "Game
  Final" of a reopened game and the "Sim to End" summary). They have no line for third downs or time
  of possession; those stay in the stored box score.
- **Found while building it (2026-10-15)**: the in-memory count adds a play's whole runoff to the
  time of possession even when the clock stops first, at 0:00 or at the two-minute warning (a snap at
  2:32 counted 42 s while the clock stopped at 2:00). The saved plays give the clock that ran.

The owner took the proposed answers on 2026-10-15 ("faz o recomendado para todos"):

- Q: Where do the numbers come from? → A: from the saved plays, at the end of the game, with the
  same rules the game uses while it runs. It works after a backend restart and on every path that
  closes a game, and it keeps the whole box score on one source. A check plays whole games and
  compares the saved box score with the in-memory count. Not chosen: saving the in-memory count at
  the end, which is lost when the backend restarts mid-game and when the week is closed without the
  game's worker.
- Q: Which rules? → A: the game's own: a first down only by a run or pass that gains the distance
  (not by penalty); a third down is a run or pass on 3rd down; a possession each time the game gives
  one. Time of possession is the clock that ran during the team's snaps, so it never counts past a
  stopped clock.
- Q: Games already finished? → A: only games finished from now on. The ones stored with 0 keep it;
  recomputing them is a separate job. Not chosen here: a one-off recompute of stored games from their
  plays.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A finished game's box score has the real numbers (Priority: P1)

A coach finishes a game, played live, simulated to the end, or played in the background, and its box
score keeps first downs, third downs (attempts and conversions), time of possession and possessions
for both teams, matching the game.

**Why this priority**: it is what the issue reports. These are four of the box score's main lines,
and today they read 0 for every game played snap by snap.

**Independent Test**: play a whole game snap by snap, finish it, and compare its stored box score with
the count the game kept while it ran: the four numbers are equal for both teams, and not 0.

**Acceptance Scenarios**:

1. **Given** a game played snap by snap to the end, **When** it is finished, **Then** its stored box
   score has, for each team, the first downs, third-down attempts and conversions, time of possession
   and possessions the game counted while it ran.
2. **Given** a game whose backend restarted mid-game, **When** it is finished, **Then** the four
   numbers still come from all of its saved plays.
3. **Given** a drive with a penalty, a turnover, a score, the try and the kickoff after it, **When**
   the box score is built, **Then** none of them adds a first down or a third-down attempt the game
   didn't count, and the possessions change hands as the game counted them.

---

### User Story 2 - The end-of-game screens show them (Priority: P2)

The "Game Final" of a reopened finished game and the summary after "Sim to End" show the first downs
and possessions from the stored box score.

**Why this priority**: the issue's second done-when. Both screens read the stored box score, so they
follow from US1; this story checks them.

**Independent Test**: finish a game with "Sim to End": its summary shows first downs and possessions
other than 0, and the same numbers as the stored box score.

**Acceptance Scenarios**:

1. **Given** a game finished with "Sim to End", **When** its summary shows, **Then** first downs and
   possessions are the stored box score's, not 0.
2. **Given** a finished game reopened, **When** its "Game Final" shows, **Then** it reads the same
   numbers.

### Edge Cases

- A penalty: no first down, no third-down attempt, no time of possession (as the game counts it).
- A fumble that gains the distance: no first down.
- A turnover, a punt, a turnover on downs: the ball changes hands, a new possession for the other team.
- A score, the try (extra point or two-point) and the kickoff after it: the try belongs to the scoring
  team's possession; the receiving team's possession starts after the kickoff.
- An onside kick recovered by the kicking team, and a kickoff returned for a touchdown: possessions as
  the game counts them.
- The end of a quarter and the two-minute warning: time of possession never counts past the clock.
- A game that ends in overtime on a snap: that snap's runoff isn't saved, so it adds no time of
  possession (a few seconds, in overtime games only).
- A game with no saved plays: the box score stays as today.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A game finished after being played snap by snap MUST store, for each team, its first
  downs, third-down attempts and conversions, time of possession and possessions.
- **FR-002**: The numbers MUST come from the game's saved plays, with the rules the game uses on each
  snap; time of possession MUST be the clock that ran.
- **FR-003**: The numbers MUST be the same after a backend restart mid-game.
- **FR-004**: The "Game Final" of a reopened game and the "Sim to End" summary MUST show the stored
  first downs and possessions.
- **FR-005**: A test MUST fail with today's zeros; a check MUST compare the stored box score with the
  game's own count over whole games.
- **FR-006**: Games simulated all at once by the instant engine, and box scores already stored, MUST
  stay as they are.

### Key Entities

- **Team box score**: one per team per game: yards, touchdowns, field goals, turnovers, penalties,
  and now first downs, third downs, time of possession and possessions.
- **Saved play**: one snap, in order, with the down, distance, yard line, team with the ball and clock
  before the snap, the play type, the result and the yards.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For every whole game the check plays, the stored first downs, third-down attempts and
  conversions and possessions equal the game's own count for both teams, and the time of possession
  is never more than the clock that ran.
- **SC-002**: 0 games finished snap by snap from now on store 0 first downs for both teams.
- **SC-003**: The end-of-game screens show the same first downs and possessions as the stored box
  score.

## Assumptions

- The game's counting rules during play are the reference; changing them (e.g. first downs by
  penalty, as the NFL counts) is a separate decision.
- Out of scope: the instant engine's box score, recomputing box scores already stored, the player
  stats, and the look of the end-of-game screens.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 15/10/2026: vale a resposta
proposta nas três.

1. **De onde vêm os números:** tirar das jogadas salvas no fim do jogo, com as mesmas regras que o
   jogo usa durante a partida (funciona depois de reiniciar o backend e em todo caminho que fecha um
   jogo), ou guardar a contagem que o jogo tem na memória no fim (some se o backend reiniciar no meio
   ou se a semana fechar sem o jogo na memória)? (Das jogadas salvas, com um teste que joga partidas
   inteiras e compara com a contagem da memória.)
2. **Regras:** first down só por corrida ou passe que ganha a distância, como o jogo conta hoje
   durante a partida (sem first down por penalidade)? (Sim, as regras do jogo, para o box score bater
   com o que a tela mostrou.)
3. **Jogos já terminados:** só os jogos que terminarem daqui para frente, e os que já estão com 0
   ficam assim? (Sim; recalcular os antigos fica para outra issue.)
