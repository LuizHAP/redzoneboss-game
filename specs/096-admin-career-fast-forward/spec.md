# Feature Specification: Admin fast-forwards a career through real weeks

**Linear**: RED-96 (https://linear.app/redzonegame/issue/RED-96/admin-avancar-uma-carreira-simulando-as-semanas-de-verdade)

**Feature Branch**: `lpansarini/red-96-admin-avancar-uma-carreira-simulando-as-semanas-de-verdade`

**Created**: 2026-10-27

**Status**: Draft

**Input**: User description: "RED-96: Admin: avançar uma carreira simulando as semanas de verdade"

## Original Issue

**RED-96: Admin: avançar uma carreira simulando as semanas de verdade**

Team RedzoneGame · project Fundação técnica · no milestone · label Feature · no priority · created
2026-10-26 · no comments.

> ## Contexto
>
> Para validar o RED-12 em produção (2026-10-26), a carreira do dono foi adiantada até a semana 17
> com SQL no SQL Editor: placares inventados, sem estatísticas de jogador nem play-by-play, e a
> campanha só se corrigiu no avanço seguinte. Validar funcionalidades de temporada com dados reais
> precisa de um caminho seguro.
>
> ## Escopo
>
> - Página no `/admin` para uma carreira: escolher o alvo (até a semana N, fim da temporada
>   regular, Super Bowl, próxima temporada) e avançar.
> - Cada semana passa pelo caminho real do avanço: os jogos simulados pelo engine, finalizados com
>   estatísticas e play-by-play, a semana fechada. Uma semana por chamada, em sequência, com o
>   progresso na tela, sem chegar perto do limite de tempo das funções.
> - Enquanto roda, a carreira fica em estado "simulando": o dono da carreira vê uma tela de espera
>   e o jogo recusa jogadas e avanços. Ao terminar ou falhar, volta ao normal.
> - Cada uso fica registrado (admin, carreira, semana inicial e final) como evento de admin.
> - Uso pensado para carreiras de teste; numa carreira de usuário, pedir confirmação explícita.
>
> ## Pronto quando
>
> - Uma carreira de teste vai da semana 1 ao início da temporada seguinte pelo admin, com
>   estatísticas e campanhas iguais às de avançar pela Central.
> - O dono da carreira não consegue jogar nem avançar enquanto ela é simulada.
> - Uma falha no meio deixa a carreira na última semana fechada e utilizável.

The owner also floated, on 2026-10-26, advancing a career to a _scenario_ and not only to a week
(see FR-003).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Fast-forward a test career to a point in its calendar (Priority: P1)

An admin opens a career in `/admin`, picks where it should stop (after week N of the regular
season, the end of the regular season, the end of the Super Bowl, or the start of the next season)
and starts. The page plays one week at a time, the way a player who kicks off and presses Sim to
End and then advances would, and shows each week as it closes. When it reaches the target the
career is left there, with standings, player stats, box scores and the team's play-by-play exactly
as if it had been played from the Central.

**Why this priority**: it replaces the SQL shortcut that left invented scores and no stats; every
season feature needs this to be validated with real data.

**Independent Test**: start a career on a test account, fast-forward it to the start of the next
season, and compare its standings, team record and player season stats with what the same weeks
give when advanced from the Central.

**Acceptance Scenarios**:

1. **Given** a career at week 1, **When** the admin fast-forwards to "after week 5", **Then** weeks
   1–5 are closed, the career shows week 6, and each of the team's five games has a full
   play-by-play, a box score and player stats.
2. **Given** a career in the regular season, **When** the admin fast-forwards to "end of the regular
   season", **Then** the playoffs are seeded and the career stops at the Wild Card week, before any
   playoff game.
3. **Given** a career anywhere in the season, **When** the admin fast-forwards to "end of the Super
   Bowl", **Then** every playoff round is played, the champion is recorded and the season is
   completed.
4. **Given** a career anywhere in the season, **When** the admin fast-forwards to "start of the next
   season", **Then** the offseason runs and the career stands at week 1 of the next season.
5. **Given** a fast-forward in progress, **When** each week closes, **Then** the page shows that
   week's number and the team's result before the next week starts.
6. **Given** a target the career has already passed, **When** the admin picks it, **Then** the page
   refuses it and says where the career stands.

---

### User Story 2 - The career's owner cannot play while it is being fast-forwarded (Priority: P1)

While the fast-forward runs, the career is marked as being simulated. Its owner, opening any game
screen, sees a waiting screen that says the career is being updated, and every play, kickoff,
advance or roster change the owner sends is refused. When the run ends, or fails, the career is
usable again.

**Why this priority**: an owner playing while weeks are being advanced would corrupt the week the
run is closing.

**Independent Test**: start a fast-forward on a career and, while it runs, open the career's
Central as its owner and try to kick off and to advance; both are refused and the waiting screen
shows. After the run, both work.

**Acceptance Scenarios**:

1. **Given** a career being fast-forwarded, **When** its owner opens a game screen, **Then** the
   owner sees the waiting screen instead of the screen.
2. **Given** a career being fast-forwarded, **When** its owner sends a play, kickoff, advance,
   simulate or roster action, **Then** it is refused with a message that the career is being
   updated, and nothing changes.
3. **Given** a fast-forward that finished, **When** the owner reloads, **Then** the Central shows
   the career at its new week and every action works.
4. **Given** a fast-forward whose admin closed the page mid-run, **When** a short time passes with
   no week closing, **Then** the career stops being marked as simulated and is usable again at its
   last closed week.

---

### User Story 3 - A failure leaves the career usable (Priority: P2)

If a week fails mid-run, the run stops, the career stays at the last week that closed, the mark is
lifted, and the page shows which week failed and why. Running again continues from there.

**Why this priority**: the issue's third done-criterion; without it a failed run strands a
career.

**Independent Test**: make one week's advance fail (in a test), and check that the career stands
at the previous closed week, is not marked as simulated, and can be advanced again.

**Acceptance Scenarios**:

1. **Given** a run to week 10 whose week 7 fails, **When** it stops, **Then** weeks 1–6 are closed,
   the career shows week 7 with no game half-played, it is not marked as simulated, and the page
   names week 7 and the error.
2. **Given** that stopped career, **When** the admin runs again to week 10, **Then** it continues
   from week 7.

---

### User Story 4 - Careers of real players need explicit confirmation, and every run is logged (Priority: P2)

The page lists careers with their owner, team, season and week. A career whose owner is an admin
counts as a test career and runs straight away; any other career asks the admin to confirm
explicitly, naming the owner, before it starts. Every run is recorded with who ran it, which
career, and the week it started and ended at.

**Why this priority**: the tool can rewrite a real player's season; it must be deliberate and
traceable.

**Independent Test**: start a run on a non-admin player's career and check the confirmation is
required; after any run, check the recorded event carries admin, career, start and end weeks.

**Acceptance Scenarios**:

1. **Given** a career owned by a non-admin player, **When** the admin starts a run, **Then** the
   page asks for explicit confirmation naming the owner, and nothing runs until confirmed.
2. **Given** a career owned by an admin, **When** the admin starts a run, **Then** it starts with no
   extra confirmation.
3. **Given** any run that ends (target reached, failure or abandoned), **When** it ends, **Then**
   one admin event records the admin, the career, the start week, the end week and how it ended.

### Edge Cases

- The career's current week has a live game in progress (the owner was mid-game): the run refuses
  to start and says so.
- The team has a bye week: the week still closes and the run moves on.
- The team is eliminated, or misses the playoffs, before a playoff target: the remaining rounds are
  still played to the target, as "simulate the rest" does.
- Two admins start a run on the same career: the second is refused while the first holds the mark.
- A career that has ended (`ended`) is not listed.
- The career's season was already completed: only "start of the next season" is offered.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Admins MUST be able to list active careers with owner, team, season year, stage and
  current week, and open one in `/admin`.
- **FR-002**: Admins MUST be able to pick a target: after week N of the regular season, end of the
  regular season (playoffs seeded, before the Wild Card), end of the Super Bowl (season completed),
  or start of the next season (week 1 of the next year). Targets already passed MUST be refused.
- **FR-003**: Targets are points in the calendar only. Steering a result (a scenario such as "team
  eliminated in the Wild Card") is out of scope: every game is played by the engine as in normal
  play, so the team reaches whatever result it earns. Scenarios are left for a later spec (owner,
  2026-10-27).
- **FR-004**: Each week MUST be played through the same path a player takes: the team's own game
  kicked off and played out by the engine with its full play-by-play, the week's other games
  decided and revealed as in a live week, then the week advanced and closed with standings and
  stats. Playoff weeks, the offseason and the next season MUST use the same functions the Central
  uses.
- **FR-005**: The run MUST advance one week per server call, in sequence, each call well under the
  platform's function time limit, and the page MUST show progress after each week.
- **FR-006**: While a run is active, the career MUST be marked as being simulated; the owner's game
  screens MUST show a waiting screen, and every game action of that career MUST be refused without
  changing anything.
- **FR-007**: The mark MUST be lifted when the run reaches its target, fails, or is cancelled by the
  admin, and MUST lapse on its own when no week closes for a short time (abandoned run), so a
  career is never stranded.
- **FR-008**: A failure in a week MUST leave the career at the last closed week, with no game left
  in progress, and the page MUST show the failed week and the error. A new run MUST continue from
  there.
- **FR-009**: A run on a career whose owner is not an admin MUST require explicit confirmation that
  names the owner. A career owned by an admin MUST run without it.
- **FR-010**: Each run MUST be recorded once, when it ends, with the admin, the career, the start
  week, the end week and the outcome (reached, failed, cancelled, abandoned).
- **FR-011**: A run MUST refuse to start while the career's current week has a game in progress, or
  while another run holds the career.
- **FR-012**: Only admins MUST reach the page and its actions; everyone else gets the not-found
  page, like the rest of `/admin`.

### Key Entities

- **Career**: a player's franchise run; gains a "being simulated" mark with who holds it, since
  when, and when it last moved.
- **Fast-forward run**: one admin's request on one career: target, start week, current week,
  outcome. Recorded as an admin event when it ends.

## Measurement _(mandatory)_

- **Events**: `admin_career_fast_forwarded` (server): admin id (the person), career id, team,
  whether the owner is an admin, start season and week, end season and week, target (and its week),
  outcome (`reached` / `failed` / `cancelled` / `abandoned`). Sent once when a run ends.
- **Features**: none (an admin tool, not part of the game).
- **Dashboards**: none. The dashboards filter admin accounts out, so the event is declared
  `offDashboard` with that reason; it is read in PostHog's event list when auditing.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A test career goes from week 1 to week 1 of the next season through the admin page,
  with no manual database edit.
- **SC-002**: After a run, the career's standings, team record and player season stats match those
  produced by advancing the same weeks from the Central (same engine, same rules), and each of the
  team's games has a full play-by-play.
- **SC-003**: No single server call of a run takes more than a third of the platform's function time
  limit.
- **SC-004**: During a run, 100% of the owner's game actions on that career are refused and leave
  no change.
- **SC-005**: After any failure or abandoned run, the career is usable again within a few minutes
  with no admin action.

## Assumptions

- "Test career" means a career whose owner is in the admin list; there is no other test marker
  today, and none is added (owner, 2026-10-27).
- The event goes to PostHog through the existing server-event path; no audit table is added
  (owner, 2026-10-27).
- The team's own game in each week is played like a kickoff followed by Sim to End, so it keeps its
  full play-by-play; the other games keep only what a normal week keeps (their play-by-play is
  removed when the week closes, as today).
- The abandoned-run lapse is a few minutes without a closed week; the exact value is a plan
  decision.
- The admin page is used from a desktop browser; it needs no mobile layout beyond what `/admin`
  already has.
