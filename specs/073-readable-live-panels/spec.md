# Feature Specification: The Pause Statistics, the Week Ticker and the Linescore Read in Both Themes

**Linear**: RED-73 (https://linear.app/redzonegame/issue/RED-73/estatisticas-da-pausa-ticker-da-semana-e-total-do-placar-ilegiveis-em)

**Feature Branch**: `lpansarini/red-73-estatisticas-da-pausa-ticker-da-semana-e-total-do-placar`

**Created**: 2026-10-15

**Status**: Clarified

**Input**: User description: "Linear RED-73, started on 2026-10-15 right after RED-72 merged (PR #35,
46c2243). The owner said 'Sim, pode começar'. Three fixed colors on the live game read poorly in one
of the themes: the pause statistics, the week ticker and the home team's total in the linescore."

## Original Issue

**RED-73: Estatísticas da pausa, ticker da semana e total do placar ilegíveis em um dos temas**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Low · created
2026-10-14 · no comments · related to RED-67 and RED-50.

> ## Contexto
>
> Visto em 14/10/2026 na checagem do RED-67 no jogo rodando (Packers, ATL x GB da semana 5, os dois
> temas). O RED-67 cuida das cores de time usadas como texto, e o RED-50 só do card de 4ª descida e do
> play-by-play. Os três casos abaixo são cores fixas fora desses componentes, por isso ficaram de fora
> do PR endzone-manager/endzone-simulator#31.
>
> ### 1. Estatísticas da pausa, no tema claro
>
> Na pausa do jogo ao vivo, aba Statistics, os números somem: Total Yards, Passing Yards e as demais
> linhas da aba Team, e as tabelas das abas Passing, Rushing, Defense e Kicking. O card da pausa é
> branco no tema claro, e `playerStatsPanel.tsx` usa `text-white` fixo nos valores e nos títulos das
> seções (linhas 336, 338, 382, 406 e 412, depois do merge do RED-67). É o mesmo problema do RED-50,
> num terceiro componente.
>
> ### 2. Ticker da semana, no tema claro
>
> No placar dos outros jogos da semana, abaixo do jogo ao vivo (`weekScoreboard.tsx`), as barras de
> cada time têm fundo fixo `from-slate-700 to-slate-600`. O texto é o do tema, que no claro é quase
> preto. O contraste fica entre 1,7:1 e 2,4:1, e as siglas e os placares quase não aparecem.
>
> ### 3. Total do time da casa no placar, no tema escuro
>
> Na linha por quarto, abaixo do placar ao vivo, o total do time da casa usa `text-accent`
> (`scoreDisplay.tsx:154`). `--accent` é um token de fundo: no tema escuro vale `#262626`, sobre o
> painel preto do placar, e o número quase some. O total do visitante usa `text-primary` (vermelho) e
> aparece.
>
> ## O que pode ser feito
>
> - `playerStatsPanel.tsx`: trocar `text-white` pelos tokens do tema (`text-foreground`,
>   `text-muted-foreground`), como no RED-50.
> - `weekScoreboard.tsx`: fixar o texto claro sobre as barras escuras, que são iguais nos dois temas,
>   ou trocar as barras por superfícies do tema.
> - `scoreDisplay.tsx:154`: usar uma cor de texto no total do time da casa, igual nos dois lados.
> - Um teste de componente para cada caso, falhando no código de hoje (tema mockado como no
>   `teamColorsReadable.test.tsx` do RED-67).
>
> ## Pronto quando
>
> - A aba Statistics da pausa mostra todos os números e títulos no tema claro.
> - As siglas e os placares do ticker da semana têm contraste de pelo menos 4,5:1 nos dois temas.
> - Os dois totais da linha por quarto aparecem nos dois temas.

## Clarifications

### Session 2026-10-15 (facts found, and the owner's answers)

Facts found in the code (main at 46c2243):

- **The pause statistics** are drawn only inside the pause window, whose card follows the theme
  (white in the light theme, near black in the dark one). Five places use a fixed white: the two team
  values of each Team row, the section titles, and the two team cells of each player table row.
- **The week ticker** sits in a card that follows the theme. Each game's row has two team bars with a
  fixed dark slate background in both themes, and a middle cell (LIVE, the quarter, FINAL or the
  kickoff time) drawn as translucent black over the card: dark in the dark theme, mid gray in the
  light one. The bars' team names and scores use the theme's text color; the middle cell's quarter
  and time use the theme's muted text.
- **The linescore** sits on the live scoreboard's panel, black in both themes. The quarter values are
  white, the visitor's total red (the game's primary color), and the home team's total uses a token
  meant for backgrounds: near white in the light theme, near black (#262626) in the dark one.

The owner took the proposed answers on 2026-10-15 ("Faça o recomendado"):

- Q: The pause statistics? → A: the theme's text colors, like RED-50: dark on the white card, light on
  the dark one.
- Q: The week ticker? → A: keep the dark bars in both themes and make their text light, so the
  broadcast look stays; the middle cell gets the same fixed dark background, with light text, so
  LIVE, the quarter and FINAL read in the light theme too. Not chosen: bars in the theme's own
  surfaces, which changes the ticker's look.
- Q: The home total? → A: red, like the visitor's: both team totals in the same color. Not chosen:
  both totals white, like the quarter values.
- Q: (2026-10-15, after the check in the running game) The red totals read 3.7 to 4.1:1 on the
  scoreboard's near black, under 4.5:1 for small text; keep red or make both white? → A: both white,
  like the quarter values, about 17:1 ("faça o recomendado"). This replaces the red answer above.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The pause statistics read in the light theme (Priority: P1)

A coach in the light theme pauses the live game, opens Statistics, and reads every team value, section
title and player table value.

**Why this priority**: in the light theme the whole Statistics tab is blank but for its labels, so the
coach can't read the game's numbers at all.

**Independent Test**: the statistics panel, rendered in the light theme, has no fixed white text; its
values and titles use the theme's text color.

**Acceptance Scenarios**:

1. **Given** the light theme and a paused game, **When** the coach opens Statistics, **Then** Total
   Yards, Passing Yards and the other Team rows show both teams' values.
2. **Given** the same, **When** the coach opens Passing, Rushing, Defense or Kicking, **Then** the
   section titles and the table values read.
3. **Given** the dark theme, **When** the same tabs open, **Then** they read as before.

---

### User Story 2 - The week ticker reads in both themes (Priority: P2)

Below the live game, each of the week's other games shows its two teams, its scores and whether it is
live, its quarter or final, legible in both themes.

**Why this priority**: the ticker carries the rest of the week's scores; in the light theme its names
and scores nearly vanish.

**Independent Test**: in both themes, the bars' team names and scores and the middle cell's labels
reach at least 4.5:1 against what is behind them.

**Acceptance Scenarios**:

1. **Given** the light theme, **When** the ticker shows a game in progress, **Then** both teams'
   names and scores, LIVE and the quarter read at 4.5:1 or more.
2. **Given** the dark theme, **When** the same ticker shows, **Then** they read as well.
3. **Given** a finished game and one not started, **When** the ticker shows them, **Then** FINAL and
   the kickoff time read in both themes.

---

### User Story 3 - Both linescore totals read in both themes (Priority: P3)

Below the live scoreboard, the line by quarter shows both teams' totals in the same color, white like
the quarter values, legible in both themes.

**Why this priority**: one number, but it is the home team's score, and in the dark theme it nearly
vanishes.

**Independent Test**: both totals are white, like the quarter values; the home one no longer uses the
background token.

**Acceptance Scenarios**:

1. **Given** the dark theme, **When** the linescore shows, **Then** the home team's total reads, in the
   same white as the visitor's.
2. **Given** the light theme, **When** the linescore shows, **Then** both totals still read.

### Edge Cases

- A player row with a long name in the pause tables: the colors change, not the layout.
- The ticker's winning team's score (green) and the score that just changed (yellow) keep their
  highlight colors on the dark bars.
- An overtime column in the linescore: the totals keep their color.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The pause statistics MUST use the theme's text colors for values, titles and table
  cells, with no fixed white.
- **FR-002**: The week ticker's team names and scores MUST read at 4.5:1 or more in both themes; its
  middle cell's LIVE, quarter, FINAL and kickoff time MUST read in both themes.
- **FR-003**: The linescore's two totals MUST use the same text color, white, at 4.5:1 or more in both
  themes.
- **FR-004**: Each fix MUST ship with a test that fails without it.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 0 fixed white texts in the pause statistics.
- **SC-002**: Every team name and score of the ticker at 4.5:1 or more, in both themes, measured in the
  running game.
- **SC-003**: Both linescore totals at 4.5:1 or more in both themes, in the same color.

## Assumptions

- The live broadcast page and its scoreboard stay black in both themes (RED-67); the pause window and
  the ticker's card follow the theme.
- Out of scope: team colors as text (RED-67), the 4th down card and the play-by-play (RED-50), and
  the rest of the live page's layout.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 15/10/2026: vale a resposta
proposta nas três.

1. **Ticker da semana:** manter as barras escuras nos dois temas e deixar o texto delas claro (o
   visual de transmissão continua), dando à célula do meio (LIVE, quarto, FINAL) o mesmo fundo escuro
   fixo, ou trocar as barras pelas superfícies do tema, o que muda o visual do ticker? (Barras escuras,
   texto claro e a célula do meio escura.)
2. **Total do time da casa:** vermelho, igual ao do visitante, ou os dois totais brancos, como os
   números dos quartos? (Vermelho, igual ao do visitante.)
3. **Estatísticas da pausa:** usar as cores de texto do tema, como no RED-50, escuro no card branco e
   claro no card escuro? (Sim.)
