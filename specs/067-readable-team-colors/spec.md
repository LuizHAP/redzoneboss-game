# Feature Specification: Team Colors Readable on Every Screen, in Both Themes

**Linear**: RED-67 (https://linear.app/redzonegame/issue/RED-67/textos-na-cor-do-time-ficam-ilegiveis-no-tema-escuro), with RED-50 folded in (https://linear.app/redzonegame/issue/RED-50/decisoes-e-play-by-play-do-jogo-ao-vivo-ilegiveis-no-tema-claro)

**Feature Branch**: `lpansarini/red-67-textos-na-cor-do-time-ficam-ilegiveis-no-tema-escuro`

**Created**: 2026-10-14

**Status**: Clarified

**Input**: User description: "Linear RED-67, started on 2026-10-14 right after RED-66 merged (PR #30,
98cb556). The owner chose the recommended scope and approach ('Faça o recomendado'): every team
color used as text, RED-50 folded in, and the team's own shade adjusted to 4.5:1."

## Original Issue

**RED-67: Textos na cor do time ficam ilegíveis no tema escuro**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-13 · no comments · related to RED-50 and RED-26.

> ## Contexto
>
> Com o Packers (verde escuro) no tema escuro, vários textos usam a cor primária do time direto
> como cor de texto e quase somem no fundo:
>
> - Título "Roster Management" no elenco (`rosterScreen.tsx:305`) e "Season Schedule" no
>   calendário.
> - Placar e sigla "GB" no placar do jogo ao vivo e "GB" no modal do kickoff.
> - Siglas dos times nos cards do calendário (`gameCard.tsx:168-169` e `:197`).
>
> O RED-50 trata o mesmo problema nas decisões e no play-by-play, mas no tema claro. O RED-26 (novo
> design nessas telas) deve levar a mesma regra.
>
> ## Pronto quando
>
> - A cor do time é usada em destaques e fundos, nunca como cor de texto sobre um fundo onde não
>   tem contraste.
> - Todo texto dessas telas tem contraste de pelo menos 4,5:1 com o fundo, para os 32 times nos
>   dois temas.

**RED-50 (folded in): Decisões e play-by-play do jogo ao vivo ilegíveis no tema claro**

Team RedzoneGame · project Fundação técnica · no labels · no priority · created 2026-10-09.

> ## Contexto
>
> No tema claro, o modal de pausa do jogo ao vivo escreve texto branco sobre fundo claro:
>
> - o card de 4th down (`components/liveGameUi/tacticalPrompts.tsx:167-223`) mostra placar, down,
>   distância, posição da bola e o título das opções com `text-white` fixo, e esses valores somem;
> - as linhas do play-by-play (`components/liveGameUi/playByPlayCommentary.tsx:362` e vizinhas)
>   usam `text-white` e `text-white/70`, e a descrição da jogada quase não aparece.
>
> O texto está lá: só a cor está errada. Visto em 2026-10-09 no RED-47, igual no `main`.
>
> ## Escopo
>
> - Trocar as cores fixas desses dois componentes por tokens do tema (`text-foreground`,
>   `text-muted-foreground`).
> - O tema escuro fica como está.
>
> ## Pronto quando
>
> - Nos dois temas, o card de decisão e o play-by-play mostram todos os valores com contraste
>   legível.
> - Os testes desses componentes passam.

## Clarifications

### Session 2026-10-14 (facts found, and the owner's answers)

Facts found in the code (main at 98cb556):

- **57 places** in the game use a team's color (primary or secondary) directly as a text color:
  - franchise selection and team details;
  - the roster, its filters and the player window;
  - the schedule, its week selector, its game cards and the playoff bracket;
  - standings, records, rankings and team statistics;
  - the live game: scoreboard, coin toss, kickoff, final summary and decisions.

  The issue named five of them.

- **The game's surfaces**: in the light theme, background and cards are white and muted panels are
  `#f0f0f0`. In the dark theme, the background is `#0a0a0a`, cards `#121212` and muted panels
  `#262626`. Some live game panels are dark in both themes.
- **The 32 teams' colors** run from near black (LV `#000000`, CHI `#0B162A`) to near white (NYJ's
  secondary `#FFFFFF`, NO `#D3BC8D`). No single shade reads well on both themes.
- **RED-50** is the same problem the other way round: fixed white text on the 4th down card and the
  play-by-play rows, unreadable in the light theme.

The owner chose ("Faça o recomendado"):

- Q: Which places? → A: every place a team color is used as text, so the rule holds in the whole
  game, with RED-50 folded in. Not chosen: only the five screens the issue named.
- Q: How? → A: keep the team's own color, adjusting its shade only as far as needed to reach 4.5:1
  against the surface it sits on: lighter in the dark theme, darker in the light one. A color that
  already reads is left as it is. Not chosen: neutral text with the team color only in accents.

Defaults for the rest:

- Q: Against which surface? → A: each text is checked against the surface behind it. For a theme
  surface, that is the hardest of that theme's surfaces (the light theme's `#f0f0f0`, the dark
  theme's `#262626`), so a text reads on the background, a card or a muted panel alike. For a panel
  that is dark in both themes, it is that panel's color.
- Q: RED-50's white text? → A: the theme's text colors (`text-foreground`,
  `text-muted-foreground`), as its issue proposed. The dark theme looks as it does today.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Team-colored text reads in the dark theme (Priority: P1)

A Packers coach in the dark theme reads the roster title, the schedule title, the scoreboard, the
kickoff and the schedule's team abbreviations in Green Bay's green, light enough to read.

**Why this priority**: it showed in the promo video. Dark green, navy and black teams nearly vanish
on the dark background.

**Independent Test**: with the Packers and the dark theme, every team-colored text on those screens
measures at least 4.5:1 against its background.

**Acceptance Scenarios**:

1. **Given** the Packers (`#203731`) in the dark theme, **When** the roster opens, **Then** "Roster
   Management" reads in a green with at least 4.5:1 contrast.
2. **Given** the dark theme, **When** a team's color already reads (KC's red is the darkest case),
   **Then** it shows unchanged or as close to it as 4.5:1 allows.

---

### User Story 2 - The same rule everywhere, for all 32 teams and both themes (Priority: P1)

Wherever a team's color is text, in any screen and theme, it reads at 4.5:1 or more.

**Why this priority**: the problem is the rule, not five screens. A light team color (NO's gold, the
Jets' white) disappears in the light theme the same way.

**Independent Test**: each of the 32 teams' primary and secondary colors, adjusted for each theme,
measures at least 4.5:1 against that theme's hardest surface. No place in the game uses a team color
as text without the adjustment.

**Acceptance Scenarios**:

1. **Given** any of the 32 teams, **When** its color is text in the light or the dark theme,
   **Then** it measures at least 4.5:1 against the surface behind it.
2. **Given** the game's code, **When** a team color is set as a text color, **Then** it goes through
   the adjustment.

---

### User Story 3 - Decisions and the play-by-play read in the light theme (Priority: P2)

In the light theme, the 4th down card and the play-by-play rows show their values and descriptions
in the theme's text colors.

**Why this priority**: RED-50. The text is there, but white on a light background.

**Independent Test**: in the light theme, the 4th down card's score, down, distance, spot and
option titles, and the play-by-play's description, use the theme's text colors, not white.

**Acceptance Scenarios**:

1. **Given** the light theme, **When** the pause modal shows a 4th down decision, **Then** its
   values read in the theme's text color.
2. **Given** the dark theme, **When** the same opens, **Then** it looks as it did.

### Edge Cases

- A text on a panel that is dark in both themes is checked against that panel, and doesn't get
  darker in the light theme.
- A team color used as a background, border or accent stays the team's own color.
- Before the theme is known (the first render), the text uses the dark theme's adjustment, the
  default look, and then follows the theme.
- A color with no hue (black, white, gray) moves only in lightness.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every text in a team's color MUST reach at least 4.5:1 contrast against the surface
  behind it, in both themes, for all 32 teams' primary and secondary colors.
- **FR-002**: The adjustment MUST keep the team's hue, changing lightness only as far as needed.
  A color that already reaches 4.5:1 MUST stay as it is.
- **FR-003**: Team colors used as backgrounds, borders or accents MUST stay unchanged.
- **FR-004**: No place in the game MUST set a team color as a text color without the adjustment.
- **FR-005**: The 4th down card and the play-by-play MUST use the theme's text colors instead of
  fixed white (RED-50).
- **FR-006**: Each fix MUST ship with a test that fails without it.

### Key Entities

- **Team color**: a team's primary or secondary hex color, as stored.
- **Surface**: the background behind a text: a theme surface (background, card, muted) or a fixed
  panel.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 64 of 64 team colors (32 teams, primary and secondary) measure at least 4.5:1 after
  adjustment, in both themes.
- **SC-002**: 0 places in the game set a raw team color as a text color.
- **SC-003**: The five places the issue named read at least 4.5:1 with the Packers in the dark
  theme.
- **SC-004**: The 4th down card and the play-by-play use no fixed white text in the light theme.

## Assumptions

- The owner's choices of 2026-10-14: every place, RED-50 folded in, the team's shade adjusted.
- WCAG 2 contrast (relative luminance) is the measure; 4.5:1 is the issue's own threshold.
- Out of scope: the site at redzoneboss.com (outside `/play`), the new design (RED-26), and other
  fixed colors not tied to a team outside RED-50's two components.
