# Contract: scenarios in the admin fast-forward

Extends `specs/096-admin-career-fast-forward/contracts/adminFastForward.md`. What is not named here
stays as RED-96 defined it. Messages are Portuguese; the wording below follows the boards on the
"Redzone Boss Admin" canvas (first page, `CareerScenario*`), where the boards drew them, and is a
proposal where they did not (marked _proposal_).

## Server Actions (`packages/website/admin/server/actions/careers/`)

All wrapped in `adminAction` (a non-admin gets `not_found`). Answers are `AdminActionResult`.

### startFastForward

Input: `{ careerId, target: FastForwardTarget, confirmOwner? }`, where `target` may now be
`{ kind: 'scenario', scenario: FastForwardScenario }` (`fastForwardTargetSchema`).

For a scenario target, in this order, before the mark is taken:

1. `not_allowed` when the career's owner is not an admin, whatever `confirmOwner` says:
   "Cenários só rodam em carreiras de teste, de contas admin." (FR-002)
2. `invalid_input` with `scenarioRefusal`'s message when the scenario is out of reach or already
   reached (FR-009, SC-005). Form: "Este cenário não é possível: <reason>. A carreira está em
   <positionLabel>." Reasons:
   - "o técnico está demitido e ainda não aceitou uma oferta" _(proposal)_;
   - "a temporada <year> terminou; avance antes até o início da próxima temporada" _(proposal)_;
   - "a temporada regular de <year> já terminou" ("fired") _(proposal)_;
   - "o time foi eliminado nos playoffs de <year> (<round>, semana <week>)" (board);
   - "o time ficou fora dos playoffs de <year>" _(proposal)_;
   - "a rodada <round> já foi jogada" _(proposal)_;
   - "o time é o 1º colocado e folga no Wild Card" _(proposal)_;
   - already reached: "Cenário já alcançado: o time está vivo na rodada <round>, com o jogo por
     jogar." _(proposal)_
3. RED-96's checks (game in progress, run held by another admin), then the mark is taken with the
   scenario target and no `steering`.

A calendar target behaves exactly as before (FR-012).

### fastForwardStep

Input: `{ careerId }`. For a scenario mark (calendar marks unchanged):

- Refuses `not_allowed` as RED-96 does, and also when the career's owner is no longer an admin.
- Runs the league's `scenarioStep` with the mark: at most `ATTEMPTS_PER_CALL` attempts and
  `ATTEMPT_TIME_BUDGET_MS` in the call.
- `outcome: continue` (week closed, or pending): writes the progress into the mark, touches it,
  answers `{ ...step, done: false }`.
- `outcome: reached`: clears the mark, sends the event with `reached`, answers
  `{ ...step, done: true, steeredGames }`.
- `outcome: failed`: plays out a team game left in progress (`finishTeamGame`), clears the mark,
  sends the event with `failed`, answers `not_allowed` with "O avanço parou na semana <week>:
  <reason>. A carreira ficou fechada na semana <lastClosedWeek> e ninguém a segura mais." (board;
  when no week of the season is closed yet: "A carreira continua na semana 1 e ninguém a segura
  mais.", _proposal_). Reasons:
  - "o jogo do time não terminou como o cenário pedia depois de 40 tentativas" (board, with the
    plan's 40);
  - "o time não se classificou para os playoffs" (board);
  - "o técnico foi demitido na semana <week>" (board);
  - "o time terminou com a 1ª posição, que folga no Wild Card" _(proposal)_;
  - "a temporada regular terminou sem demissão" _(proposal)_;
  - "o time foi eliminado na rodada <round>" _(proposal)_.
- An exception keeps RED-96's failure path (team game played out, mark cleared, `failed`).

Answer type: `FastForwardStep & { done: boolean; steeredGames?: number }`.

### cancelFastForward

Unchanged, except that a scenario mark with `steering` first plays out the team's game left in
progress (`finishTeamGame`), so the owner finds none.

## League functions (`packages/league/src/services/fastForward/`)

```ts
// fastForwardWeek/fastForwardWeek.ts: optional hook; without it, behaviour is RED-96's
fastForwardWeek(
  db: Database,
  careerId: string,
  facade: BackgroundGameSimulationFacade,
  options?: { playTeamGame?: (game: Game) => Promise<'played' | 'pending'> }
): Promise<FastForwardStep> // step.dismissal added

// scenario/scenarioStep/scenarioStep.ts: one server call of a scenario run
scenarioStep(
  db: Database,
  careerId: string,
  facade: BackgroundGameSimulationFacade,
  mark: FastForwardMark & { target: { kind: 'scenario' } },
  limits?: { perCall?: number; perGame?: number; budgetMs?: number }
): Promise<ScenarioStep>

// scenario/scenarioStanding/readScenarioStanding.ts
readScenarioStanding(db: Database, careerId: string): Promise<ScenarioStanding>

// scenario/scenarioNeed/scenarioNeed.ts, scenario/scenarioOutcome/scenarioOutcome.ts,
// scenario/scenarioRefusal/scenarioRefusal.ts: pure (data-model.md)
```

## Facade (`packages/league/src/services/backgroundGameSimulation/`)

```ts
finishLiveGame(
  gameId: string,
  steer?: {
    seedVariation: number;
    keep: (tx: Database, finalScore: { home: number; away: number }) => Promise<boolean>;
  }
): Promise<{
  gameState: LiveGameStateView;
  nextSnap: number;
  finishedNow: boolean;
  kept: boolean; // false only when keep answered false and the attempt was rolled back
}>
```

Without `steer`, unchanged (`kept: true`). `steer` applies only to a game already kicked off (it has
a `live_games` row); the snap-by-snap fallback ignores it.

`seedOf(gameId: string, snap: number, variation = 0): number`; variation 0 returns today's value.

## Event `admin_career_fast_forwarded` (server)

RED-96's properties, with:

| Property        | Calendar run | Scenario run                                                     |
| --------------- | ------------ | ---------------------------------------------------------------- |
| `target`        | as today     | `'scenario'`                                                     |
| `target_week`   | as today     | `null`                                                           |
| `scenario`      | `null`       | `alive_wild_card` … `eliminated_super_bowl`, `champion`, `fired` |
| `steered_games` | `null`       | the mark's `steeredGames` (0 when none)                          |
| `attempts`      | `null`       | the mark's `attempts` (0 when none)                              |
| `outcome`       | as today     | `reached`, `failed`, `cancelled`, `abandoned`                    |

Sent once per run with the admin as the person, as today. Stays `offDashboard`.

## Screen (`packages/website/admin/screens/careerFastForwardScreen/`)

Page `/admin/careers/[careerId]` is unchanged; the screen receives the same props.

- `TargetPicker` (`Parar em`): the calendar choices under a "Calendário" label; under them, when
  `career.ownerIsAdmin`, a "Cenário" group (`ScenarioPicker`):
  - "Vivo em" + round select;
  - "Eliminado em" + round select;
  - "Campeão";
  - "Demitido".
  - Round options: "Wild Card", "Divisional", "Final de conferência", "Super Bowl".
  - Help line: "O time joga os próprios jogos pelo motor; só o resultado é escolhido. Os outros
    jogos da liga seguem normais."
  - On a player's career, instead of the group: "Cenários (vivo, eliminado, campeão, demitido) só
    existem em carreiras de teste, de contas admin. Esta carreira é de um jogador."
- Next to "Avançar", for a scenario target, where it will stop:
  - "Vai parar logo depois da rodada <round>." (eliminated; board);
  - "Vai parar antes do jogo do time na rodada <round>." (alive) _(proposal)_;
  - "Vai parar no fim do Super Bowl, com o título." (champion) _(proposal)_;
  - "Vai parar na semana da demissão." (fired) _(proposal)_.
- Week list: a played week whose `team.steered` is true carries the tag "resultado escolhido".
  Pending steps are not listed; the loop calls again.
- End, reached: chip "Chegou ao alvo", then "Cenário alcançado: <scenario>. <n> jogos do time
  tiveram o resultado escolhido." (1: "1 jogo do time teve…"; 0: "Nenhum jogo do time precisou ter
  o resultado escolhido.", _proposal_). Under the list, when a steered week is listed: "Cada jogo
  marcado com "resultado escolhido" foi jogado pelo motor, com play-by-play e estatísticas
  completos; só a variação da semente foi escolhida."
  - Scenario labels: "vivo na rodada <round>", "eliminado na rodada <round>", "campeão", "técnico
    demitido".
- End, failed: chip "Parado" and the action's message.
- End, refused at start: the action's message under the buttons, as RED-96 shows a refused target.
