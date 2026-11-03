# Feature Specification: Payroll rule for the real rosters

**Linear**: RED-13 (https://linear.app/redzonegame/issue/RED-13/folha-salarial-com-os-elencos-reais-o-que-conta-no-teto-e-no-piso)

**Feature Branch**: `lpansarini/red-13-folha-salarial-com-os-elencos-reais-o-que-conta-no-teto-e-no`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "RED-13: Folha salarial com os elencos reais: o que conta no teto e no piso. Owner decision (2026-11-03): follow the defaults, the payroll counts the whole roster against the cap as in the NFL, and the floor is only a warning."

## Original Issue

**RED-13: Folha salarial com os elencos reais: o que conta no teto e no piso**

Team RedzoneGame · project Modo Carreira · milestone Fase 2 · Temporada e carreira · label Bug ·
no priority · created 2026-10-06 · no comments.

> ## Contexto
>
> O bug original (folha de $646.6M contra teto de $255.4M) sumiu com os elencos reais da RED-60.
> Hoje o teto é $301.1M e o piso $253.05M (`league_rules` de 2026).
>
> O Pulso do elenco da Central soma o salário de todo o elenco do time (`summarizeRoster`):
> ativos, practice squad, injured reserve e inativos, de 73 a 87 jogadores por time. Medido em
> 2026-10-28 no banco local, temporada 2026, elencos base:
>
> - elenco inteiro: 3 times acima do teto (NE $307.5M, LAR $305.5M, SEA $302.6M) e 11 abaixo do
>   piso (o menor é MIA, com $125.9M);
> - só os ativos (52 a 55 por time): nenhum time acima do teto e 23 abaixo do piso (o menor com
>   $111.8M).
>
> Na NFL, o teto conta todos os contratos (inclusive IR e practice squad) e o dead money. O piso
> é uma regra de gasto em caixa ao longo de vários anos, não um limite por temporada.
>
> ## Escopo
>
> - Decidir o que entra na folha (o elenco inteiro, como na NFL, ou só os ativos) e mostrar isso
>   no Pulso do elenco e no Roster.
> - Conferir os times muito abaixo do piso (MIA, NO, NYJ, CLE): contratos que faltaram na
>   importação do nflverse, ou dead money que o jogo não tem.
> - Decidir o papel do piso: um aviso, uma regra da tela de cap (RED-17) ou nada.
> - Teste da regra escolhida.
>
> ## Pronto quando
>
> - A folha da Central e do Roster segue a regra decidida, registrada na spec.
> - Cada time fora da faixa tem explicação: o dado que faltava foi corrigido, ou o motivo ficou
>   registrado.
> - O teste da regra falha com a mudança revertida.

## Decisions

- **What counts in the payroll**: the whole roster (active, practice squad, injured reserve and
  inactive), as in the NFL cap. Decided 2026-11-03 (owner, "follow the defaults").
- **The floor**: a warning only, not a rule that blocks anything. The cap screen of RED-17 may
  turn it into a rule later.
- **Teams outside the band**: see [research.md](./research.md) D3.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The payroll says what it counts and warns below the floor (Priority: P1)

On the Central's Roster pulse, the payroll shows the whole roster against the cap, states that it
counts the whole roster, and warns when the team is below the salary floor.

**Why this priority**: the number is on the screen already, but nothing tells the player what it
adds up or what the floor means.

**Independent Test**: open the Central for a team over the cap, one under the floor and one inside
the band, and read the payroll block of each.

**Acceptance Scenarios**:

1. **Given** a team with $307.5M on the roster and a $301.1M cap, **When** the Roster pulse is
   shown, **Then** it says $6.4M over the cap and that the payroll counts the whole roster.
2. **Given** a team with $125.9M and a $253.05M floor, **When** the Roster pulse is shown, **Then**
   it warns that the payroll is $127.2M below the floor, and still shows the cap space.
3. **Given** a team between the floor and the cap, **When** the Roster pulse is shown, **Then** no
   floor warning appears.

---

### User Story 2 - The Roster screen shows the same payroll (Priority: P1)

The Roster screen shows the team's payroll with the same rule and the same wording as the
Central, so the two never disagree.

**Why this priority**: the issue asks for the rule to be visible on both screens.

**Independent Test**: open the Central and the Roster for the same team and compare the payroll,
the cap and the floor warning.

**Acceptance Scenarios**:

1. **Given** any team, **When** the Roster screen is shown, **Then** its payroll, cap space or
   overage, and floor warning match the Central's.
2. **Given** a player moves between active, inactive, injured reserve and practice squad, **When**
   the payroll is read again, **Then** it does not change (the whole roster counts).

---

### User Story 3 - Every team outside the band has an explanation (Priority: P2)

The reason each team sits below the floor or above the cap is recorded, so nobody mistakes it for
a data error.

**Why this priority**: "Pronto quando" asks for it, and it keeps the warning from looking like a
bug.

**Independent Test**: read research.md D3: every team outside the band has its explanation and
the evidence that no contract was lost in the import.

**Acceptance Scenarios**:

1. **Given** the teams below the floor (MIA, NO, NYJ, CLE and the others), **When** the record is
   read, **Then** each has its reason: large dead money the game does not model, with the check
   that its roster has no player at the fallback minimum salary beyond a couple.

### Edge Cases

- A team with no players: payroll $0, below the floor, with the warning.
- A team exactly at the floor or at the cap: no warning, and zero cap space.
- A player with no salary on record counts as $0.
- The league rules have no floor (a null or zero floor): no floor warning.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The payroll MUST be the sum of the salaries of every player on the team's roster,
  whatever the status (active, practice squad, injured reserve, inactive).
- **FR-002**: The Central's Roster pulse and the Roster screen MUST show the same payroll, cap
  space or overage, and floor warning for a team.
- **FR-003**: Both MUST say that the payroll counts the whole roster.
- **FR-004**: When the payroll is below the league's salary floor, both MUST show a warning with
  the amount below the floor. It MUST NOT block any action.
- **FR-005**: With the payroll between the floor and the cap, or with no floor set, no floor
  warning appears.
- **FR-006**: The cap space or overage keeps showing as today.
- **FR-007**: The reason each team outside the band sits there MUST be recorded in the spec's
  research, backed by a check of the imported contracts.
- **FR-008**: A test MUST cover the rule (whole roster counts, floor warning thresholds) and MUST
  fail with the change reverted.

### Key Entities _(include if feature involves data)_

- **Roster payroll**: total salary of the roster, with the cap and the floor it is read against.

## Measurement _(mandatory)_

None. A rule and a warning on screens that already exist; no new interaction to count.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For every team, the payroll on the Central equals the payroll on the Roster, and
  equals the sum of all its players' salaries.
- **SC-002**: The 11 teams below the floor show the warning and the 3 teams over the cap show the
  overage, in the league's 2026 data.
- **SC-003**: Every team outside the band has a recorded reason.

## Assumptions

- The floor is the `salary_floor` of the league rules of the season; the cap is its `salary_cap`.
- The game does not model dead money, so some teams stay far below the floor; the warning does not
  claim the team is in breach, only that the payroll is below the floor.
- The Roster screen reuses the Central's payroll bar instead of a new design.
- Cap rules for transactions (RED-17) are out of scope.
