# Feature Specification: The league leaders open the player's page

**Linear**: RED-110 (https://linear.app/redzonegame/issue/RED-110/standings-lideres-da-liga-abrem-a-pagina-do-jogador)

**Feature Branch**: `lpansarini/red-110-standings-lideres-da-liga-abrem-a-pagina`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "RED-110: Standings: líderes da liga abrem a página do jogador. Every row of the Standings "Players" tab, the leaders and the "Your player" row, links to the player's page, and the page counts the visit as coming from the Standings."

## Original Issue

**RED-110: Standings: líderes da liga abrem a página do jogador**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · created 2026-11-25 ·
no comments.

> ## Contexto
>
> A RED-103 criou a página do jogador (`/play/players/<id>`) e ligou a ela o nome do jogador nas notícias. A aba "Players" do Standings lista os líderes de cada categoria, mas as linhas não são clicáveis: `PlayerPerformance` aceita `onPlayerClick`, e `standingsScreen` não passa.
>
> ## Escopo
>
> - Cada líder da aba "Players", e a linha "Your player", leva à página do jogador.
> - A página conta a visita com a origem `standings`.
>
> ## Pronto quando
>
> - Clicar num líder da aba Players abre a página dele, com teste.

## Clarifications

### Session 2026-11-25

- Q: Should the back link return to the category the coach came from? → A: Yes, the same category (owner accepted the proposed default).

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page Carreira, block
"Líderes da liga abrem o jogador (RED-110)", drawn on 2026-11-25:

- **Standings · líderes como link (RED-110)** (`LeadersLinks.dc.html`): the Players tab on Rushing
  Yards. Every top 10 row and the "Your player" row (Josh Jacobs, 14th, for a Packers coach) is a link.
  The 9th row (Jahmyr Gibbs) shows the hover state: a muted background and the name underlined, with
  the browser's status bar showing `/play/players/00-0039139?from=standings&category=rushingYards`.
  The 3rd row shows the keyboard focus ring.
- **Standings · líderes como link, celular, tema claro (RED-110)** (`LeadersLinksPhone.dc.html`).
- **Player · vindo dos líderes (RED-110)** (`PlayerFromLeaders.dc.html`): the RED-103 player page with
  the back link "← League leaders". The Player artboard gained a `from` option (`news` by default), so
  the RED-103 boards are unchanged.

The rows keep the rest of their look from the Standings "Players" tab.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Open a leader's page from the Standings (Priority: P1)

A coach looks at the rushing yards leaders on the Standings "Players" tab and wonders how the
3rd-place running back is doing. He clicks the row and lands on that player's page, with his season
stats and his rank in each category.

**Independent Test**: On the Standings "Players" tab, every leader row is a link to that player's
page; following one opens the page of that player.

**Acceptance Scenarios**:

1. **Given** the Players tab on any category, **When** it lists the leaders, **Then** each row is a
   link to that leader's page.
2. **Given** a leader row, **When** the coach clicks it, **Then** the player's page opens for that
   player.
3. **Given** the coach's team has a player outside the top 10, **When** the "Your player" row shows
   under the list, **Then** it is also a link to that player's page.
4. **Given** a leader row, **When** the coach opens it in a new tab (middle click or the browser's
   menu), **Then** the new tab opens the player's page and the Standings stay in the first tab.
5. **Given** the coach switches category, **When** the new leaders show, **Then** each row links to
   its own player.

### User Story 2 - Come back to the leaders and count the visit (Priority: P2)

A coach who opened a player from the Standings wants to go back to the leaders, not to the news.
The owner wants to see how many player pages are opened from the Standings next to those opened
from the news.

**Independent Test**: Open a player page from the Standings: the back link leads to the league
leaders, and the visit is sent with the origin `standings`. Open one from the news: the back link
still reads "← League news" and the origin is `news`.

**Acceptance Scenarios**:

1. **Given** a player page opened from the Standings, **When** it shows, **Then** its back link
   reads "← League leaders" and leads to the Standings "Players" tab, on the category the coach
   came from (e.g. rushing yards).
2. **Given** a player page opened from the Standings, **When** it opens, **Then** the visit is
   counted with the origin `standings` and the player's position.
3. **Given** a player page opened from a news story or by its address, **When** it opens, **Then**
   the back link and the counted origin stay as today (`news` or `direct`, "← League news").

### Edge Cases

- A leader who changed teams during the season: the row and the page both show him; the page shows
  his current team, as it does today.
- A category with no leaders yet: the tab shows its empty message, with no links.
- The page address with an unknown origin (`?from=anything`): the page counts it as `direct` and
  shows the news back link, as today.
- A player page reloaded after arriving from the Standings: the origin stays in the address, so the
  back link and the counted origin stay the same.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every leader row on the Standings "Players" tab MUST be a link to that player's page.
- **FR-002**: The "Your player" row under the leaders MUST be a link to that player's page.
- **FR-003**: The rows MUST be real links, so the browser can open them in a new tab; a plain click
  opens the page in the same tab, as the news links do.
- **FR-004**: The link MUST tell the player page that the coach came from the Standings.
- **FR-005**: A player page opened from the Standings MUST show a back link "← League leaders" to
  the Standings "Players" tab.
- **FR-006**: A player page opened from the news or by its address MUST keep today's back link and
  origin.
- **FR-007**: Opening a player page from the Standings MUST be counted with the origin `standings`
  (see Measurement).

## Measurement _(mandatory)_

- No new event. `player_page_viewed` gains a third value for `source`: `standings`, besides `news`
  and `direct`. Its catalog description names the Standings as an origin.
- The engagement dashboard chart `player_pages_by_source` already breaks down by `source`, so it
  shows the new origin as its own line; its description names the Standings.
- `feature_used` with `player.page` is sent as today; no new feature.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100% of the rows on the Standings "Players" tab, in every category, link to their
  player's page.
- **SC-002**: A coach reaches a leader's page from the Standings in one click.
- **SC-003**: After the merge, player pages opened from the Standings show as their own origin on
  the engagement dashboard.

## Assumptions

- The "Players" tab is the only place listing the league leaders; the leaders shown on the player
  page's rank cards stay plain text, which is out of scope.
- The link opens in the same tab by default, like every other link of the game; the coach can open
  it in a new tab himself. Forcing a new tab is not asked for.
- The "All league leaders →" link on the player page stays as it is, even when the back link also
  leads to the leaders.
- The other tabs of the Standings (team stats, games) keep their player names as text.
