# Feature Specification: The Concurrent Snap Test Finishes Under Load

**Linear**: RED-89 (https://linear.app/redzonegame/issue/RED-89/teste-de-snap-repetido-ao-mesmo-tempo-estoura-30-s-sob-carga-e-barra)

**Feature Branch**: `lpansarini/red-89-teste-de-snap-repetido-ao-mesmo-tempo-estoura-30-s-sob-carga`

**Created**: 2026-10-24

**Status**: Draft

**Input**: User description: "Linear RED-89, filed on 2026-10-23 after the concurrent snap test
timed out three times while another worktree's full suite ran; the owner picked it next on
2026-10-24."

## Original Issue

**RED-89: Teste de snap repetido ao mesmo tempo estoura 30 s sob carga e barra pushes**

Team RedzoneGame · no project · no milestone · label Bug · priority Medium · created 2026-10-23 ·
no comments.

> ## Contexto
>
> `packages/backend/src/services/backgroundGameSimulation/__tests__/snapNumbers.integration.test.ts > the snap number a live game request names > makes one play when the same snap is asked twice at once, and answers both alike`
> estourou o limite de 30 s três vezes em 22 e 23/10/2026. Em todas, a suíte inteira de outro
> worktree rodava ao mesmo tempo:
>
> - `ci:local` do RED-86 (1ª rodada);
> - pre-push do PR de correção do RED-88 (duas vezes).
>
> Rodado sozinho, ele passa. Cada falha custa uma suíte inteira de novo (4 a 6 min no pre-push,
> 15 min no `ci:local`).
>
> ## Escopo
>
> - Descobrir por que esse teste é o que estoura: dois pedidos ao mesmo tempo no PGlite, que tem uma
>   conexão só, e o lock da partida.
> - Fazer ele terminar bem abaixo de 30 s sob carga, sem afrouxar o que ele verifica.
>
> ## Pronto quando
>
> - O teste passa com outra suíte inteira rodando em paralelo, em 5 rodadas seguidas.
>
> ## Pista (23/10/2026)
>
> Sozinho, o teste leva 3,3 s. Sob carga, passa dos 30 s: isso parece travamento, não lentidão. As
> duas `executeLivePlay` simultâneas rodam no PGlite, que tem uma conexão só. Cada uma faz leituras
> fora da transação (`loadLiveWorker`, `decideWeekGames`) e depois abre `db.transaction` com o lock
> da partida. Dependendo da ordem, uma leitura fica na fila atrás da transação da outra, e a
> transação espera essa leitura. A falha também apareceu no `ci:local` da correção do RED-88
> (fc4491ad).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A push is not blocked by this test while another suite runs (Priority: P1)

The developer pushes from one worktree while another worktree's full suite (its pre-push or
`yarn ci:local`) runs on the same machine. The concurrent snap test passes, so the pre-push gate
and the local CI answer on the change itself instead of failing on a timeout and costing a whole
rerun.

**Why this priority**: each timeout costs a full rerun (4–6 min pre-push, 15 min local CI), and
the machine is shared with other sessions, so load is the normal case.

**Independent Test**: run the test five times in a row while another worktree's full suite runs;
all five pass, each well under the 30 s limit.

**Acceptance Scenarios**:

1. **Given** another full suite running on the machine, **When** the concurrent snap test runs,
   **Then** it passes in well under 30 s, five runs in a row.
2. **Given** the test alone on an idle machine, **When** it runs, **Then** it passes in about the
   time it takes today (3.3 s).

### User Story 2 - The cause is known and recorded (Priority: P2)

The developer can read why this test, and not its neighbours, timed out under load: whether it is
a hang (two requests waiting on each other over the test database's single connection) or plain
slowness, with the evidence.

**Why this priority**: a fix without the cause can hide a real ordering bug in the live game's
request handling, which also runs concurrently in production.

**Independent Test**: the research note names the cause and shows the evidence (phase timings
alone and under load).

**Acceptance Scenarios**:

1. **Given** the test that proves the fix, **When** the fix is reverted, **Then** it fails; with
   the fix, it passes.

### Edge Cases

- If the hang only exists on the test database (single connection) and not on Postgres, the fix
  must not change what production does when two requests for the same snap arrive together.
- If the cause is in the live game code (an ordering that can deadlock on any pool of size one),
  the fix goes there, with the same guarantees: one play saved, both requests answered alike.
- Other tests in the same file and in the background game tests must keep passing unchanged.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The test MUST keep asserting what it asserts today: the same snap asked twice at
  once makes one play, and both requests get the same answer.
- **FR-002**: The test MUST finish well under 30 s while another full suite runs on the machine,
  without raising its timeout.
- **FR-003**: The cause MUST be found and recorded with evidence before the fix is chosen.
- **FR-004**: A test MUST fail without the fix and pass with it, per the project's bug fix policy.
  Research D1 found slowness, not a hang, so the test checks what the fix removes (the repeated
  work), not a wall-clock time that would itself be flaky under load.
- **FR-005**: When two requests for the same snap arrive together in production, the outcome MUST
  stay the same: one play saved, both answered alike.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Five runs in a row pass with another worktree's full suite running in parallel.
- **SC-002**: Under that load, the test finishes in under 10 s each run.
- **SC-003**: The full `yarn test` suite stays green.

## Assumptions

- "Another full suite" means a second worktree's `yarn test` or `yarn ci:local` on this machine,
  as in the three recorded failures.
- Raising the test's timeout or retrying it is out of scope: it would hide the hang, not fix it.
- The production pooler path (one query in flight per connection, RED-84) is the same shape as the
  test database's single connection, so a deadlock found here may also matter there.
