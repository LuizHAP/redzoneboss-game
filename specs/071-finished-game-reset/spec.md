# Feature Specification: A Finished Game Stays Finished, and a Reset Game Starts Clean

**Linear**: RED-71 (https://linear.app/redzonegame/issue/RED-71/reabrir-um-jogo-ao-vivo-terminado-conta-o-resultado-duas-vezes-e-trava)

**Feature Branch**: `lpansarini/red-71-reabrir-um-jogo-ao-vivo-terminado-conta-o-resultado-duas`

**Created**: 2026-10-13

**Status**: Clarified

**Input**: User description: "Linear RED-71, started with /start-issue on 2026-10-13 right after
RED-64 merged (PR #27, 96e3d49). Filed the same day, with the owner's yes, after the RED-64 check
in the running game hit it. The owner said 'feito, pode continuar agora' to the recommendation of
taking it before RED-65."

## Original Issue

**RED-71: Reabrir um jogo ao vivo terminado conta o resultado duas vezes e trava a partida até o
backend reiniciar**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority High · created
2026-10-13 · no comments · related to RED-36, RED-49 and RED-64.

> ## Contexto
>
> Ao abrir a tela de um jogo `in_progress` ou `completed`, `loadGameInitialization`
> (`packages/website/game/lib/gamePlay/engineActions.ts:110-116`) chama
> `POST /api/schedule/game/:id/reset`. O reset (`resetGame`,
> `packages/backend/src/controllers/scheduleController/scheduleController.ts:1752`) volta o jogo
> para `scheduled` 0 x 0 e apaga `plays` e `team_game_stats`. Só isso.
>
> Visto em 13/10/2026 no banco local, durante a validação do RED-64: CLE x GB, semana 3, jogado até
> o Final e a página recarregada.
>
> ### 1. O resultado continua contado
>
> O fim do jogo (`finalizeGame`, `packages/backend/src/services/gameFinalization/gameFinalization.ts`)
> já somou o placar em `team_stats` (vitórias, derrotas, pontos) e as estatísticas em
> `player_stats`, que guarda só os totais da temporada, sem linha por jogo. O reset não desfaz nada
> disso.
>
> Banco local depois do reset:
>
> - CLE e GB têm 3 jogos na classificação e só 2 jogos `completed`.
> - O CLE ganhou uma vitória (17 x 7) de um jogo que não existe mais.
> - 18 jogadores do CLE e 17 do GB estão com `games_played = 3`.
>
> Jogar a partida de novo soma o segundo resultado por cima do primeiro.
>
> ### 2. A partida trava até o backend reiniciar
>
> O estado do jogo ao vivo fica na memória do backend (`LiveGameService`,
> `packages/backend/src/services/backgroundGameSimulation/liveGameService.ts`), e o reset não o
> limpa. O worker continua `isCompleted` e com o kickoff já dado:
>
> - `POST /kickoff` responde 409 `Game has already kicked off`
>   (`backgroundGameSimulationFacade.ts:750`).
> - O cliente então sorteia um kickoff local (`useGameEngine.ts:459-466`).
> - Cada `POST /play` responde 400 `Game is already completed`
>   (`backgroundGameSimulationFacade.ts:492-494`).
> - A tela vai direto para "Game Final", e o jogo só volta a funcionar depois de reiniciar o
>   backend.
>
> Num jogo `in_progress` com o worker ainda na memória (sair do jogo e voltar pelo Resume), a
> leitura do código indica outro sintoma, que não foi reproduzido. O banco volta a 0 x 0 sem
> jogadas, mas o servidor continua a partida antiga de onde parou. Placar e play-by-play deixam de
> bater.
>
> ### Relação com o RED-36
>
> O RED-36 troca o reset pela retomada de um jogo `in_progress`. Ele não cobre o jogo `completed`
> nem o estado que fica na memória depois do reset.
>
> ## O que pode ser feito
>
> Proposta:
>
> - **Um jogo terminado é final.** O servidor recusa o reset de um jogo `completed` (409). A tela de
>   um jogo `completed` mostra o resultado, ou volta para a Central, em vez de recomeçar. Isso fecha
>   a contagem dupla sem precisar desfazer `team_stats` e `player_stats`. Desfazer `player_stats`
>   hoje nem é possível, porque não há linha por jogo.
> - **O reset limpa a memória.** `resetGame` remove o jogo do `LiveGameService` (`cleanup(gameId)`,
>   pelo facade), e o próximo kickoff cria um worker novo a partir do banco. Até o RED-36 chegar,
>   isso deixa coerente o reset de um jogo `in_progress`.
> - **Testes de integração no PGlite**, cada um falhando no código de hoje:
>   - terminar um jogo ao vivo e pedir o reset: a resposta é 409 e `team_stats` não muda;
>   - resetar um jogo `in_progress` com o worker na memória: o kickoff seguinte responde 200 e a
>     partida começa em 0 x 0, no 1º quarto.
>
> Alternativa, se jogar de novo um jogo terminado for desejado: o reset precisa desfazer
> `team_stats` (com o delta do jogo invertido, ou `recalculateSeason` depois) e `player_stats` (com
> uma linha por jogo, ou um recálculo a partir das jogadas). É bem mais caro.
>
> Armadilha encontrada na análise: `POST /api/player-stats/recalculate/:seasonId`
> (`playerStatsController.ts:424-480`) apaga o `player_stats` da temporada e não recalcula nada,
> porque o laço está comentado. Não use essa rota para consertar dados.
>
> ## Decisão do dono (13/10/2026)
>
> Um jogo terminado não pode ser jogado de novo. A tela de um jogo terminado mostra o resultado. A
> retomada de um jogo em andamento é o RED-36.
>
> ## Pronto quando
>
> - Recarregar a tela de um jogo terminado não muda a classificação nem as estatísticas dos
>   jogadores.
> - Depois de um reset, a partida começa do kickoff sem reiniciar o backend.
> - Os testes acima passam e falham sem a correção.

## Clarifications

### Session 2026-10-13 (facts found and defaults proposed when the spec was written)

Facts found in the code while starting (main at 96e3d49):

- **How a finished game's page is reached**: the Central's week card offers "Play" for a game not
  yet played and "Resume" for one in progress. Once the user's game is over, the card shows the
  result and the week's advance instead. So a finished game's page opens only by a reload, the
  browser's back button or its address.
- **The final screen today**: at the final whistle the game shows "Game Final" with the score and
  both teams' stats. Its button closes the week (plays the rest of the week, advances the season)
  and goes to the Central.
- **What a reset leaves behind**: the season's standings and player stats are written only when a
  game ends, so resetting a game in progress leaves nothing there; only the server's in-memory
  game goes stale. Resetting a finished game leaves its whole result counted.
- **Resume**: RED-36 plans to resume a game in progress instead of restarting it. Today the server
  keeps the score, quarter and clock after every play, but the next snap's situation (down,
  distance, spot, possession, timeouts) only in memory (comment left on RED-36 on 2026-10-13).

The owner's decision already fixes the core: a finished game is never played again, and its screen
shows the result. Defaults for the rest; the owner confirms or changes them in "Perguntas para o
dono".

- Q: Can a finished game be played again? → A: No (owner, 2026-10-13). The server refuses to reset
  it, and nothing changes: the game, its plays, its box score, the standings and the player stats.
- Q: What does a finished game's page show? → A: the "Game Final" summary with the stored final
  score and the game's team stats when the server has them, with no coin toss, kickoff or plays.
- Q: Where does its button go? → A: back to the Central, advancing nothing; the Central already
  offers the week's advance. Alternatives: keep today's button, which closes the week when that
  week is still the current one; or skip the summary and send the user straight to the Central.
- Q: And a game in progress? → A: its page still restarts it from the kickoff (RED-36 changes
  that), but the restart is now clean: the server forgets the old game, so the kickoff is accepted
  and the game starts at 0 x 0 in the 1st quarter.
- Q: The local data already affected? → A: not repaired here; the owner treats the local database
  as test data, and the next local reset cleans it.

### Session 2026-10-13 (owner's answer)

The owner asked for the recommendation and took it ("ok"). The page of a finished game shows the
"Game Final" summary, which also works for a past week, where the Central shows nothing. Its button
goes back to the Central and advances nothing: closing the week is a big change for someone who only
reloaded the page, it would try to close a past week again, and the Central keeps the current
week's advance.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A finished game's result counts once (Priority: P1)

A coach finishes a game and then reloads the page, goes back to it or opens its address. The
standings, the team records and the players' season stats stay as they were at the final whistle,
and the game stays finished with its score and plays.

**Why this priority**: a reload after the final whistle counts the game a second time, silently
and for good. The player stats can't be repaired, because they only keep season totals.

**Independent Test**: finish a game, ask the server to reset it, and compare the game, the
standings and the player stats before and after.

**Acceptance Scenarios**:

1. **Given** a finished game, **When** anything asks the server to restart it, **Then** the server
   refuses, and the game, its plays and box score, the standings and the player stats are exactly
   as before.
2. **Given** a finished game, **When** the coach opens its page, **Then** the page asks for no
   restart.

---

### User Story 2 - A finished game's page shows its result (Priority: P1)

A coach who opens the page of a finished game sees the final summary of that game, not a new
coin toss, and goes back to the Central from there.

**Why this priority**: today the page restarts the game, then gets stuck on "Game Final" with a
made-up kickoff until the backend restarts.

**Independent Test**: open the page of a finished CLE 17 x GB 7 game; it shows "Game Final" with
17 x 7 and both teams, and its button leads to the Central.

**Acceptance Scenarios**:

1. **Given** a finished game, **When** its page opens, **Then** it shows "Game Final" with the
   stored score and both teams, and no coin toss, kickoff or play.
2. **Given** that summary, **When** the coach presses its button, **Then** the game goes to the
   Central and changes nothing in the season.

---

### User Story 3 - A restarted game in progress starts clean (Priority: P2)

A coach who leaves a game in progress and comes back (by "Resume", a reload or the address) gets a
game that starts from the kickoff at 0 x 0 and plays normally, without restarting the backend.

**Why this priority**: until RED-36 resumes the game, the restart is the way back into it, and
today the server keeps playing the old game behind a 0 x 0 screen.

**Independent Test**: play a few snaps, ask for the restart, then kick off: the kickoff is
accepted and the game is at 0 x 0 in the 1st quarter.

**Acceptance Scenarios**:

1. **Given** a game in progress the server is still playing, **When** it is restarted and kicked
   off again, **Then** the kickoff is accepted and the game starts at 0 x 0 in the 1st quarter,
   with no plays from before.
2. **Given** that restarted game, **When** the coach plays it, **Then** each play is saved as part
   of the new game.

### Edge Cases

- A finished game from a past week behaves the same: summary, back to the Central, nothing changes.
- A finished game whose box score is missing shows the score and both teams, without stats.
- A game not yet played opens as today: coin toss and kickoff, no restart asked.
- The restart of a game in progress keeps the week's other games as they are.
- A restart asked for a game that doesn't exist answers as today.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The server MUST refuse to restart a finished game and MUST leave unchanged the game,
  its plays, its box score, the standings and the players' season stats.
- **FR-002**: The game page MUST NOT ask to restart a finished game.
- **FR-003**: The page of a finished game MUST show the final summary with the stored score and
  both teams (and the game's team stats when the server has them), with no coin toss, kickoff or
  play.
- **FR-004**: The summary's button MUST lead to the Central without changing the season.
- **FR-005**: Restarting a game in progress MUST make the server forget the game it was playing, so
  the next kickoff is accepted and the game starts at 0 x 0 in the 1st quarter.
- **FR-006**: Each fix MUST ship with a test that fails without it: a finished game asked to
  restart, a game in progress restarted and kicked off again, and the page of a finished game.

### Key Entities

- **Finished game**: a game whose result is in the standings and the players' season stats; final.
- **Game in progress**: a game kicked off and not finished; the server plays it from memory.
- **Restart**: today's way back into a game in progress: back to 0 x 0, no plays.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Reloading a finished game's page any number of times leaves the standings and every
  player's season stats identical (0 changes).
- **SC-002**: After a restart, 100% of kickoffs and plays of the restarted game are accepted
  without restarting the backend.
- **SC-003**: Each team's games in the standings equal its finished games, before and after any
  reload.

## Assumptions

- The owner's decision of 2026-10-13: a finished game is never played again; its page shows the
  result. Resuming a game in progress is RED-36.
- Nobody needs to replay a finished game in tests or tools; seasons are rebuilt with the local
  database reset.
- Out of scope: resuming a game in progress (RED-36), the week's background games after a backend
  restart (RED-49), repairing data already affected, the authentication of these routes (RED-53),
  and the broken player stats recalculation found in the analysis (it erases the season's player
  stats and rebuilds nothing; noted, not fixed here).

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. A decisão principal já é sua: jogo
terminado não se joga de novo e mostra o resultado. Respondidas em 13/10/2026: vale a resposta
proposta nas duas.

1. **O botão do resumo de um jogo terminado:** volta para a Central sem avançar nada, e o avanço da
   semana fica no botão da Central? A outra opção é manter o botão de hoje, que fecha a semana
   quando ela ainda é a atual. (Volta para a Central sem avançar nada.)
2. **O resumo ou direto para a Central:** a tela de um jogo terminado mostra o "Game Final" com o
   placar e as estatísticas dos times, ou vai direto para a Central, que já mostra o resultado da
   semana atual? (Mostra o "Game Final".)
