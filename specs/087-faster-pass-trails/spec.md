# Feature Specification: A Quicker Pass on the Field, and the Drive's Trails Fading Behind It

**Linear**: RED-87 (https://linear.app/redzonegame/issue/RED-87/passe-mais-rapido-no-campo-e-rastro-das-jogadas-anteriores-sumindo-aos)

**Feature Branch**: `lpansarini/red-87-passe-mais-rapido-no-campo-e-rastro-das-jogadas-anteriores`

**Created**: 2026-10-22

**Status**: Draft

**Input**: User description: "Linear RED-87, filed on 2026-10-22 after the owner's first production
game: the pass replay feels slow, and the owner wants to see the drive build on the field."

## Original Issue

**RED-87: Passe mais rápido no campo e rastro das jogadas anteriores sumindo aos poucos**

Team RedzoneGame · no project · no milestone · label Improvement · priority Medium · created
2026-10-22 · no comments.

> ## Contexto
>
> Na primeira partida em produção (2026-10-22), o dono achou o replay do passe lento, e quer ver o
> drive se formando no campo. Hoje, no fast: 200 ms de preparação, 680 ms de bola no ar, 80 ms na
> recepção e 25 ms por jarda de corrida depois (250 a 750 ms). Um destaque segura o campo 2,8 s antes
> do próximo snap. O rastro da jogada fica a 60% só até a próxima começar.
>
> ## Escopo
>
> - Bola no ar de 680 para 450 ms; corrida depois da recepção de 25 para 18 ms por jarda, até 550 ms.
> - Destaque de 2,8 s para 2,0 s antes do próximo snap.
> - O rastro de cada jogada fica no campo depois que ela acaba, mais claro, e some ao longo das 2
>   jogadas seguintes. No máximo 2 rastros antigos, um mais apagado que o outro.
>
> ## Pronto quando
>
> - Os novos tempos valem no fast e no detailed; no instant nada muda.
> - Os rastros antigos aparecem e somem como descrito, e um novo drive (troca de posse, kickoff,
>   intervalo) começa sem rastros do outro time.
> - Testes dos tempos e dos rastros.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A pass plays out quicker (Priority: P1)

A player watching at fast sees a pass leave, land and finish its run after the catch sooner, and a
big play holds the field for less time before the next snap.

**Independent Test**: Replay a 12-yard pass with 13 yards after the catch and a 45-yard touchdown
and read when the ball stops and when the next snap goes.

**Acceptance Scenarios**:

1. **Given** a pass, **When** it replays, **Then** the ball is in the air 450 ms, holds 80 ms at the
   catch and runs 18 ms a yard after it (200 to 550 ms).
2. **Given** a run, **When** it replays, **Then** it keeps 25 ms a yard (250 to 750 ms).
3. **Given** a highlight, **When** it ends, **Then** the next snap goes 2 s after it began, and its
   big word still shows for at least 0.9 s.

### User Story 2 - The drive builds on the field (Priority: P2)

Each play's trail stays on the field after it ends, fainter, and fades out over the next two plays
of the same drive.

**Independent Test**: Replay three plays of one drive, then a play of the other team.

**Acceptance Scenarios**:

1. **Given** a drive's second play, **When** it replays, **Then** the first play's trail shows under
   it at 35%.
2. **Given** a drive's fourth play, **When** it replays, **Then** the third play's trail shows at 35%
   and the second's at 15%; the first's is gone.
3. **Given** a change of possession, a kick (kickoff, punt, field goal, try) or a new quarter,
   **When** the next play replays, **Then** no earlier trail shows.

### Edge Cases

- A play with no path (a quarter's end, the final) leaves no trail.
- Reduced motion: the trails show still, like the replay.
- Instant speed: nothing replays, so nothing changes.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A pass's ball MUST fly 450 ms; the run after a catch MUST take 18 ms a yard, at least
  200 ms and at most 550 ms. A run keeps 25 ms a yard.
- **FR-002**: A highlight MUST hold the field 2 s; its big word MUST show for at least 0.9 s, the
  play squeezed when it would end later; a quarter's end word MUST end 0.5 s before the replay does.
  A decisive kick (ties or takes the lead late) keeps 2.8 s, so its flight stays longer than a
  routine field goal's instead of being squeezed shorter.
- **FR-003**: The field MUST keep the trails of the drive's last two plays under the current
  replay, the most recent at 35% and the one before at 15%.
- **FR-004**: A change of possession, a kick or a new quarter MUST clear the earlier trails.
- **FR-005**: The routine replay (1.2 s, ball stopped by 0.9 s) and instant speed are unchanged.

## Success Criteria _(mandatory)_

- **SC-001**: A highlight pass's next snap comes 0.8 s sooner than before (2.0 s instead of 2.8 s).
- **SC-002**: A typical completed pass's ball stops at least 0.3 s sooner than before.
- **SC-003**: On a drive of 4+ plays, the field shows at most 2 earlier trails at any time.

## Assumptions

- The faster run applies only after a catch; carries keep their pace, since the owner asked for the
  pass.
- The trails' opacities (35%, 15%) are this spec's choice within the owner's "um mais apagado que o
  outro".
