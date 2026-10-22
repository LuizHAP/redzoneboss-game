# Feature Specification: The Live Game Keeps Pace for Many Players at Once

**Linear**: RED-85 (https://linear.app/redzonegame/issue/RED-85/performance-e-concorrencia-das-requisicoes-do-jogo-antes-de-abrir-ao)

**Feature Branch**: `lpansarini/red-85-performance-e-concorrencia-das-requisicoes-do-jogo-antes-de`

**Created**: 2026-10-22

**Status**: Draft

**Input**: User description: "Linear RED-85, started on 2026-10-22 right after RED-11 was merged
and deployed, with the owner's report from production: the game at fast does not move its clock."

## Original Issue

**RED-85: Performance e concorrência das requisições do jogo antes de abrir ao público**

Team RedzoneGame · no project · no milestone · no labels · priority High · created 2026-10-21 ·
related RED-11, RED-83, RED-84 · no comments.

> Antes de ligar a flag `game` para o público, as requisições do jogo precisam aguentar vários
> jogadores ao mesmo tempo em produção (Vercel cle1, Supabase us-east-2 pelo transaction pooler),
> com números medidos, não estimados.
>
> ## Como é hoje (mapeado em 21/10/2026, depois da RED-84)
>
> - O cliente não faz polling. Cada snap é uma Server Action `playSnap`, encadeada por
>   `setTimeout` depois da resposta anterior: na velocidade padrão (`fast`), uma a cada ~1,7 s numa
>   jogada comum e ~3,3 s num destaque; no `instant`, sem pausa (`useGameEngine.ts`,
>   `replayLength.ts`).
> - Os outros jogos da semana são decididos inteiros no kickoff do jogo do usuário
>   (`decideWeekGames`, 7 consultas por jogo, em sequência) e revelados a cada snap
>   (`revealWeekGames`); o placar da semana vem dentro da resposta de cada snap
>   (`readWeekScoreboard`, 2 consultas).
> - Um snap comum faz ~25 a 40 comandos SQL, todos em sequência (nenhum `Promise.all`), dentro de
>   uma transação, mais ~5 de checagem antes (flag, sessão, `currentWeekGame`, que lê todos os
>   jogos da temporada).
> - A cada snap o worker é reconstruído do banco: jogo, elencos dos dois times, abreviações (9
>   consultas). Nada é guardado entre requisições: times, estádios e elencos são lidos de novo a
>   cada snap e a cada página.
> - `finishGame` repete o caminho inteiro do snap até 600 vezes, cada vez com a reconstrução e uma
>   transação.
> - Pelo pooler local (Supavisor 2.9.12), um jogo inteiro: kickoff ~0,5 s, 143 snaps, p50 24–28
>   ms, p95 47–55 ms, máximo 214–262 ms (sem a latência de rede de produção).
>
> ## O que bloqueia o público
>
> - **Deadlock com jogadores simultâneos**: 4 jogos ao vivo da mesma semana jogados ao mesmo tempo
>   terminam em `deadlock detected`, pelo pooler e direto no Postgres. Todos dividem a mesma
>   temporada e semana (RED-11), o kickoff decide e grava todos os outros jogos da semana e cada
>   snap revela as jogadas deles, então as transações de dois jogadores escrevem as mesmas linhas.
> - **Uma conexão por instância, uma consulta por vez** (RED-84): ~30 idas e voltas em série por
>   snap; a latência de produção multiplica cada uma.
> - Um `ECONNRESET` do pooler (visto ao reiniciar o banco local) derrubou o processo inteiro em vez
>   de falhar só a requisição.
>
> ## O que fazer
>
> - Medir primeiro: um teste de carga com N jogadores simultâneos (por exemplo 1, 5, 20) pelo
>   pooler, com p50/p95 por snap, erros e deadlocks; o mesmo em produção com a flag ligada só para
>   contas de teste.
> - Tirar a concorrência entre jogadores: com temporada por usuário (RED-11) ou com a semana dos
>   outros jogos decidida uma vez só, fora das transações do snap.
> - Reduzir o trabalho por snap: guardar o worker/elencos entre snaps (ou por instância), juntar
>   consultas, não ler a temporada inteira em `currentWeekGame`, cache de dados que não mudam
>   (times, estádios, identidade da liga).
> - Avaliar buscar as jogadas dos outros times separadamente, por exemplo uma leitura a cada ~5 s
>   pelo pooler, em vez de revelá-las e ler o placar dentro de cada snap; comparar com o modelo
>   atual pelos números do teste de carga.
> - Tratar erros de conexão do pooler sem derrubar a função.
>
> ## Pronto quando
>
> - Teste de carga documentado com os números antes e depois, e metas definidas (p95 por snap,
>   zero deadlock com N jogadores).
> - Nenhum deadlock com jogadores simultâneos.
> - A abertura ao público (RED-83) só depois disso.

**Owner's report** (2026-10-22, after RED-11's merge and deploy, changed the scope): "está
demorando bastante pra simular, acho que precisa validar ainda um cenário real, de várias pessoas
utilizando, o pooling precisa melhorar talvez, pq o jogo ta no fast e não anda o relogio".

## Clarifications

### Session 2026-10-22

- Q: May the screen ask for the next snap while the previous one still replays, when the next call
  is the computer's? → A: Yes. (FR-001)
- Q: The snap targets? → A: p95 300 ms for one player and 500 ms with 20 at once, through the pooler
  with 5 ms of delay each way; kickoff within 1.5 s, Sim to End within 10 s. (FR-002–FR-004)
- Q: How to check the real scenario, since nothing signs in to production from here? → A: Timing
  logs per action, and a session where the owner and invited people play at once, read from the
  logs. (FR-006, SC-004)

## How it is now (measured 2026-10-22, at baa74b17)

- **The deadlock is gone** (RED-11): four careers' live games played at once through the local
  Supavisor finished every snap, with no error and no deadlock (specs/011, T025).
- **Production**: deploy website-qr9770vgx, functions in cle1 next to the database (`x-vercel-id:
gru1::cle1`). In the owner's game the snap requests left every 2 to 9 s, one after 30 s, where
  fast should send one every ~1.7 s. Vercel's request log has no durations.
- **What a snap costs**: through the local Supavisor 2.9.12 with a TCP hop that holds each packet
  for a set time each way, with the production connection options:

  | Delay each way | Snap p50 | Snap p95 | Kickoff |
  | -------------- | -------- | -------- | ------- |
  | 0 ms           | 25 ms    | 30 ms    | 0.4 s   |
  | 2 ms           | 381 ms   | 428 ms   | 2.2 s   |
  | 5 ms           | 891 ms   | 943 ms   | 4.5 s   |
  | 10 ms          | 1.6 s    | 1.7 s    | 8.1 s   |

  About 35 queries per snap and 165 at the kickoff, but every millisecond of delay adds about 160
  ms to a snap: about 80 round trips, because with prepared statements off (the pooler's transaction
  mode) every query with parameters is described before it runs, plus the transaction's begin, lock
  and commit.

- **The client waits for each answer**: the next snap is asked for only after the previous answer
  and its replay pause, so the cadence is the replay plus the whole server time, and at fast the
  clock visibly stalls.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game at fast plays at fast (Priority: P1)

A player watches their live game at fast speed. Snap follows snap at the game's own rhythm, the
clock runs, and nothing waits on the server between them.

**Why this priority**: the owner's report; a game that crawls at fast is the first thing a beta
player would see.

**Independent Test**: play a whole game at fast through the pooler with production-like network
delay and measure the time between two snaps' replays against the replay's own length.

**Acceptance Scenarios**:

1. **Given** a live game at fast, **When** a routine play has replayed, **Then** the next play
   starts within the pause fast defines, whatever the server's answer time below the target of
   FR-002.
2. **Given** the player's kickoff, **When** the coin toss ends, **Then** the opening kickoff shows
   within the target of FR-003.
3. **Given** Sim to End, **When** the player asks for it, **Then** the game ends within the target
   of FR-004.

---

### User Story 2 - Many players at once (Priority: P1)

Several players play their live games at the same moment, as the beta will. Each one's game keeps
the pace of User Story 1, and none of them sees an error.

**Why this priority**: the issue's "done when" and the owner's "cenário real, de várias pessoas".

**Independent Test**: the load test (FR-005) with 1, 5 and 20 players at once.

**Acceptance Scenarios**:

1. **Given** 20 players playing at once, **When** every snap of every game runs, **Then** the
   server answers within FR-002's target at the 95th percentile, with no error and no deadlock.
2. **Given** the database pool's connection limit, **When** 20 players play at once, **Then** no
   request fails for lack of a connection.

---

### User Story 3 - A dropped database connection fails one request, not the server (Priority: P2)

When the pooler drops a connection, the player's change fails with the game's retry, and every
other request on that server goes on.

**Why this priority**: the ECONNRESET in the issue took the whole process down; rarer than the
pace, but it takes everybody on that instance with it.

**Independent Test**: drop the database connection under a live game and check the next requests.

**Acceptance Scenarios**:

1. **Given** a live game, **When** the database connection resets during a snap, **Then** that
   snap answers a failure the screen retries, and the next snap plays.

### Edge Cases

- A highlight's longer replay hides more server time than a routine play's; the pace must hold on
  routine plays, the shortest.
- The player pauses, opens the play-by-play or answers a 4th down: nothing is played ahead of a
  decision that is the player's.
- Two tabs on the same game: the snap numbering keeps one of them from playing twice (RED-81).
- A deploy mid-game still reloads the page once (RED-82).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The time a player waits between two snaps at fast MUST be the game's replay and
  pause, not the server's answer, as long as the server answers within FR-002's target: while a
  play replays, the screen asks for the next one when its call is the computer's, never ahead of a
  4th down the player answers, a pause or the end of the game. The server still decides every play,
  in order, and the screen shows each one only after the previous one's replay.
- **FR-002**: A snap MUST answer within 300 ms at the 95th percentile for one player, and 500 ms
  with 20 playing at once, measured through the pooler with 5 ms of delay each way.
- **FR-003**: The opening kickoff, which decides the week's other games, MUST answer within 1.5 s.
- **FR-004**: Sim to End MUST finish a game within 10 s.
- **FR-005**: A load test MUST play 1, 5 and 20 live games at once through the pooler with
  production-like delay, and report p50, p95, maximum, errors and deadlocks per snap and per
  kickoff, before and after the changes.
- **FR-006**: The server's time per game request MUST be visible in production: each change logs
  how long it took and how many queries it made, so a real session with several people can be read
  afterwards.
- **FR-007**: The server MUST make fewer round trips to the database per snap than today; what is
  cut (description round trips, the worker rebuilt every snap, data that never changes read again,
  queries joined into fewer) is chosen by measurement in the plan.
- **FR-008**: A database connection error MUST fail only the request it happened in, with the
  screen's retry, and never end the server process.
- **FR-009**: Every play is still decided by the server, in the same order, from the same seeds: a
  game played with the changes gives the same plays as before for the same snaps (constitution IV).
- **FR-010**: The week's other games keep being revealed with the player's game clock, unless the
  load test shows a separate read every few seconds is cheaper (the issue's proposal), compared in
  the plan by the numbers.

### Key Entities

- **Snap request**: one change of the live game (kickoff, play, Sim to End), its server time, its
  round trips and its outcome.
- **Load test run**: N games played at once, the network delay used, the numbers per snap and per
  kickoff.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: At fast, the gap between two routine plays' replays is within 10% of the pause fast
  defines, with production-like delay, in a whole game.
- **SC-002**: With 20 games at once through the pooler at production-like delay, snap p95 within
  FR-002's target, kickoff within 1.5 s, zero errors and zero deadlocks.
- **SC-003**: The load test's numbers before and after are recorded in the spec's tasks, at 1, 5
  and 20 games.
- **SC-004**: A real session in production with several people is read from the logs (FR-006),
  and its snap times match the load test's within the expected network difference.
- **SC-005**: A connection reset mid-game leaves the server answering the next requests.

## Assumptions

- RED-11's careers stay as they are; there is no shared row between players to lock any more.
- The database stays on Supabase's transaction pooler in us-east-2 and the functions in cle1; a
  different hosting or a direct connection is out of scope unless the plan shows the pooler itself
  is the limit.
- Production checks with real players are done by the owner and invited people; nothing signs in to
  the real site from a developer machine, so the real session is read from the logs (FR-006).
- A live game plays with the rosters its opening kickoff found, as an NFL team's inactives are set
  before kickoff: a status changed on the roster screen during a live game applies from the next
  game (research D4).
- The public opening (RED-83) waits for this issue.
