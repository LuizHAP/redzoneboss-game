# Feature Specification: A Game's Date Reads the Same Day in Every Time Zone

**Linear**: RED-68 (https://linear.app/redzonegame/issue/RED-68/calendario-mostra-o-jogo-um-dia-antes-e-com-horario-inventado-fuso)

**Feature Branch**: `lpansarini/red-68-calendario-mostra-o-jogo-um-dia-antes-e-com-horario`

**Created**: 2026-10-14

**Status**: Clarified

**Input**: User description: "Linear RED-68, started on 2026-10-14 right after RED-67 merged (PR #31,
6470e5f). The owner said 'ok, pode continuar com a proxima issue'. The schedule shows a game the day
before, with a made-up time, because it formats a date-only value in the browser's time zone."

## Original Issue

**RED-68: Calendário mostra o jogo um dia antes e com horário inventado (fuso)**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-13 · no comments · related to RED-42.

> ## Contexto
>
> O jogo GB x IND da semana 2 aparece como "Mon Sep 14" na Central e "Sun, Sep 13 @ 9:00 PM" no
> calendário.
>
> No banco, `games.scheduled_date` é `2026-09-14T00:00:00.000Z`. O `gameCard.tsx:59` faz
> `new Date(game.scheduledDate)` e formata no fuso do navegador. Em UTC-3, a meia-noite UTC de 14/9
> vira 13/9 às 21h. O "9:00 PM" não é um horário de kickoff, e sim o fuso aplicado a uma data sem
> hora.
>
> O horário real do kickoff está no escopo do RED-42.
>
> ## Pronto quando
>
> - O calendário mostra a mesma data da Central em qualquer fuso.
> - Nenhum horário aparece até o jogo ter horário de kickoff guardado (RED-42).
> - Teste rodando com `TZ=America/Sao_Paulo`.

## Clarifications

### Session 2026-10-14 (facts found, and the owner's answers)

Facts found in the code and the local database (main at 6470e5f):

- **A game's date is a day with no time.** `games.scheduled_date` is text holding an ISO string at
  midnight UTC. All 256 regular-season games hold `T00:00:00.000Z`, one date per week, from
  2026-09-07 to 2026-12-21. The 2026 season starts at 2026-09-07 and adds 7 days a week, so every
  stored date is a Monday. The real NFL game days and kickoff times are not stored (RED-42).
- **The Central already reads it right.** Its week card header, Up next and team calendar format the
  date as the stored UTC day ("Mon Sep 14"), whatever the browser's time zone.
- **Three places read it in the browser's time zone** and, west of UTC, show the day before:
  1. the schedule's game card: the date ("Sun, Sep 13") and a time ("@ 9:00 PM") that is only the
     time zone's offset from midnight. Seen in the running game on 2026-10-14: week 5 reads "Sun,
     Oct 4 @ 9:00 PM" on the schedule and "Mon Oct 5" on the Central;
  2. the standings' Games tab (weekday, month and day);
  3. the standings' Compare tab, head-to-head list (a numeric date in the browser's own locale).
- **The tests run in UTC on CI**, where the bug doesn't show. Nothing sets a time zone for them.
- The profile shows the account's creation date in the browser's time zone. That one is a real
  moment, not a day, so it is right as it is.

The owner took the proposed answers on 2026-10-14 ("pode rodar e continue"):

- Q: How is a game's date shown? → A: as the stored calendar day, in any time zone, in the same
  format as the Central ("Mon Sep 14"). One formatter for the whole game, so every screen agrees.
- Q: The schedule card's time? → A: none, until a kickoff time is stored (RED-42). The card shows the
  date alone.
- Q: Which places? → A: all three, since they share the cause. For RED-67 the owner chose "every
  place" too. The Compare tab moves from its numeric date to the same label as the rest of the game.
  Not chosen: only the schedule card the issue names.
- Q: How is it tested? → A: each place rendered with the time zone forced to `America/Sao_Paulo`
  shows the stored day, and each test fails on today's code. The formatter is also tested east of
  UTC (`Asia/Tokyo`). There, midnight UTC is 9 AM the same day, so today's local reading happens to
  show the right day; the test makes sure the fix doesn't move it.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The schedule shows the same day as the Central, with no made-up time (Priority: P1)

A coach in Brazil opens the schedule and sees each game on the day the Central shows, with no time
of day until the game has a real kickoff time.

**Why this priority**: it is what the issue reports and what showed in the promo video. A coach
sees two different days for the same game, one with a time that means nothing.

**Independent Test**: with the time zone at `America/Sao_Paulo`, a game stored as
`2026-09-14T00:00:00.000Z` reads "Mon Sep 14" on its schedule card, with no time.

**Acceptance Scenarios**:

1. **Given** a game stored for 2026-09-14 and a browser in UTC-3, **When** the schedule shows its
   card, **Then** the card reads "Mon Sep 14", the same as the Central.
2. **Given** the same game, **When** the card shows, **Then** no time of day appears ("@ 9:00 PM"
   is gone).
3. **Given** a browser east of UTC (Tokyo), **When** the card shows, **Then** it still reads "Mon
   Sep 14".

---

### User Story 2 - The standings' game lists show the same day (Priority: P2)

The standings' Games tab and the Compare tab's head-to-head list show each game on the same day as
the schedule and the Central.

**Why this priority**: same cause, less visible screens. Fixing only the schedule would leave the
game showing two days for one game elsewhere.

**Independent Test**: with the time zone at `America/Sao_Paulo`, a game stored for 2026-09-14 reads
"Mon Sep 14" in both lists.

**Acceptance Scenarios**:

1. **Given** a completed game stored for 2026-09-14 and a browser in UTC-3, **When** the Games tab
   lists it, **Then** it reads "Mon Sep 14".
2. **Given** two teams that played on 2026-09-14, **When** the Compare tab lists their head-to-head,
   **Then** the game reads "Mon Sep 14", not a numeric date for the day before.

### Edge Cases

- A browser east of UTC, where midnight UTC is already the same day in the morning: the label
  doesn't depend on that, it reads the stored day.
- A stored value with no time part (`2026-09-14`): it reads the same day.
- A browser in UTC (as on CI): it reads the same as everywhere else, so the tests must force another
  zone to prove anything.
- Daylight saving time in the browser's zone (the US in November): no effect, the label never uses
  the local clock.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every place in the game that shows a game's date MUST show the stored calendar day,
  whatever the browser's time zone.
- **FR-002**: Every such place MUST use the same format as the Central ("Mon Sep 14").
- **FR-003**: No place MUST show a time of day for a game until a kickoff time is stored (RED-42).
  The schedule card shows the date alone.
- **FR-004**: The fix MUST cover the schedule's game card, the standings' Games tab and the Compare
  tab's head-to-head list.
- **FR-005**: Each fix MUST ship with a test, run with the time zone forced to `America/Sao_Paulo`,
  that fails without it.

### Key Entities

- **Game date**: the calendar day a game is scheduled on, stored as midnight UTC of that day. It
  carries no time of day.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In `America/Sao_Paulo`, `Asia/Tokyo` and UTC, a game stored for 2026-09-14 reads "Mon
  Sep 14" in all four places: the Central, the schedule, the Games tab and the Compare tab.
- **SC-002**: 0 times of day shown for any game on the schedule.
- **SC-003**: 3 of 3 places named under FR-004 have a test that fails on today's code in
  `America/Sao_Paulo`.

## Assumptions

- The stored value is always a calendar day at midnight UTC, as the 2026 season and the schedule
  generator write it. A kickoff time, when RED-42 stores one, will come as its own field or value
  and bring its own display rules.
- The label stays in English ("Mon Sep 14"), like the rest of the game's text.
- Out of scope: storing kickoff times and the real game days (RED-42), the stored Monday dates, how
  playoff dates are generated, the profile's account date, and the site at redzoneboss.com.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 14/10/2026: vale a resposta
proposta nas duas.

1. **Onde corrigir:** só o card do calendário, que a issue cita, ou também a aba Games e a aba
   Compare da classificação, que têm a mesma causa e mostram o dia anterior? (As três, como você
   escolheu no RED-67.)
2. **Formato da aba Compare:** hoje ela mostra a data em números, no formato do navegador
   ("13/09/2026"). Ela passa a usar o mesmo formato do resto do jogo ("Mon Sep 14")? (Sim, o mesmo
   formato em todo lugar.)
