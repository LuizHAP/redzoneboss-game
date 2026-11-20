# Feature Specification: Contract renewals

**Linear**: RED-105 (https://linear.app/redzonegame/issue/RED-105/mercado-renovacao-de-contratos)

**Feature Branch**: `lpansarini/red-105-mercado-renovacao-de-contratos`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "RED-105: Mercado: renovação de contratos. The coach negotiates the contracts that end this season, with a salary and years offer, the player accepting or refusing by interest, the cap validating, and who is not renewed going to free agency."

## Original Issue

**RED-105: Mercado: renovação de contratos**

Team RedzoneGame · project Modo Carreira · milestone Fase 4 · Mercado · label Feature · parent RED-17 ·
created 2026-11-11 · no comments.

> ## Contexto
>
> Saiu da RED-17 (Mercado) ao fatiar o escopo. Hoje, na offseason, o contrato que vence é renovado sozinho, com o mesmo salário (`renewContract`). A RED-17 mostra os contratos que vencem na tela de cap. Esta issue traz a negociação.
>
> ## Escopo
>
> - Renovar os contratos que vencem na temporada, com proposta de salário e anos.
> - O jogador aceita ou recusa conforme o interesse.
> - Quem não é renovado vai para a free agency.
> - Validação pelo teto.
>
> ## Pronto quando
>
> - Dá para renovar um contrato sem passar do teto, e quem fica sem renovar entra na free agency.
> - As regras de aceite têm teste.
> - Tela nova: artboards no canvas antes do plan.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", drawn by this issue from x=30000
and shown to the owner before `/speckit-plan`: `Renewals · página` (the cap strip, the list of
expiring contracts and the offer panel; the Tweaks switch the window open or closed and the theme),
`Iniciar a temporada com jogadores saindo` (the warning with who leaves), `HQ · bloco de renovações`
and the phone versions (`Renewals · celular`, `HQ · renovações, celular`). The offer panel follows
`Market · Proposta e resultados` (RED-17). The Renewals tab in the career bar, after Market, is
described in the canvas note and not drawn. Added after the first browser pass, on the owner's
decision: `Market · Free agents recomendados` and `Draft · board com recomendados` (the week 1 box, the
Recommended view and the need badges).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Renew a player who is leaving (Priority: P1)

When the season ends, the coach opens Renewals and sees every player of his team whose contract ends:
name, position, rating, age, current salary, and what the player asks for (salary and years). He picks
one, types a salary and a number of years, and the player answers at once: accepted, or refused with
how interested he is (cold, warm or hot). On accepting, the new contract replaces the old one and
starts with the next season.

**Why this priority**: It is the point of the issue; without it the coach cannot keep his players.

**Independent Test**: With a player whose contract ends, offer his asked salary and years: the player
accepts, and after the next season starts he is still on the team with the new salary and years.

**Acceptance Scenarios**:

1. **Given** a player of the coach's team whose contract ends, **When** the coach offers a salary and
   years whose interest reaches the acceptance level, **Then** the player accepts and the new
   contract is saved for the next season.
2. **Given** the same player, **When** the coach offers less and the interest falls below the
   acceptance level, **Then** the player refuses, the answer shows his interest level, and nothing
   changes.
3. **Given** a refusal, **When** the coach raises the offer, **Then** he may try again as many times as
   he wants while the window is open.
4. **Given** an accepted renewal, **When** the list is read, **Then** the player shows as renewed with
   the new salary and years and cannot be offered again.
5. **Given** a salary below the league minimum or years outside the allowed range, **When** the coach
   submits, **Then** it is refused before the player answers, with the reason.

---

### User Story 2 - The cap holds (Priority: P1)

The coach sees the cap space his team will have when the new contracts start: next season's payroll
(the contracts that continue plus the renewals already made) against the salary cap. A renewal that
would take it above the cap is refused with how much is missing. He can free space by releasing a
player or by renewing someone else for less.

**Why this priority**: The issue says it cannot go over the cap; it is the rule that makes renewing a
decision.

**Independent Test**: With little cap space, offer a salary above it: the offer is refused with the
missing amount even though the player would accept it.

**Acceptance Scenarios**:

1. **Given** the next season's payroll plus the offer would exceed the cap, **When** the coach
   submits, **Then** it is refused with the amount missing, and the player is not asked.
2. **Given** the coach releases a player or renews another for less, **When** he offers again,
   **Then** the cap space shown is the new one.
3. **Given** a renewal is accepted, **When** the next offer is checked, **Then** the cap space already
   counts it.

---

### User Story 3 - Who is not renewed goes to free agency (Priority: P1)

When the coach starts the next season, every player of his team whose contract ended and was not
renewed leaves the team and enters the free agent pool as any other free agent, with his asking
contract. The coach can still offer him a contract through the free agency like any other player. The
start of the next season warns how many players are about to leave.

**Why this priority**: The issue's second "done" criterion, and it replaces today's automatic
renewal.

**Independent Test**: Leave one expiring player unrenewed and start the next season: he is no longer on
the roster, is in the free agent pool, and his roster slot is empty.

**Acceptance Scenarios**:

1. **Given** a player with an ending contract and no renewal, **When** the coach starts the next
   season, **Then** he becomes a free agent of the career, off the roster and the depth chart.
2. **Given** the coach is about to start the next season with players not renewed, **When** he asks
   to start it, **Then** he is shown how many will leave and may go back to Renewals before
   confirming.
3. **Given** a player who left, **When** the coach opens the free agency, **Then** he is listed with
   his asking contract and can be signed by any team under the rules of the free agency.
4. **Given** the admin fast forward, **When** it passes through the offseason, **Then** the coach's
   team keeps its players renewed as before, because nobody is there to decide.
5. **Given** the players who left take the roster under 46 active players or leave it without a QB,
   a K or a P, **When** the coach kicks off, simulates or advances week 1, **Then** it is refused with
   what is missing, and the Market shows the same in a week 1 box with a Recommended view of the free
   agents who fill the gaps; the draft board recommends the prospects the same way.
6. **Given** the coach started the next season and left the draft open, **When** the admin fast
   forward plays week 1, **Then** it completes the draft first.

---

### User Story 4 - See what is ending (Priority: P2)

The Central shows a Renewals block while the window is open: how many contracts end, how many are
renewed, the cap space next season, and a link to the screen. The career bar shows a Renewals tab in
the same period. The cap screen from the free agency already lists the contracts that end and now
links each to Renewals.

**Why this priority**: It makes the window found, but the screen works without it.

**Independent Test**: At the end of a season the Central shows the block with the counts; after the
next season starts the block and the tab are gone.

**Acceptance Scenarios**:

1. **Given** the season is complete and the coach has contracts ending, **When** he opens the
   Central, **Then** the block shows the count to renew, the count renewed and the next season's cap
   space.
2. **Given** the next season has started, **When** the Central is read, **Then** the block and the tab
   do not show.

---

### Edge Cases

- A player's interest depends on the team's record, whether he starts at his position, the money and
  the years; the same offer can be accepted by one player and refused by another.
- A player of the coach's team who retires in the offseason is not offered renewal; retirement is
  decided when the next season starts and he leaves the list then.
- A contract of more than one year left is not in the list; it just loses a year as today.
- A dismissed coach cannot renew; the new team's coach sees his own team's ending contracts.
- A career whose next season already started before this feature keeps its contracts as they are; the
  list is empty and nothing waits.
- Two requests to renew the same player at the same time: only one contract is saved.
- A player the coach released before the window is not in the list.
- The roster over the limits is not a reason to refuse a renewal; the cuts happen before week 1 as
  today. A roster under them (46 active, a QB, a K and a P, the release rule of RED-17) holds week 1
  until the coach signs free agents or drafts; it is checked only before week 1 closes.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST list the players of the coach's team whose contract ends this season,
  with position, rating, age, current salary and the contract the player asks for.
- **FR-002**: The system MUST let the coach offer a salary and a number of years to each of them while
  the window is open.
- **FR-003**: The system MUST decide the player's answer by his interest, reusing the free agency's
  rule, and show the level (cold, warm or hot) when he refuses.
- **FR-004**: The system MUST refuse an offer below the league minimum salary or with years outside the
  allowed range before the player answers.
- **FR-005**: The system MUST refuse an offer that would take next season's payroll above the salary
  cap, with the amount missing, before the player answers.
- **FR-006**: The system MUST save an accepted renewal so it starts with the next season, replacing the
  ending contract, and count it in the next season's payroll at once.
- **FR-007**: The system MUST NOT renew the coach's players automatically when the coach starts the next
  season; an expiring contract with no renewal ends and the player becomes a free agent of the career.
- **FR-008**: The system MUST warn how many players will leave before the next season starts and let the
  coach go back.
- **FR-009**: The system MUST keep renewing the coach's team automatically in the admin fast forward.
- **FR-010**: The system MUST leave the other teams as they are: their rules for ending contracts do not
  change.
- **FR-011**: The window MUST open when the season is complete and close when the next season starts;
  outside it the actions are refused.
- **FR-012**: The system MUST refuse a renewal for a player who is not on the coach's team, whose
  contract does not end, or who was already renewed.
- **FR-013**: The system MUST save every renewal when it is made, so the coach can leave and come back to
  the same list.
- **FR-014**: The system MUST show the Renewals block in the Central and the tab in the career bar only
  while the window is open and the coach has contracts ending.
- **FR-015**: The system MUST send the analytics events the Measurement section names and add them to the
  engagement dashboard.
- **FR-016**: The system MUST NOT break a career whose next season started before this release.
- **FR-017**: The system MUST refuse the kickoff, the simulation and the advance of week 1 while the
  coach's roster has fewer than 46 active players or no active QB, K or P, saying what is missing,
  and the admin fast forward MUST complete an open draft before it plays week 1.
- **FR-018**: The Market's free agents MUST offer a Recommended view listing the free agents at the
  positions the roster lacks (what week 1 needs first, then missing starters, then backups), with a
  badge on each, and a week 1 box saying what is missing; the draft board MUST mark and recommend the
  prospects the same way.

### Key Entities

- **Expiring contract**: a player of the coach's team with one year left when the season is complete;
  carries his asking contract and, once renewed, the new salary and years.
- **Renewal**: the accepted new contract of an expiring player, saved when made and applied when the
  next season starts.
- **Next season's payroll**: the contracts that continue plus the renewals made, against the cap.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A coach renews a player in under 30 seconds from opening the screen.
- **SC-002**: No renewal ever takes a team's payroll above the cap.
- **SC-003**: The same offer to the same player in the same state always gets the same answer.
- **SC-004**: After the next season starts, 100% of the coach's players not renewed are in the free agent
  pool and none is left on the roster with an ended contract.
- **SC-005**: The acceptance rules are covered by tests that fail when a weight, the cap check or the
  window is changed.

## Measurement _(mandatory)_

- `renewals_viewed` (browser): `state` is `open` or `closed`.
- `renewal_offered` (server): `result` is `accepted`, `refused` or `invalid`; `interest` is the level.
- `renewal_players_left` (server): `count` of players who left when the next season started.
- Features counted by `feature_used`: `renewals`, `central.renewals`, `market.recommended`,
  `draft.recommended`.
- Dashboard: engagement dashboard gets a chart of offers by result and one of the players who left per
  season.

## Assumptions

- The acceptance rule is the one the free agency already has (money, years, record, starter weights);
  weights and the asking contract are named values to tune by playing.
- The asking contract of a renewing player is the free agent asking contract without the weekly drop
  for unsigned players.
- The window opens when the season is complete, the same moment the offseason can start, and the
  free agency window is open then too (`open`).
- The offseason stays one step ("Start the next season"), as the draft spec decided; renewals happen
  before that click, so they come before the draft.
- Only the coach's team negotiates. The other teams keep the rules RED-17 gave them: bench players whose
  contract ends leave, the others are renewed as today.
- A new contract starts with the next season; the current season's salary does not change.
- Contract extensions of players with more than one year left, signing bonuses, franchise tags and
  agents are out.
- Draft picks and trades are RED-104; scouting is a later issue.
