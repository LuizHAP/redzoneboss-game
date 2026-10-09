# Feature Specification: Career Bar and HQ

**Linear**: RED-9 (https://linear.app/redzonegame/issue/RED-9/barra-da-carreira-e-central-hq)

**Feature Branch**: `lpansarini/red-9-barra-da-carreira-e-central-hq`

**Created**: 2026-10-06

**Status**: Draft

**Input**: User description: "Linear RED-9, Barra da carreira e Central (HQ), started with /start-issue.
The visual design is being made in parallel in Claude Design, so this spec describes what the user
sees and does, not the visual treatment."

## Original Issue

**Title**: Barra da carreira e Central (HQ)

**Project**: Modo Carreira · **Milestone**: Fase 1 · Central e abas · **Labels**: Feature ·
**Related**: RED-10 (Resumo da semana depois de avançar) · **Comments**: none

**Links attached to the issue**:

- Plano: Modo Carreira Endzone (seções 1 e 4): https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz
- Design: Redzone Boss, handoff para o Claude Design:
  https://claude.ai/artifact/XgCGLGcjepHCWYuNpwjCrU

**Description** (verbatim, in Portuguese):

> ## Contexto
>
> O dashboard atual é uma grade de cards soltos, sem navegação entre as telas além dos botões de
> ações rápidas. Ele monta a tela com 6 chamadas encadeadas à API. A referência de organização é um
> jogo de técnico de futebol que roda no navegador, sem copiar a identidade: o Endzone mantém o
> vermelho Redzone e as cores de cada time. O brief de design para o Claude Design está no
> artefato, seção 1. Esta issue começa quando o design estiver aprovado.
>
> ## Escopo
>
> - Barra da carreira fixa abaixo do header:
>   - escudo e nome do time;
>   - a linha "Week N · Ano Regular Season · W-L-T";
>   - abas HQ, Roster, Schedule e Standings, com espaço para Front Office e Market no futuro.
> - Central em 3 colunas:
>   - esquerda: cartão do time e pulso do elenco (OVR médio, os 3 melhores, folha contra o teto);
>   - centro: jogo da semana com 3 estados, mais around the league e os últimos resultados;
>   - direita: tabela da divisão e o calendário (próximos jogos e resultados).
> - Os 3 estados do jogo da semana:
>   - game day: botão Play, ou Resume se o jogo estiver em andamento;
>   - semana encerrada, porque já jogou ou é semana de folga: botão para avançar à semana
>     seguinte;
>   - sem jogos: a temporada regular acabou e os playoffs não foram gerados.
> - `GET /api/hub/:teamId` entregando a Central inteira num payload (formato no artefato, seção
>   4). A semana atual segue a regra que já existe: a primeira semana com jogo não terminado.
> - O fluxo de avançar passa a aceitar o número da semana, para funcionar também em semana de
>   folga.
> - Estados de página: carregando, erro com "Try again", sem temporada (Start season).
> - No celular, uma coluna, na ordem: jogo da semana, divisão, time, around the league,
>   resultados, calendário, elenco.
>
> ## Pronto quando
>
> - A Central corresponde ao design aprovado, no desktop e no celular.
> - Play, Resume e avançar funcionam pela Central, inclusive numa semana de folga.
> - O dashboard antigo e os componentes que só ele usava foram removidos.
>
> ## Referências
>
> Brief de design (seção 1) e fase 1 técnica (seção 4):
> https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz

## Clarifications

### Session 2026-10-08

- Q: Opening the live game for a game left in progress resets it today, so the game restarts from
  the kickoff. What does Resume do? → A: Resume opens that game, and the live game restarts it as it
  does today. A true resume is a separate Linear issue.
- Q: No approved HQ design is linked; the two artifacts are the brief and a description of today's
  screens. How does the frontend proceed? → A: Build the content, behavior and layout now with the
  current visual tokens and the brief. A visual pass against the approved design comes before the
  pull request.
- Q: The approved design (linked under T061) sets type in Oswald and Barlow, which the app does
  not load. → A: Load both and use them across the app: Barlow for text, Oswald for headings.
- Q: The design is dark only, and the app follows the system theme. → A: HQ and the career bar keep
  the app's color tokens in both themes; layout and type follow the design.
- Q: The design adds content on top of this spec, built from data HQ already has. → A: Adopt the
  OVR edge under the lineup strength, the count of live and final games of the week, the result as
  a sentence with the new record, the next opponent with its record and date, the cap space (or the
  amount over the cap), and the design's copy for the bye, season over, error and no season states,
  with a 17-week schedule, no request line in the error and no playoff bracket line once the
  regular season is over.
- Q: The design shows Front Office and Market as disabled "SOON" tabs. → A: FR-005 stands; they
  are not shown.
- Q: The design's error state shows no career bar. → A: The bar stays, with its tabs, so the other
  screens remain one click away (FR-001).
- Q: With no season, the design's bar reads "2026 Season · Not started". → A: Adopt it, with the
  year of the season that Start season creates.
- Q: At the end of the regular season the design's bar reads "2026 Regular Season · Complete ·
  10-7-0", and Around the league shows "—" in its header for a week with no games. → A: Adopt
  both (2026-10-09).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See my week and play my game from HQ (Priority: P1)

The coach opens HQ and immediately sees this week's game for their team: who they play, home or
away, both teams' records, how the two lineups compare and where they stand in the division. One
action takes them into the live game. If that game was left in progress, the same action, labeled
Resume, reopens it; the live game restarts it from the kickoff, as it does today.

**Why this priority**: Playing the week's game is the core loop of the career. Today the coach has
to find it among loose cards; HQ makes it the first thing on the screen.

**Independent Test**: With a season in progress and the user's game of the current week not yet
played, open HQ, check the matchup shown against the Schedule screen, press Play and land on that
exact game.

**Acceptance Scenarios**:

1. **Given** a season in progress and the user's game of the current week is scheduled, **When**
   the user opens HQ, **Then** the week's game card shows the opponent, home or away, both teams'
   records, both teams' lineup strength and the user's division position, with a Play action.
2. **Given** the user's game of the current week is in progress, **When** the user opens HQ,
   **Then** the card offers Resume instead of Play, and Resume reopens that game, which the live
   game restarts from the kickoff as it does today.
3. **Given** the week's game card in the game day state, **When** the user presses Play, **Then**
   the live game for that game opens.

---

### User Story 2 - Move between career screens with the career bar (Priority: P2)

On HQ, Roster, Schedule and Standings, a career bar sits under the app header. It identifies the
team (mark and name) and the moment of the season (week, season year and phase, record), and has
one tab per career screen. The coach moves between screens with one click, and the bar stays in
place while they scroll.

**Why this priority**: Today the only way between screens is the dashboard's quick actions and
each page's own "Dashboard" link. The bar turns the screens into one career.

**Independent Test**: From each of the four screens, use the bar to reach the other three, and
check that the bar shows the same team, week and record everywhere.

**Acceptance Scenarios**:

1. **Given** the user is on HQ, Roster, Schedule or Standings, **When** the page loads, **Then**
   the career bar shows the team mark and name, "Week N · <year> <phase> · W-L-T" and the four
   tabs, with the current screen's tab marked as active.
2. **Given** the career bar is visible, **When** the user selects another tab, **Then** that
   screen opens and the bar stays visible with the new tab active.
3. **Given** the user is in a live game, on login, signup, franchise selection, profile, help or
   about, **When** the page loads, **Then** no career bar is shown.

---

### User Story 3 - Advance when my week is done, including bye weeks (Priority: P3)

After the coach's game of the week is final, or when their team has a bye, HQ says so: it shows the
result (win or loss, score, opponent) or "Bye week", previews the next opponent and offers to
advance to the next week. Advancing plays the rest of the week, moves the season forward and
brings the coach back to HQ on the new week.

**Why this priority**: Today a bye week has no way forward from the dashboard, and the season can
only advance through the end of a live game.

**Independent Test**: In a week where the user's team has a bye, open HQ, advance, and check that
HQ now shows the following week with that week's game.

**Acceptance Scenarios**:

1. **Given** the user's game of the current week is final and other games of the week are not,
   **When** the user opens HQ, **Then** the card shows the result and the next opponent, with an
   action to advance to week N+1.
2. **Given** the user's team has a bye in the current week, **When** the user opens HQ, **Then** the
   card shows "Bye week" and the next opponent, with an action to advance to week N+1.
3. **Given** either state above, **When** the user advances, **Then** every remaining game of the
   week is played, the season moves to week N+1, progress is visible while it runs, the action
   cannot be pressed twice, and HQ then shows week N+1.
4. **Given** advancing fails, **When** the failure happens, **Then** HQ explains that the week did
   not advance and keeps working, and the user can try again.

---

### User Story 4 - Follow my team, my division and the league (Priority: P4)

Around the week's game, HQ shows the rest of the coach's context: a team card (mark, name,
conference and division, stadium and capacity, record, division position), a roster pulse (player
count, average overall, top three players, payroll against the salary cap), the week's games across
the league with scores and status, the team's last results, the division table and the team's
upcoming games and results.

**Why this priority**: This is the information a GM checks every week, today spread over cards and
other screens. It adds value once the core loop (stories 1 to 3) works.

**Independent Test**: With a season in progress, compare every block of HQ against the Roster,
Schedule and Standings screens for the same week.

**Acceptance Scenarios**:

1. **Given** a season in progress, **When** the user opens HQ, **Then** the around-the-league block
   lists every game of the current week with both teams, the score and whether it is scheduled,
   live or final.
2. **Given** the user's team has played games, **When** the user opens HQ, **Then** the recent
   results show up to the five latest, newest first, each with win, loss or tie, the score, the
   opponent and the week.
3. **Given** a season in progress, **When** the user opens HQ, **Then** the division table shows the
   four teams of the user's division in the same order as the Standings screen, with record, win
   percentage and point differential, and the user's team highlighted.
4. **Given** a season in progress, **When** the user opens HQ, **Then** the calendar shows up to the
   next five games of the user's team (week, opponent, home or away, date) and, in a second view,
   the team's results.
5. **Given** any block of HQ, **When** the user follows its link, **Then** the matching screen opens
   (Roster for the roster pulse, Schedule for the calendar, Standings for the division table).

---

### User Story 5 - Clear states when there is nothing normal to show (Priority: P5)

HQ always tells the coach what is going on: a loading layout while it fetches, an error with a way
to try again, a start-season action when no season exists, and a season-over message when the
team has no games left. Development tools (change team, reset season) stay available.

**Why this priority**: These states exist today and must not regress, but they are not the main
experience.

**Independent Test**: Stop the server and open HQ; reset the season and open HQ; finish the regular
season and open HQ. Each shows its state and the right action.

**Acceptance Scenarios**:

1. **Given** HQ is loading, **When** the page opens, **Then** the user sees a placeholder of the
   layout instead of a blank page.
2. **Given** the server cannot be reached, **When** the user opens HQ, **Then** HQ explains that it
   could not load and offers "Try again", which reloads it.
3. **Given** no season exists, **When** the user opens HQ, **Then** HQ offers to start a season,
   with the same effect as today.
4. **Given** the user's team has no games left in the season (regular season over and playoffs not
   generated, or season completed), **When** the user opens HQ, **Then** the week's game card
   explains that there are no games and links to Schedule.
5. **Given** no team is selected, **When** the user opens HQ, **Then** they are sent to franchise
   selection, as today.

### Edge Cases

- The user's game of the week is final while other games of the week are still being played in the
  background: HQ shows the week done state, and advancing finishes those games before moving on.
- The season is in the playoffs and the user's team plays a Wild Card game: the card shows that game
  in the game day state, and the bar shows the playoffs phase instead of "Regular Season".
- The season is in the playoffs and the user's team did not qualify: the card shows the no games
  state.
- The user's team has no stats row for the season yet: the record shows 0-0-0 and the division
  position follows the Standings screen.
- Payroll above the cap: the roster pulse shows the stored figures as they are, over the cap
  included (known data issue, RED-13).
- A team without a logo: the team mark falls back to the abbreviation in the team's colors.
- Narrow screens (about 400px): one column, in this order: week's game card, division table, team
  card, around the league, recent results, calendar, roster pulse; the tabs stay reachable without
  the page scrolling sideways.

## Requirements _(mandatory)_

### Functional Requirements

**Career bar**

- **FR-001**: HQ, Roster, Schedule and Standings MUST show a career bar under the app header, and
  it MUST stay visible while the page scrolls.
- **FR-002**: The career bar MUST show the team mark (logo, or the abbreviation in the team's
  colors), the team's full name and the line "Week N · <season year> <season phase> · W-L-T".
  Once the team has no games left, the line drops the week: "<season year> <season phase> ·
  Complete · W-L-T" ("Season over" in the playoffs, "<season year> Season" once completed).
- **FR-003**: The career bar MUST have the tabs HQ, Roster, Schedule and Standings, mark the
  current screen's tab as active, and open the matching screen on selection.
- **FR-004**: The career bar MUST NOT appear on the live game, login, signup, franchise selection,
  profile, help or about screens.
- **FR-005**: Tabs for screens that do not exist yet (Front Office, Market) MUST NOT be shown.

**HQ content**

- **FR-006**: HQ MUST replace the current dashboard at the same address.
- **FR-007**: HQ MUST show a team card with the team mark, name, conference and division, stadium
  name and capacity, record (W-L-T) and division position.
- **FR-008**: HQ MUST show a roster pulse with the number of players, the average overall rating,
  the three highest-rated players (name, position, number, overall) and the payroll against the
  salary cap with the cap space left or the amount over the cap, with a link to Roster.
- **FR-009**: HQ MUST show a week's game card in exactly one of these states:
  - **game day**: the user's game of the current week is scheduled. It shows the opponent, home or
    away, both records, both teams' lineup strength with the team that has the edge and by how
    much, and the user's division position, with Play;
  - **in progress**: the same, with Resume instead of Play;
  - **week done**: the user's game of the current week is final, or the team has a bye. It shows
    the final score and the result as a sentence with the new record, or "Bye week", and the next
    opponent with its record and date, with an action to advance to the next week;
  - **no games**: the team has no games left in the season. It shows a message with the final
    record and division position and a link to Schedule.
- **FR-010**: Play and Resume MUST open the live game for the user's game of the current week.
- **FR-011**: Advancing from HQ MUST play every unfinished game of the current week, finish the
  games still running in the background, move the season to the next week and return to HQ on the
  new week. It MUST work in a bye week, show progress while it runs and ignore repeated presses.
- **FR-012**: When advancing fails, HQ MUST tell the user the week did not advance and remain
  usable.
- **FR-013**: HQ MUST list every game of the current week across the league with both teams, the
  score and the status (scheduled, live or final), and count the live and final games.
- **FR-014**: HQ MUST show up to the five most recent final games of the user's team, newest first,
  each with the outcome (win, loss or tie), the score, the opponent and the week.
- **FR-015**: HQ MUST show the user's division table (four teams, record, win percentage, point
  differential), ordered exactly as the Standings screen orders it, with the user's team
  highlighted and a link to Standings.
- **FR-016**: HQ MUST show the user's next five games (week, opponent, home or away, date) and the
  team's results in a second view, with a link to Schedule.
- **FR-017**: The current week MUST be the earliest week of the season with an unfinished game, the
  same rule the Schedule screen uses.
- **FR-018**: Everything HQ shows MUST describe the same moment of the season. HQ loads it in one
  request to the server, instead of the chain of requests the dashboard makes today.

**States and existing behavior**

- **FR-019**: While loading, HQ MUST show a placeholder of its layout.
- **FR-020**: When HQ cannot load, it MUST say so and offer "Try again".
- **FR-021**: With no season, HQ MUST offer to start one, as the dashboard does today.
- **FR-022**: With no team selected, HQ MUST send the user to franchise selection, as today.
- **FR-023**: The development tools (change team, reset season) MUST remain available on HQ,
  separated from the career content, with today's behavior.
- **FR-024**: On narrow screens HQ MUST use one column in this order: week's game card, division
  table, team card, around the league, recent results, calendar, roster pulse.
- **FR-025**: The old dashboard and every component used only by it MUST be removed.
- **FR-026**: All user-facing copy MUST be in English, like the rest of the app.

### Key Entities _(include if feature involves data)_

- **HQ snapshot**: everything HQ shows at one moment. It holds the team, the season (year, phase,
  current week, total weeks), the record and division position, the user's game of the current week
  (none in a bye), the next unfinished game, the lineup strength of both teams in the featured game,
  the current week's games, recent results, upcoming games, the division table and the roster
  summary.
- **Game**: a game of the season, with its week, home and away teams (with their records), status
  (scheduled, in progress, final), score and date.
- **Division standing row**: a team's record, points for and against, win percentage and division
  position.
- **Roster summary**: player count, average overall rating, the top three players, payroll and
  salary cap.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: From HQ, the user reaches their live game of the week with one action, in 100% of
  game day and in-progress states.
- **SC-002**: In a bye week, the user advances to the next week from HQ without visiting another
  screen, in 100% of attempts.
- **SC-003**: With a season in progress, HQ shows all of its content within 2 seconds of opening on
  the local setup.
- **SC-004**: Record, division order and scores on HQ match the Schedule and Standings screens for
  the same week in 100% of checks.
- **SC-005**: Each of HQ, Roster, Schedule and Standings reaches each of the others with one click.
- **SC-006**: At a 400px wide screen, the page never scrolls sideways and the week's game card is
  the first block of HQ.

## Assumptions

- The visual treatment (layout details, colors, typography, components) comes from the design
  approved in Claude Design; this spec fixes content and behavior only. Brief:
  https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz, section 1.
- The live game, Roster, Schedule and Standings screens keep their content; they only gain the
  career bar.
- The week recap dialog after advancing is out of scope (RED-10).
- The roster pulse shows the stored payroll even though it is currently inflated (RED-13).
- Lineup strength is the average overall rating of each team's starters, or of its top players when
  no starters are set.
- The advance flow that runs after a live game today is reused. The change is that it can start
  from a week number instead of a game, so it works in bye weeks.
- The world is still shared by all users; one career per user comes later (RED-11).
- In the playoffs, the phase shown is "Playoffs" and the Wild Card game counts as the week's game.
