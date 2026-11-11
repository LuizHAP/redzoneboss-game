# Feature Specification: Market: cap, free agency and releases

**Linear**: RED-17 (https://linear.app/redzonegame/issue/RED-17/mercado-free-agency-trocas-draft-renovacoes-e-tela-de-cap)

**Feature Branch**: `lpansarini/red-17-mercado-free-agency-trocas-draft`

**Created**: 2026-11-11

**Status**: Draft

**Input**: User description: "RED-17: Mercado, cut to the cap screen, free agency and releases."

## Original Issue

**RED-17: Mercado: free agency, trocas, draft, renovações e tela de cap**

Team RedzoneGame · project Modo Carreira · milestone Fase 4 · Mercado · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Contratar, dispensar e trocar jogadores já existe, mas só no backend: `/rosters/:teamId/transactions/{sign,release,trade}`, `salaryCapService` e `tradeValidationService`. Nenhuma tela chama essas rotas. Contratos são só `salary` e `contractYears` no jogador, sem negociação nem vencimento, e o draft não existe. Esta issue absorve a fase 7 do GSD (sistema de trocas). Depende da temporada completa (RED-12), por causa da offseason, e de salários corretos (RED-13).
>
> ## Escopo
>
> - Free agency: buscar jogadores livres por posição, OVR e idade; fazer proposta (salário e anos); o jogador aceita ou recusa conforme o interesse.
> - Trocas com os outros 31 times, validadas pelo teto e pelo tamanho do elenco (53 mais 16 no practice squad).
> - Renovação dos contratos que vencem na temporada.
> - Draft na offseason: classe de calouros gerada, scouting com informação parcial e ordem pela campanha.
> - Tela de cap com a folha, o espaço livre e os contratos que vencem.
> - Calendário da NFL: free agency em março, draft em abril, prazo de trocas no meio da temporada.
>
> ## Pronto quando
>
> - Dá para contratar, trocar, renovar e draftar sem passar do teto.
> - A IA dos outros times também contrata e troca, para a liga não ficar parada.
> - As regras de aceite e de validação têm teste.

**Cut agreed with the owner on 2026-11-11**: this spec covers the cap screen, free agency, releasing
players and the other teams signing free agents. Trades are RED-104, contract renewals are RED-105 and
the draft is RED-98.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", drawn by this issue from
x=21400 and shown to the owner before `/speckit-plan`: `Market · Cap`, `Market · Free agents`,
`Market · Offer`, `Roster · release confirmation`, `HQ · Mercado` and their phone versions.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See the cap (Priority: P1)

A coach opens the Market and sees the team's payroll against the salary cap and floor, the space left,
the contracts that end this season (years left, salary, position, rating, age) and the biggest
salaries.

**Why this priority**: Every market decision starts from the cap; it is the cheapest part and is
needed by the other two stories.

**Independent Test**: Open the Market of a career: payroll, cap, floor and space match the roster's
salaries, and the expiring list holds exactly the players with one year left.

**Acceptance Scenarios**:

1. **Given** a career whose team has a payroll under the cap, **When** the coach opens the Cap tab,
   **Then** it shows the payroll, the cap, the floor and the space left, and the bar marks where the
   payroll is.
2. **Given** players with one contract year left, **When** the tab is read, **Then** they are listed
   as expiring, with salary, position, rating and age.
3. **Given** a payroll under the floor, **When** the tab is read, **Then** it says how much is missing
   to reach the floor.
4. **Given** a career with another team's players, **When** the tab is read, **Then** only the
   coach's team is counted.

---

### User Story 2 - Sign a free agent (Priority: P1)

The coach searches the free agents of the career by position, minimum rating and maximum age, opens
one and offers a salary and a number of years. The player accepts or refuses depending on his
interest; a refusal says why. An accepted offer puts the player on the roster with that contract.

**Why this priority**: It is the main loop of the market and the reason for the screen.

**Independent Test**: Offer a free agent a salary above his ask: he accepts, joins the roster and the
cap space drops by his salary. Offer a low salary: he refuses and the reason is "interest too low".

**Acceptance Scenarios**:

1. **Given** free agents of the career, **When** the coach filters by position, minimum rating and
   maximum age, **Then** only players that match all three are listed, best rating first.
2. **Given** an offer whose interest reaches the player's threshold, **When** it is made, **Then** the
   player joins the team with the offered salary and years, and the cap space and the roster counts
   change.
3. **Given** an offer below the threshold, **When** it is made, **Then** the player stays free and the
   answer is "interest too low".
4. **Given** an offer that would pass the salary cap, **When** it is made, **Then** nothing changes and
   the answer is "no cap space", with how much is missing.
5. **Given** a full roster (53 active plus 16 on the practice squad), **When** an offer is made,
   **Then** nothing changes and the answer says the roster is full.
6. **Given** two offers for the same player, **When** the first is accepted, **Then** the second finds
   him no longer free and changes nothing.
7. **Given** a higher salary, more years, a team that has been winning or a starting spot, **When**
   interest is computed, **Then** each of them raises it, and the same offer always gets the same
   answer.

---

### User Story 3 - Release a player (Priority: P2)

From the Roster, the coach releases a player after a confirmation that shows how much cap space it
frees. The player goes to the career's free agents.

**Why this priority**: It closes the loop (space to sign again) and the issue asks for it, but the
cap and the offers work without it.

**Independent Test**: Release a player: the confirmation shows his salary as space gained, the
roster loses him, the cap space grows by that salary and he shows up among the free agents.

**Acceptance Scenarios**:

1. **Given** a player on the roster, **When** the coach opens the release, **Then** the confirmation
   shows the cap space gained and that the player goes to free agency.
2. **Given** a confirmed release, **When** it is done, **Then** the player leaves the team, the cap
   space grows by his salary and he is a free agent of that career.
3. **Given** a release that would leave the team without the minimum players to field a lineup,
   **When** it is attempted, **Then** it is refused with the reason.
4. **Given** a released player, **When** the coach opens the free agents, **Then** he can offer him a
   contract again like any other.

---

### User Story 4 - A league that moves (Priority: P2)

The other 31 teams sign free agents too, during the offseason and during the season, only within
their cap and roster size, so the pool of free agents and the rosters do not stay frozen.

**Why this priority**: The issue asks for it, but the screens work without it.

**Independent Test**: Run the offseason of a career: some free agents are signed by other teams, none
of those teams passes the cap or the roster limit, and a rerun with the same seed gives the same
signings.

**Acceptance Scenarios**:

1. **Given** a team with cap space and a hole in the roster, **When** the market of the week is run,
   **Then** it may sign the best free agent it can afford for its weakest position.
2. **Given** a team without cap space or with a full roster, **When** the market runs, **Then** it
   signs nobody.
3. **Given** the same career and the same week, **When** the market runs twice, **Then** it gives the
   same signings.
4. **Given** the coach's own team, **When** the market runs, **Then** it never signs or releases for
   the coach.

---

### User Story 5 - See the market in the HQ (Priority: P3)

The Central has a block with the cap space and the state of the free agency window, linking to the
Market.

**Why this priority**: A shortcut; the Market page works from the header without it.

**Independent Test**: Open the Central: the block shows the same cap space as the Market and links to
it.

**Acceptance Scenarios**:

1. **Given** any career, **When** the coach opens the Central, **Then** the block shows the cap space
   and whether the free agency is open.

---

### Edge Cases

- A career with no free agents shows an empty state that says so, with the filters cleared.
- An offer with a salary below the veteran or rookie minimum, or with zero or too many years, is
  refused with the reason before any interest is computed.
- A dismissed coach (RED-14) cannot offer or release until a proposal is accepted.
- Two tabs making the same offer: the second finds the player already signed and changes nothing.
- A free agent that nobody signs through the offseason stays in the pool, and his ask drops with the
  weeks without a team.
- A career that played before this feature has no free agents until an offseason or the coach releases
  some: the pool starts empty and fills from the other teams' expiring bench players and the coach's
  releases.
- Releasing a player never makes the payroll negative, and the cap space is always cap minus payroll.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The Market page MUST show, for the career's team, the payroll, the cap, the floor, the
  space left, the expiring contracts and the biggest salaries, all computed from the career's own
  players and never from another career's.
- **FR-002**: The system MUST list the career's free agents filtered by position, minimum rating and
  maximum age, best rating first, each with age, position, rating, asking salary, asking years and
  interest level.
- **FR-003**: An offer carries a salary and a number of years; the system MUST validate it against the
  minimum salary, the contract length limits, the salary cap and the roster limits (53 active plus 16
  on the practice squad) before computing interest, and MUST refuse it with a named reason when one
  fails.
- **FR-004**: Interest MUST be a pure function of the offer and the player: it rises with a salary
  above his ask, with the years he asks for, with the team's recent results and with a starting spot
  at his position; the player accepts when interest reaches a named threshold.
- **FR-005**: An accepted offer MUST make the player a member of the coach's team in the same
  transaction that checks the cap, so the cap cannot be passed by two concurrent offers.
- **FR-006**: The system MUST let the coach release a player after a confirmation that shows the cap
  space gained; the player becomes a free agent of that career, and the release is refused when it
  would leave too few players to field a lineup.
- **FR-007**: The other teams MUST sign free agents in the offseason and during the season, only
  within their cap and roster limits, deterministically for the same career and week, and MUST NOT act
  for the coach's team.
- **FR-008**: The Central MUST show a block with the cap space and the state of the free agency
  window.
- **FR-009**: Acceptance, validation and the AI's choice MUST be pure functions with named values.
- **FR-010**: The migration, if any, MUST be safe for the previous release running on the new schema
  (new tables or columns with defaults only).
- **FR-011**: Every action MUST be refused for a dismissed coach and for a career that is not the
  player's.

### Key Entities _(include if feature involves data)_

- **Free agent**: a player of a career with no team, with the asking salary and years he wants and how
  long he has been without a team.
- **Offer**: salary and years proposed by the coach to one free agent, and the answer (accepted, or
  refused with a reason).
- **Cap summary**: payroll, cap, floor, space and expiring contracts of one team in one career.
- **Market window**: whether the free agency is open, from the state of the season.

## Measurement _(mandatory)_

- **Events**: `market_viewed` (browser; tab `cap` or `free_agents`), `free_agent_offer_made` (server;
  `result` `accepted` or `refused`, `reason`, `position`), `player_released` (server; `position`).
- **Features**: `market` in `feature_used`.
- **Dashboards**: on the engagement dashboard: market views per day and tab, offers by result and
  reason, and releases per day.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: No sequence of offers, releases and AI signings ever leaves a team above the salary cap
  or above the roster limits (checked by a property-style test over many random sequences).
- **SC-002**: The same offer to the same player in the same state always gets the same answer.
- **SC-003**: Each refusal shows one reason the coach can act on (raise the salary, free cap space or
  make room in the roster).
- **SC-004**: The Cap tab and the Central block always show the same cap space.
- **SC-005**: The market of one week for 31 teams reads the career's players in a constant number of
  database reads, however many free agents exist.

## Assumptions

- The roster services that exist (`rosterService`, `salaryCapService`, `rosterValidationService`) work
  by team on the shared players table and no screen calls them; the market works by career on
  `career_players`, so it adds its own career-scoped services and leaves them alone.
- Free agents are the `career_players` rows of the career with status `free_agent` and no team; the
  pool starts empty for careers that began before this feature.
- The window is open when the season is completed, upcoming or in preseason, runs at the same rules in the regular season and is closed in the playoffs; the
  trade deadline belongs to RED-104.
- A player's ask (salary and years) comes from his rating and age with named values, and falls with
  the weeks he spends unsigned; the numbers are guesses to tune by playing.
- The AI signs at most a few players per team per week, preferring the weakest position it can afford.
- A released player's remaining salary does not count against the cap (no dead money) in this version.
- In the offseason, the other teams' non-starters whose contract ends become free agents and are open to
  every team's offers; the coach's own expiring contracts keep the automatic renewal until RED-105.
- Team names, logos and ratings in the screens are the ones already in the game; the numbers in the
  artboards are examples, the server fills the real ones.
