# Feature Specification: Player trades

**Linear**: RED-104 (https://linear.app/redzonegame/issue/RED-104/mercado-trocas-com-os-outros-31-times)

**Feature Branch**: `lpansarini/red-104-mercado-trocas-com-os-outros-31-times`

**Created**: 2026-11-20

**Status**: Draft

**Input**: User description: "RED-104: Mercado: trocas com os outros 31 times. The coach proposes player trades to any of the other 31 teams from the Market, each side's cap and roster size are checked, the AI accepts or refuses by the value of the players and also proposes trades, and trades close at a deadline in the middle of the season."

## Original Issue

**RED-104: Mercado: trocas com os outros 31 times**

Team RedzoneGame · project Modo Carreira · milestone Fase 4 · Mercado · label Feature · split from RED-17 ·
created 2026-11-11 · no comments.

> ## Contexto
>
> Saiu da RED-17 (Mercado) ao fatiar o escopo. A RED-17 entrega o cap, a free agency, dispensar e a IA dos outros times contratando. Esta issue traz as trocas.
>
> ## Escopo
>
> - Propor troca de jogadores com cada um dos outros 31 times, pela tela do Mercado.
> - Validação pelo teto dos dois lados e pelo tamanho do elenco (53 mais 16 no practice squad).
> - A IA aceita ou recusa pelo valor dos jogadores trocados, e também propõe trocas.
> - Prazo de trocas no meio da temporada.
>
> ## Pronto quando
>
> - Dá para propor e fechar uma troca sem estourar o teto de nenhum dos times.
> - As regras de aceite e de validação têm teste.
> - Tela nova: artboards no canvas antes do plan.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", drawn by this issue from x=34600
and shown to the owner before `/speckit-plan`: `Market · Trades` (the third Market tab: the deadline
strip, the AI offers with Accept trade and Decline, Propose a trade with the team picker, both rosters
with checkboxes, both teams' cap space, payroll and active count after the trade, and the answer; the
Tweaks switch the result, the deadline state and the theme), `HQ · propostas de troca` and the phone
versions (`Market · Trades, celular`, `HQ · propostas de troca, celular`). The answer banner follows
`Market · Proposta e resultados` (RED-17). As in the free agency, the value the AI sees is not shown
before the trade is sent.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Propose a trade and close it (Priority: P1)

In the Market, the coach opens Trades and picks one of the other 31 teams. He sees his roster and the
other team's roster, each player with position, rating, age, salary and years left. He picks one or
more of his players to give and one or more of theirs to receive, sees how the trade changes both
teams' cap space and roster size, and sends it. The other team answers at once: it accepts and the
players change teams, or it refuses and says how far the offer is from what it wants (far, close).

**Why this priority**: It is the point of the issue and its first "done" criterion.

**Independent Test**: Offer a clearly favourable trade to an AI team (a better player for a worse one
at a position the AI needs): it accepts, and both rosters show the players on their new teams with the
same contracts.

**Acceptance Scenarios**:

1. **Given** a valid trade whose value reaches what the other team wants, **When** the coach sends it,
   **Then** the other team accepts and every player in it moves to his new team with his contract
   unchanged.
2. **Given** a valid trade whose value falls short, **When** the coach sends it, **Then** the other team
   refuses, the answer says how far it is (far or close), and nothing changes.
3. **Given** a refusal, **When** the coach changes the players, **Then** he may send again as many times
   as he wants while trades are open.
4. **Given** an accepted trade, **When** the coach opens his roster and depth chart, **Then** the
   players he gave are gone, the players he received are there, and the depth chart has no empty
   starter where a starter left.
5. **Given** the same trade in the same state, **When** it is sent twice, **Then** it gets the same
   answer.

---

### User Story 2 - Neither team breaks the cap or the roster (Priority: P1)

Before the other team is asked, the trade is checked for both teams: each payroll after the trade must
stay at or under the salary cap, each roster must fit 53 active players plus 16 on the practice squad,
and each team must keep what it needs to play (46 active players, a QB, a K and a P). A trade that
breaks any of these is refused with the team and the reason (and the amount missing, for the cap).

**Why this priority**: The issue's "done" criterion says no team goes over the cap; without the roster
checks a trade could leave a team unable to play its next game.

**Independent Test**: Build a trade that takes the other team above the cap: it is refused with that
team's missing amount even though the value would be accepted.

**Acceptance Scenarios**:

1. **Given** a trade that takes either team's payroll above the cap, **When** the coach sends it,
   **Then** it is refused with which team and how much is missing, and the other team is not asked.
2. **Given** a trade that leaves either team with more players than 53 active plus 16 on the practice
   squad, **When** the coach sends it, **Then** it is refused with which team is over.
3. **Given** a trade that leaves either team with fewer than 46 active players or without an active QB,
   K or P, **When** the coach sends it, **Then** it is refused with what that team would lack.
4. **Given** a trade with no player on one side, a player who is not on the named team, or the same
   player twice, **When** it is sent, **Then** it is refused before the other team is asked.

---

### User Story 3 - The trade deadline (Priority: P1)

Trades are open in the offseason and during the regular season until the deadline, the end of week 9
of 18. After the deadline and through the playoffs, trades are closed until the season is complete.
The Trades tab says when the deadline is and, in the deadline's week, that it closes after this week's
games.

**Why this priority**: It is in the issue's scope and decides when every other rule applies.

**Independent Test**: Advance past week 9 and send a trade: it is refused because the deadline passed,
and the tab shows trades closed until the season ends.

**Acceptance Scenarios**:

1. **Given** the season is in week 9 or earlier of the regular season, or complete, **When** the coach
   sends a valid trade, **Then** it is answered.
2. **Given** week 9 is over, or the playoffs are on, **When** the coach sends a trade, **Then** it is
   refused because trades are closed.
3. **Given** the deadline passes, **When** an AI proposal is still waiting, **Then** it expires and can
   no longer be accepted.
4. **Given** either team has a game in progress, **When** the coach sends or accepts a trade, **Then**
   it is refused until the game ends.

---

### User Story 4 - The AI proposes trades (Priority: P2)

While trades are open, other teams sometimes propose a trade to the coach: a player of theirs for one
of his, built by the same value rule they use to answer. The proposals show in the Trades tab, and the
Central shows how many wait. The coach accepts (the same checks run again, then the players move) or
declines. A proposal expires after the next week is played, or at the deadline.

**Why this priority**: The issue asks for it, but the coach's own proposals work without it.

**Independent Test**: Advance a week while trades are open with a seed that makes an AI team propose:
the proposal shows; accepting it moves the players; declining it removes it.

**Acceptance Scenarios**:

1. **Given** trades are open, **When** a week is played, **Then** some AI teams may propose one trade
   each to the coach, and a seed always produces the same proposals.
2. **Given** a waiting proposal, **When** the coach accepts it and it still passes the cap and roster
   checks, **Then** the players move; **when** it no longer passes, **Then** it is refused with the
   reason and removed.
3. **Given** a waiting proposal, **When** the coach declines it, **Then** it is removed and nothing
   changes.
4. **Given** a proposal involving a player who changed teams or left since, **When** the coach opens
   the list, **Then** it is gone.
5. **Given** the Central, **When** proposals wait, **Then** it shows how many and links to the Trades
   tab.

---

### Edge Cases

- The AI never trades a player it just received from the coach back in the same week.
- A trade that empties a starter slot on the coach's depth chart fills it with the next player at that
  position; a received player goes to the end of his position's depth chart.
- A received player goes to the active roster when there is room, else to the practice squad; the
  roster check counts him there.
- A trade with the coach's own team, or with a team that is not in the career, is refused.
- A dismissed coach cannot trade; the new team's coach trades with his own roster.
- The admin fast forward makes no trades for the coach and lets AI proposals expire.
- Two requests that trade the same player at the same time: only one trade is saved.
- A player in the last year of his contract can be traded; his contract ends with the season as
  before (RED-105 renewals apply to his new team).
- Rookies drafted this offseason can be traded once they are on a roster.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST let the coach propose a trade to any of the other 31 teams of his career,
  giving one or more of his players for one or more of theirs.
- **FR-002**: The system MUST show both rosters with position, rating, age, salary and years left, and
  the effect of the trade on both teams' cap space and roster size before it is sent.
- **FR-003**: The system MUST refuse, before the other team answers, a trade that takes either team's
  payroll above the salary cap (with the team and the amount missing), that leaves either team over 53
  active plus 16 practice squad players, or under 46 active players or without an active QB, K or P.
- **FR-004**: The system MUST refuse a trade with an empty side, a player not on the named team, a
  repeated player, the coach's own team, or a team outside the career.
- **FR-005**: The system MUST decide the AI team's answer by comparing the value of the players it
  receives with the value of those it gives, where a player's value depends on his rating, age,
  position, contract and how much the receiving team needs his position; it MUST show how far a
  refused offer is (far or close).
- **FR-006**: The system MUST give the same answer to the same trade in the same state.
- **FR-007**: On an accepted trade, the system MUST move every player to his new team with his contract
  unchanged, update both payrolls and both depth charts at once, and save it as one change.
- **FR-008**: Trades MUST be open in the offseason (season complete, before the next one starts) and in
  the regular season through the deadline week, and closed after the deadline and in the playoffs.
- **FR-009**: The deadline MUST be the end of week 9 of the regular season, kept as a named value.
- **FR-010**: The system MUST refuse to send or accept a trade while either team has a game in
  progress.
- **FR-011**: While trades are open, the system MUST let AI teams propose trades to the coach after a
  week is played, deterministically by seed, at most one waiting proposal per AI team.
- **FR-012**: The system MUST let the coach accept or decline an AI proposal; accepting runs the same
  checks as FR-003 and FR-004 again.
- **FR-013**: AI proposals MUST expire after the next week is played, at the deadline, or when a player
  in them changes team or leaves.
- **FR-014**: The Central MUST show how many AI proposals wait while there are any, with a link to the
  Trades tab.
- **FR-015**: The admin fast forward MUST NOT trade for the coach.
- **FR-016**: The system MUST send the analytics events the Measurement section names and add them to
  the engagement dashboard.

### Key Entities

- **Trade**: two teams of the same career, the players each gives, when it was made and whether the
  coach or the AI proposed it.
- **Trade proposal**: a trade an AI team offers the coach, waiting until accepted, declined or expired.
- **Player value**: what a player is worth to a given team, from his rating, age, position, contract
  and the team's need at his position.
- **Trade deadline**: the last regular season week in which trades are open.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A coach builds and sends a trade in under 1 minute from opening the Trades tab.
- **SC-002**: No trade ever takes a team above the cap or outside the roster limits.
- **SC-003**: The same trade in the same state always gets the same answer.
- **SC-004**: After a trade, 100% of the players are on their new team, with the same contract, and
  neither depth chart has an empty starter slot that the roster can fill.
- **SC-005**: The acceptance and validation rules are covered by tests that fail when a value weight,
  the cap check, a roster limit or the deadline is changed.

## Measurement _(mandatory)_

- `trade_proposed` (server): `result` is `accepted`, `refused` or `invalid`; `reason` for an invalid
  one; `gap` (`far` or `close`) for a refused one; `players_given` and `players_received` counts.
- `trade_proposal_answered` (server): `answer` is `accepted`, `declined` or `invalid`.
- Features counted by `feature_used`: `market.trades`, `central.trade_proposals`.
- Dashboard: the engagement dashboard gets a chart of the coach's trades by result and one of the AI
  proposals by answer.

## Assumptions

The owner confirmed on 2026-11-20: players only, the deadline after week 9, and the AI answering and
proposing to the coach with no trades among AI teams.

- Only players are traded. Draft picks, cash and conditional terms are out; the draft keeps no future
  picks to trade.
- AI teams do not trade among themselves; only trades involving the coach's team exist.
- The value rule and its weights (rating, age, position price, contract, need) and the acceptance
  margin are named values to tune by playing; position prices reuse the free agency's.
- The cap check uses the current season's payroll during the season and next season's payroll (the
  contracts that continue plus renewals) in the offseason, as RED-105 does.
- A traded contract keeps its salary and years; there is no dead money for the team that trades a
  player away.
- The deadline is "after week 9 of 18", the middle of the regular season, as the issue asks.
- The AI proposes to the coach only after a week is played, so proposals come in the regular season up
  to the deadline; in the offseason only the coach proposes.
- A proposal is one player for one player; the coach's own proposals can have several players a side.
