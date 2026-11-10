# Feature Specification: Coach job security

**Linear**: RED-14 (https://linear.app/redzonegame/issue/RED-14/cargo-confianca-do-dono-da-torcida-e-do-vestiario-demissao-e-propostas)

**Feature Branch**: `lpansarini/red-14-cargo-confianca-do-dono-da-torcida-e-do`

**Created**: 2026-11-10

**Status**: Draft

**Input**: User description: "RED-14: Cargo: confiança do dono, da torcida e do vestiário, demissão e propostas."

## Original Issue

**RED-14: Cargo: confiança do dono, da torcida e do vestiário, demissão e propostas**

Team RedzoneGame · project Modo Carreira · milestone Fase 3 · Cargo e imprensa · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Na referência, o técnico tem um cargo a defender. Diretoria, torcida e elenco avaliam o trabalho a cada jogo. Quem vai mal por muito tempo é demitido e escolhe entre propostas de outros clubes. No Endzone, nada disso existe hoje.
>
> ## Escopo
>
> - Três confianças de 0 a 100 (dono, torcida, vestiário) que sobem e descem a cada jogo, conforme o resultado e a expectativa.
> - Meta da temporada definida pela força do elenco (por exemplo, "brigar pelos playoffs" ou "reconstrução"), comparada com a posição atual.
> - Status do cargo, de estável a ameaçado, com o que está pesando na avaliação.
> - Demissão quando a confiança fica baixa por muitos jogos, ou no fim da temporada regular ("Black Monday").
> - Propostas de outros times, para seguir a carreira em outra franquia.
> - Os números aparecem na Central.
>
> ## Pronto quando
>
> - Um técnico com sequência ruim é demitido e recebe propostas.
> - Aceitar uma proposta muda o time da carreira.
> - As regras de confiança têm teste, com valores em faixas.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira" (to be drawn and shown to the
owner before `/speckit-plan`): `HqJob` (the Central block, 1440 px), `HqJobPhone` (400 px), `Job`
(the job page), `JobPhone`, `Fired` (the dismissal and offers screen) and `FiredPhone`.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See how the job is going (Priority: P1)

After each game of their team, the player sees three trust meters (owner, fans, locker room), a job
status from "Secure" to "Hot seat", the goal set for the season and what is weighing on the
evaluation. The Central shows the summary; a job page shows the history game by game.

**Why this priority**: Everything else (a dismissal, offers) depends on the player first understanding
a job they have to defend. It also stands alone: with only this story, a career already has a
visible stake in every result.

**Independent Test**: Start a career, play or advance one week, open the Central: the three meters,
the status, the goal and at least one factor are shown, and they differ from the starting values
according to the result.

**Acceptance Scenarios**:

1. **Given** a new career, **When** the player opens the Central before any game, **Then** the three
   meters show the starting value, the status is Stable and the goal shown matches the team's
   strength rank.
2. **Given** a team that was expected to win, **When** it loses at home to a weaker team, **Then**
   the owner's and the fans' trust fall by more than after a loss to a stronger team, and the loss
   is listed among the factors.
3. **Given** a game that is a win, **When** the week is recorded, **Then** no meter falls, and
   a win by a big margin lifts the locker room's trust more than a one-point win.
4. **Given** any sequence of results, **When** meters are recomputed, **Then** each stays between 0
   and 100.

---

### User Story 2 - Be dismissed (Priority: P1)

A coach who stays in trouble is dismissed: when the job score is very low for several games in a
row once the season is past its first weeks, or on "Black Monday", right after the regular season
ends, when the job score or the owner's trust is too low for the goal that was set. The player sees
a dismissal screen that says why.

**Why this priority**: It is the point of the issue; without a way out of the job, the meters mean
nothing.

**Independent Test**: Advance a career with a team that loses every week; the career is dismissed
before the end of the regular season and cannot play another game of the old team.

**Acceptance Scenarios**:

1. **Given** a job score under the dismissal line (20) for three consecutive games after week 6,
   **When** the third game is recorded, **Then** the coach is dismissed and the reason is "Losing the
   locker room and the owner".
2. **Given** the regular season has just ended and the owner's trust is under its line, **When** the
   week closes, **Then** the coach is dismissed on Black Monday, before the playoffs start for the
   other teams, and the reason says the goal was missed.
3. **Given** a coach that hit the goal or whose score is above the line, **When** the regular season
   ends, **Then** nobody is dismissed and the career goes on to the playoffs and the offseason.
4. **Given** a coach in the first six weeks, **When** results are bad, **Then** trust falls but no
   dismissal happens.

---

### User Story 3 - Choose an offer (Priority: P2)

After a dismissal, the player gets offers from other teams: three to five, each with the team, its
roster strength, last season's record, the goal the team would set and the starting trust. Accepting
one makes the career coach that team: the Central, the schedule and the roster become the new team's.

**Why this priority**: It closes the loop, but the dismissal alone (P1) is already testable.

**Independent Test**: With a dismissed career, accept an offer; the career's team is the offered
team, the Central shows it and the next game of the season is that team's.

**Acceptance Scenarios**:

1. **Given** a dismissed career, **When** the player opens the game, **Then** they are taken to the
   offers and cannot play a game until one is accepted.
2. **Given** an accepted offer, **When** the player opens the Central, **Then** it shows the new team,
   its record and the next opponent, and the three meters restart at the new team's starting value.
3. **Given** a dismissal in the middle of a season, **When** an offer is accepted, **Then** the career
   plays the new team's remaining games of the same season, and the old team plays on without the
   player.
4. **Given** the offers of one dismissal, **When** listed, **Then** none is the team that dismissed
   the coach and none repeats.

---

### User Story 4 - Know the goal and how far the team is (Priority: P3)

The goal is set before the season from the team's roster strength rank and shown with the current
position ("On track", "Behind", "Ahead"), compared with the wins the team was expected to have.

**Why this priority**: The goal feeds the other stories, but a fixed goal would already work; making
it readable is the refinement.

**Independent Test**: For the strongest and the weakest team, the goals differ (contend for the
title against rebuild), and a team above its expected wins shows "Ahead".

**Acceptance Scenarios**:

1. **Given** the 32 teams of a season, **When** goals are set, **Then** every team has one, and the
   strongest teams get "Contend for the title" and the weakest "Rebuild".
2. **Given** a team with more wins than expected at that week, **When** the Central is shown,
   **Then** the goal reads "Ahead".

---

### Edge Cases

- A tie counts as half a win for expectation and moves no meter by more than a small amount.
- A bye week changes nothing and a week that is not recorded yet does not move the meters twice
  when the week is recorded again.
- Dismissal while the player has a live game open: the game finishes and counts; the dismissal is
  decided after its result is recorded.
- A dismissal in the last regular week: Black Monday applies and the mid-season rule does not fire
  a second time.
- A career that was dismissed and accepted an offer is dismissed again: the rules apply again to
  the new team, from its starting values.
- A career that ends the playoffs early (the team did not make them) still goes to the offseason as
  today; Black Monday is decided when the regular season ends, before that.
- Existing careers started before this feature get starting values the first time they are read,
  and no dismissal is decided for games already played.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Each career MUST have three trust values (owner, fans, locker room), each from 0 to
  100, starting at 60 for a new career and 50 after accepting an offer.
- **FR-002**: Recording a game of the career's team MUST update the three values once, from the
  result, the margin, the opponent's strength, whether the game was at home and the goal; recording
  the same game again MUST NOT update them again.
- **FR-003**: The owner's trust MUST weigh most the result against the goal; the fans' trust MUST
  weigh the result and home games; the locker room's MUST weigh the margin and the streak.
- **FR-004**: The system MUST set a season goal for the career's team from the rank of its roster
  strength among the 32 teams: "Contend for the title" (rank 1-6), "Make the playoffs" (7-16),
  "Finish above .500" (17-26), "Rebuild" (27-32).
- **FR-005**: The system MUST derive a job score from the three values (owner 50%, fans 25%, locker
  room 25%) and a status from it: Secure (70 or more), Stable (50-69), Under pressure (35-49),
  Hot seat (under 35).
- **FR-006**: The Central MUST show the three values, the status, the goal with the position
  ("Ahead", "On track", "Behind") and the biggest factors of the last games; a job page MUST show
  the history by game.
- **FR-007**: The coach MUST be dismissed when the job score is under 20 after three consecutive
  games from week 7 on, or on Black Monday when the job score is under 30 or the owner's trust is
  under 20 with a goal of "Make the playoffs" or higher; nobody is dismissed in weeks 1-6.
- **FR-008**: A dismissal MUST record its week, its reason and the values at that moment, and MUST
  keep the career's history (games, stats and past trust) readable.
- **FR-009**: A dismissed career MUST receive between three and five offers from other teams, chosen
  from teams other than the one that dismissed the coach, with distinct teams.
- **FR-010**: A dismissed career MUST NOT be able to play, simulate or advance a week until an offer
  is accepted.
- **FR-011**: Accepting an offer MUST make the career's team the offered team, keep the season and
  the league's standings, and reset the three values to the new starting value.
- **FR-012**: The rules MUST live in one place, with their thresholds as named values the tests read,
  and MUST NOT call the database from the pure rule functions.
- **FR-013**: The migrations MUST be safe for the previous release running on the new schema: only
  new tables or nullable and defaulted columns, and readers that tolerate careers without trust
  rows.

### Key Entities _(include if feature involves data)_

- **Job standing**: a career's three trust values after each of its games, with the game, the week
  and the factors that moved them.
- **Season goal**: the goal of a career's team for a season and the wins expected from it.
- **Dismissal**: the moment the coach lost the job: week, reason and values; ends the stint with a
  team.
- **Job offer**: a team that offers the job to a dismissed career, with the data shown to choose it,
  and whether it was accepted.

## Measurement _(mandatory)_

- **Events**: `job_status_viewed` (browser; source `central` or `job_page`, status), `coach_dismissed`
  (server; reason `losing_streak` or `black_monday`, week, job score, goal), `job_offer_accepted`
  (server; position of the offer in the list, strength rank gap, week).
- **Features**: `job_security` in `feature_used`.
- **Dashboards**: on the engagement dashboard, dismissals by reason and by week, offers accepted by
  strength rank gap, and the status shown (viewed) by day.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: With a simulated full season of every team, about 8% to 25% of the coaches are
  dismissed in the season, never in weeks 1-6 (the automated test only guards 3% to 38%, since one
  simulated season is noisy).
- **SC-002**: A team that loses every game is dismissed before the regular season ends in 100% of
  runs; a team that wins every game is dismissed in none.
- **SC-003**: The three values stay between 0 and 100 in every game of a simulated season.
- **SC-004**: A dismissed career accepts an offer and plays its next game as the new team in the
  same session, without leaving the game.
- **SC-005**: The Central shows the job block with at most two extra database reads (the season goal
  and the latest standings), however many games were played.

## Assumptions

- A career has one coach (the player); other teams keep no coach, so only the player is dismissed.
- "Roster strength" is the lineup strength already used in the Central (`lineupStrength`).
- The thresholds in FR-007 and the starting values are first guesses to tune by playing, and live in
  named constants like the news thresholds.
- A dismissed player cannot stay without a team: the offers must be answered, and there is no
  unemployment.
- Dismissals of other teams' coaches and the news item for a dismissal (RED-16 left them out) are out
  of scope and can be a follow-up issue.
- The press conferences (RED-15) will move the trust values later; this issue leaves the hook, not the
  rule.
