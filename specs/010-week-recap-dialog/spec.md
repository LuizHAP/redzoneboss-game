# Feature Specification: Week recap after advancing

**Linear**: RED-10 (https://linear.app/redzonegame/issue/RED-10/resumo-da-semana-depois-de-avancar)

**Feature Branch**: `lpansarini/red-10-resumo-da-semana-depois-de-avancar`

**Created**: 2026-10-28

**Status**: Draft

**Input**: User description: "RED-10: Resumo da semana depois de avançar"

## Original Issue

**RED-10: Resumo da semana depois de avançar**

Team RedzoneGame · project Modo Carreira · milestone Fase 1 · Central e abas · label Feature · no
priority · created 2026-10-06 · no comments.

> ## Contexto
>
> Depois do jogo ao vivo, o fluxo pós-jogo simula os outros jogos da semana, avança a temporada e
> volta para o dashboard sem mostrar nada do que aconteceu na liga. A referência mostra um resumo
> curto do período que passou, logo que o jogador volta para a Central.
>
> ## Escopo
>
> - Depois de avançar a semana, a Central abre um diálogo "Week N final" com:
>   - o resultado do seu time em destaque (vitória ou derrota, placar, adversário);
>   - todos os placares da semana em grade;
>   - um botão Continue.
> - Funciona nas duas formas de avançar:
>   - pela Central (RED-9);
>   - pelo fluxo pós-jogo, que passa a voltar para `/dashboard?recap=N`.
> - Os placares vêm da mesma chamada da Central (`recapWeek`), sem um fetch extra por jogo.
>
> ## Pronto quando
>
> - O resumo aparece depois de avançar pela Central e depois de um jogo ao vivo.
> - Os placares batem com os jogos salvos daquela semana.
> - Numa semana de folga, o resumo mostra "Bye week" no lugar do seu resultado.
>
> ## Referências
>
> Brief de design, "Tela C · resumo da semana":
> [https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz](https://claude.ai/artifact/UQLLNNERdurmzAWSjLhpvz)

The brief describes the screen in text only (title "Week 7 final", your result highlighted with
W/L, score and opponent, a grid with every score of the week, a CONTINUE button; interface in
English). No drawn screen exists for it: the dialog follows the game's existing dialogs and the
Central's result rows.

Since the issue was written, the season gained playoffs to the Super Bowl, an offseason and a new
year (RED-12, RED-94, RED-95), and the Central moved to the server (RED-82). The scenarios below
cover the playoff rounds the issue did not know about.

The owner decided on 2026-10-28: a recap for every playoff round, none after Simulate rest, Watch
or the season start (FR-004, FR-009); the recap does not come back after Continue (FR-007); an
event plus a chart on the Central's dashboard (Measurement).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See what happened in the week just closed, from the Central (Priority: P1)

A player whose week is over presses the week card's Advance button in the Central. When the week
closes, a dialog titled with that week ("Week 7 final") opens over the Central. It shows the
player's own game first and larger (W, L or T, the score, the opponent, home or away) and below it
every game of that week with both teams and the final score. Continue closes it and leaves the
player in the Central, now on the next week.

**Why this priority**: advancing today jumps to the next week without telling the player anything
about the league; the recap is the moment that tells the story of the week.

**Independent Test**: on a career whose week is done, press Advance in the Central and compare the
dialog with the week's saved games.

**Acceptance Scenarios**:

1. **Given** a career in week 7 whose team won 27-20 at home against Chicago, **When** the player
   advances, **Then** a "Week 7 final" dialog shows "W 27-20 vs CHI" highlighted, and every other
   game of week 7 with its final score.
2. **Given** the recap is open, **When** the player presses Continue, **Then** the dialog closes and
   the Central shows week 8.
3. **Given** the recap is open, **When** the player reloads the page after pressing Continue,
   **Then** the recap does not open again.
4. **Given** a week in which the team had a bye, **When** the player advances, **Then** the recap
   shows "Bye week" where the team's result would be, and every game of that week.

---

### User Story 2 - See the recap after playing the week's game live (Priority: P1)

A player finishes the live game, presses the final screen's continue, and the week closes as it
does today. Instead of landing on a bare Central, the player lands on the Central with the recap of
that week open: their game, just played, highlighted, and the rest of the league's results.

**Why this priority**: this is the path most weeks take, and the one the issue names first.

**Independent Test**: play a week's game live to the end, press continue, and check the recap opens
for that week with the live game's final score.

**Acceptance Scenarios**:

1. **Given** a live game that just ended 31-17, **When** the player presses continue on the final
   screen, **Then** the Central opens with the recap of that week and the team's result reads the
   same 31-17.
2. **Given** a finished game opened again from the schedule (its week already closed), **When** the
   player presses continue, **Then** the Central opens with no recap, as today.

---

### User Story 3 - Playoff rounds have their own recap (Priority: P2)

Advancing a playoff round closes it the same way a week closes. The recap names the round ("Wild
Card final", "Divisional final", "Conference final", "Super Bowl final"), shows the team's playoff
game if it had one, and every game of that round. A team without a game that round sees why: a
first-round bye, already eliminated, or out of the playoffs.

**Why this priority**: the playoffs are where results matter most, but fewer advances happen there
than in the regular season.

**Independent Test**: on a career in the playoffs, play and advance a round, and compare the recap
with the round's saved games.

**Acceptance Scenarios**:

1. **Given** the team won its Wild Card game, **When** the player advances, **Then** the recap
   reads "Wild Card final", shows the team's win highlighted and the round's other games.
2. **Given** the team is the top seed resting in the Wild Card round, **When** the player advances,
   **Then** the team's line reads "First-round bye" and the round's games follow.
3. **Given** the Super Bowl was just played, **When** the player advances, **Then** the recap reads
   "Super Bowl final" with that game, and Continue leaves the player on the Central with the
   season's honors as today.

---

### Edge Cases

- **The last regular-season week**: its recap opens like any other week; the Central behind it
  already shows the playoff picture.
- **Simulate rest of the playoffs**: it closes several rounds in a row; no recap opens (the bracket
  and the Central already show every round).
- **Watch the round**: the player watched every game of the round as it was played; no recap opens
  when the watch ends.
- **Starting the next season** from a completed one: no games were played; no recap opens.
- **A closed week without games** (the 2026 season's week 17, which has none and is closed by
  "Start the playoffs"): no recap opens; week 16's opened when it was closed.
- **An address with a recap of a week not closed yet, of a week from long ago, or of something that
  is not a week number**: the Central opens without a recap and without an error.
- **A week whose games were decided but are not all final** (an earlier failure): the recap lists
  each game with its saved score and status, never an invented final.
- **The Central fails to load** while a recap was asked for: the Central's error state shows, as
  today; nothing extra.
- **Small screens** (~400px): the dialog fits the screen width, the team's result stays on top, the
  grid becomes one column and scrolls inside the dialog.
- **Leaving the live game without its continue**: a live game that ends closes its week by itself
  (every game of the week is final), so the Central shows the next week and no recap opens. The
  owner chose to keep it so (2026-10-28): the recap comes with the game's continue and the Central's
  Advance.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: After a week or a single playoff round is closed by the week card's Advance button or
  by the live game's final continue, the Central MUST open a recap of that week.
- **FR-002**: The recap MUST be titled with the closed week: "Week N final" in the regular season,
  "<Round name> final" in the playoffs.
- **FR-003**: The recap MUST show the player's team's game of that week first and visually apart:
  result (W, L or T), the score with the team's points first, the opponent's logo and name (its
  nickname alone on a phone, the full name from 640 px up; owner, 2026-10-28), and whether it was
  home or away.
- **FR-004**: When the team had no game that week, the recap MUST say why in place of the result:
  "Bye week" in the regular season; "First-round bye", "Eliminated" or "Out of the playoffs" in the
  playoffs.
- **FR-005**: The recap MUST list every game of that week, each with both teams and the saved
  score; the team's own game is not repeated in the list.
- **FR-006**: The scores MUST be the saved results of that week's games, read with the Central's
  own data in the same request; opening the recap MUST NOT fetch each game separately.
- **FR-007**: Continue MUST close the recap and leave the player on the Central; the recap MUST NOT
  open again on reload or on returning to the Central.
- **FR-008**: The recap MUST open only for a week of the career's current season that is already
  closed and is the week just before the current one (or the round that completed the season); any
  other request opens the Central without a recap.
- **FR-009**: Simulate rest, Watch the round and starting the next season MUST NOT open a recap.
- **FR-010**: The live game's final continue MUST keep its current behaviour for a game opened
  already finished (no week closed, no recap).
- **FR-011**: The recap MUST be a dialog the keyboard can reach and leave (focus moves into it,
  Escape and Continue close it), readable in the light and dark themes, and usable at phone width.
- **FR-012**: The recap's text MUST be in English, as the rest of the game.

### Key Entities

- **Week recap**: the week (or round) just closed, its label, the team's game or the reason it had
  none, and the other games of that week with teams and scores. Read from the season's saved games;
  nothing new is stored.

## Measurement _(mandatory)_

- **Events**: `week_recap_viewed` (browser): week, whether it is a playoff round (and which), how
  the week was closed (`card` or `live_game`), the team's outcome (`win`, `loss`, `tie`, `bye`,
  `eliminated`, `out_of_playoffs`, `first_round_bye`). Sent once when the recap opens.
- **Features**: none new; the existing `week_advanced` keeps counting the advances themselves.
- **Dashboards**: the engagement dashboard ("Redzone · Engajamento", where the game's play charts
  live) gains a chart of recaps opened per week against weeks advanced from the card and the live
  game, to show how often players see the recap.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In every week closed from the Central or from a live game, the recap opens; in a run
  over a whole season (regular weeks, a bye, every playoff round the team reaches) every recap's
  scores match the saved games of its week, game for game.
- **SC-002**: The recap opens together with the Central: no extra wait after the Central has
  loaded.
- **SC-003**: After Continue, a reload of the Central never shows the same recap again.
- **SC-004**: At 400px wide the recap shows the team's result without scrolling and every score by
  scrolling inside the dialog, in both themes.

## Assumptions

- The brief's text is the design; there is no drawn screen to match. The dialog reuses the game's
  dialog style and the Central's result rows (team abbreviation, logo, score, W/L chip).
- The week the recap shows is carried in the Central's address after the advance (as the issue's
  `/dashboard?recap=N`) and removed by Continue, so the recap belongs to that visit only. Nothing is
  saved in the database.
- Only the week just closed can be recapped; looking back at older weeks stays the Schedule's job.
- No recap after Simulate rest, Watch the round or the season start: the first shows several
  rounds the bracket already lists, the second was watched live, the third has no games.
- The admin fast-forward (RED-96) closes weeks without the player present; it opens no recap.
