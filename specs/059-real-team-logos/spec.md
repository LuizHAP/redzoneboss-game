# Feature Specification: The Real Teams' Logos in the Game

**Linear**: RED-59 (https://linear.app/redzonegame/issue/RED-59/logos-dos-times-reais-no-jogo)

**Feature Branch**: `lpansarini/red-59-logos-dos-times-reais-no-jogo`

**Created**: 2026-10-25

**Status**: Draft

**Input**: User description: "Linear RED-59, filed 2026-10-12. The owner picked it on 2026-10-25
('Siga para a próxima issue'), as the highest priority left in the backlog."

## Original Issue

**RED-59: Logos dos times reais no jogo**

Team RedzoneGame · no project · no milestone · label Feature · priority Medium · created
2026-10-12 · related RED-57, RED-60 · no comments.

> ## Contexto
>
> Na RED-57 (2026-10-11) ficou decidido que o jogo mantém a liga real e ganha os logos dos times. A
> liga fictícia vira só uma demonstração, usada nos prints de marketing.
>
> Hoje nenhum time tem logo: a coluna `teams.logo_url` existe mas está vazia nas 32 linhas, e o
> `TeamMark` (`packages/website/game/components/team/teamMark/teamMark.tsx`) desenha uma caixa com
> as cores e a sigla.
>
> ## Escopo
>
> - O logo de cada um dos 32 times onde hoje aparece o `TeamMark`: escolha de franquia, Central,
>   placar, jogo ao vivo, classificação e calendário.
> - O `TeamMark` continua como reserva quando um time não tiver logo.
> - Uma migration nova preenchendo `logo_url`, sem editar as já aplicadas.
>
> ## Perguntas em aberto (resposta proposta entre parênteses)
>
> 1. De onde vêm as imagens: copiadas para o repositório ou apontando para o CDN de um terceiro,
>    como a ESPN? (Copiadas para `public/`, para não depender de terceiros. A fonte e o download
>    precisam de ok antes.)
> 2. Com a liga de demonstração da RED-57 carregada, os logos somem e volta a caixa com a sigla?
>    (Sim: a demo não pode mostrar logo real.)
>
> ## Risco, aceito em 2026-10-11
>
> Logo é marca registrada e também desenho protegido por direito autoral. É o alvo mais comum de
> pedido de remoção (DMCA), e um pedido pode chegar à hospedagem e derrubar o domínio inteiro, com o
> site junto. Revisar antes de cobrar pelo jogo ou abri-lo ao público.
>
> ## Pronto quando
>
> - Os 32 times aparecem com o logo em todas as telas que hoje usam o `TeamMark`.
> - Com a liga de demonstração carregada, nenhum logo real aparece.

## Clarifications

### Session 2026-10-25

- Q: Where do the 32 logo images come from? → A: ESPN's 500 px PNGs, from nflverse's public list,
  copied into the repository (`public/teamLogos/`), not loaded from ESPN's CDN.
- Q: With the demo league loaded, do the logos go? → A: Yes, as the issue's "Pronto quando" says:
  the demo never shows a real logo.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A player sees their team's logo across the game (Priority: P1)

A player picking a franchise, reading the Central, watching a live game, the standings or the
schedule sees each real team's logo where today a colored box with the abbreviation stands.

**Why this priority**: the owner decided the game keeps the real league with its marks; the logos
are the most visible part of it.

**Independent Test**: open each of those screens on a stack with the migration applied and see the
32 logos.

**Acceptance Scenarios**:

1. **Given** the migration applied, **When** a player opens the franchise choice, **Then** each of
   the 32 teams shows its logo.
2. **Given** a live game, **When** the scoreboard shows, **Then** both teams show their logos.
3. **Given** the Central, the standings and the schedule, **When** they show a team, **Then** it
   shows its logo.

### User Story 2 - A team without a logo still reads (Priority: P2)

A team whose logo is missing or fails to load shows the colored box with its abbreviation, as today.

**Acceptance Scenarios**:

1. **Given** a team with no logo address, **When** any screen shows it, **Then** the box with its
   colors and abbreviation shows.
2. **Given** a logo that fails to load, **When** the screen shows the team, **Then** the box shows
   instead of a broken image.

### User Story 3 - The demo league never shows a real logo (Priority: P1)

With the fictional demo league of RED-57 loaded (`yarn db:demo-league`, for the site's prints), no
real logo appears; every team shows its box.

**Acceptance Scenarios**:

1. **Given** the demo league loaded, **When** any screen shows a team, **Then** it shows the box
   with the demo team's colors and abbreviation, never a real logo.
2. **Given** `yarn db:reset` after the demo, **When** the real league comes back, **Then** the logos
   come back.

### Edge Cases

- Small sizes (the career bar's dot, the standings rows): the logo stays legible or the screen keeps
  the box where a logo would be unreadable.
- Dark and light themes: logos keep their own colors; no logo disappears on either background.
- Offline or a slow network: the game never waits on a logo to render a screen.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Each of the 32 real teams MUST have a logo the game serves from its own files: the
  500 px PNGs of ESPN's logos that nflverse's public team list points to, copied into the site's
  `public/teamLogos/` (owner, 2026-10-25: "Copiar os da ESPN"), so no screen depends on a third party.
- **FR-002**: A new migration MUST fill `teams.logo_url` for the 32 teams; applied migrations stay
  untouched.
- **FR-003**: Every screen that shows a team's mark (franchise choice, Central, career bar, live
  game scoreboard, standings, schedule) MUST show the logo through one shared component, which
  falls back to the colored box when the logo is missing or fails to load.
- **FR-004**: Loading the demo league MUST clear every team's logo address, so no real logo shows;
  `yarn db:reset` brings them back with the migrations.

### Key Entities

- **Team logo**: one image per real team, addressed from `teams.logo_url`.

## Measurement _(mandatory)_

None: the logos change how teams look, not what the player does; no new event or chart. The
franchise choice is already counted by `franchise_chosen`.

## Success Criteria _(mandatory)_

- **SC-001**: All 32 teams show their logo on every screen listed in FR-003.
- **SC-002**: With the demo league loaded, zero real logos show on any screen.
- **SC-003**: A missing or broken logo never shows a broken image; the box shows instead.

## Assumptions

- The legal risk was accepted on 2026-10-11 (the issue's "Risco" section) and is reviewed before the
  game is charged for or opened to the public.
- The site's landing page keeps its own visuals; this issue covers the game under `/play`.
- Image size is small enough for every screen (around 500 px PNG or SVG), cached by the browser.
