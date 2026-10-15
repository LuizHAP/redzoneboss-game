# Feature Specification: The Live Field Shows by Default, and the Game Remembers the Coach's Choice

**Linear**: RED-70 (https://linear.app/redzonegame/issue/RED-70/campo-do-jogo-ao-vivo-comeca-escondido)

**Feature Branch**: `lpansarini/red-70-campo-do-jogo-ao-vivo-comeca-escondido`

**Created**: 2026-10-15

**Status**: Clarified

**Input**: User description: "Linear RED-70, started on 2026-10-15 after RED-69 merged (PR #33,
87e0e27). The owner said 'Continue com a próxima spec'. The live game's field starts hidden behind
the eye button, so the first touchdown of the week 2 game went by with no replay."

## Original Issue

**RED-70: Campo do jogo ao vivo começa escondido**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Low · created
2026-10-13 · no comments · no relations.

> ## Contexto
>
> O campo do jogo ao vivo (linha de scrimmage, marcador da 1ª descida e replay dos lances, com o
> rótulo TOUCHDOWN) só aparece depois de clicar no ícone de olho ("Show field") da barra do jogo. Sem
> isso, a tela mostra só o placar e os jogos da rodada. No jogo da semana 2, o primeiro touchdown
> passou sem replay nenhum.
>
> ## Pronto quando
>
> - O campo aparece por padrão.
> - O botão continua escondendo o campo, e o jogo lembra a escolha do usuário.

## Clarifications

### Session 2026-10-15 (facts found, and the owner's answers)

Facts found in the code (main at 87e0e27):

- **The field starts hidden on every visit.** The live page's own state holds the field's visibility
  and starts it off. Nothing saves the choice, so each game, and each reload, starts with the field
  hidden again.
- **The eye button in the live bar** toggles it ("Show field" / "Hide field").
- **The field shows only once the coin toss and the kickoff are over**; before that, the same slot
  shows a "Game Starting Soon" placeholder. That stays as it is.
- **The play replays** (the TOUCHDOWN label and the other highlights) are drawn over the field, so
  with the field hidden they never show.
- **How the game remembers things today**: the theme is kept in the browser; the account's settings
  (theme, sound, game speed, tutorial) are kept in the database and edited on the profile page.

The owner took the proposed answers on 2026-10-15 ("Pode ser o recomendado"):

- Q: What does a coach see the first time? → A: the field, once the coin toss and kickoff are over.
- Q: Where is the choice remembered? → A: in the browser, like the theme. The next live game, and a
  reload, open the way the coach left the field. Not chosen: in the account's settings, which would
  follow the coach to another device but needs a new database column, a migration and changes to
  the settings API, for a screen toggle.
- Q: What if the browser can't keep it (private window, blocked storage)? → A: the field shows, and
  the button still works for the game in progress; nothing breaks.
- Q: Is it one choice for every game? → A: yes, one choice, not one per game.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The field shows by default (Priority: P1)

A coach starts a live game and, once the coin toss and kickoff are over, sees the field: the line of
scrimmage, the first-down marker and the replay of each play, with the TOUCHDOWN label on a score.

**Why this priority**: it is what the issue reports. With the field hidden, the game's replays never
show and the screen is only the scoreboard and the week's games.

**Independent Test**: the live page, for a coach who never touched the eye button, shows the field
after the kickoff, and the button reads "Hide field".

**Acceptance Scenarios**:

1. **Given** a coach who never hid the field, **When** a live game passes the kickoff, **Then** the
   field shows, and the button in the live bar reads "Hide field".
2. **Given** the field shown, **When** a play scores, **Then** its replay with the TOUCHDOWN label
   shows over the field.

---

### User Story 2 - The game remembers the coach's choice (Priority: P2)

A coach who hides the field finds it hidden in the next live game, and after a reload; one who shows
it again finds it shown.

**Why this priority**: the issue's second done-when. Showing the field by default must not force it
on a coach who prefers the screen without it.

**Independent Test**: hide the field, open the live page again: the field is hidden and the button
reads "Show field". Show it, open again: it shows.

**Acceptance Scenarios**:

1. **Given** a coach who hid the field, **When** they open a live game again (another game or a
   reload), **Then** the field stays hidden and the button reads "Show field".
2. **Given** a coach who hid the field and then showed it again, **When** they open a live game,
   **Then** the field shows.
3. **Given** a browser that can't keep the choice, **When** the coach opens a live game, **Then** the
   field shows, and the button still hides and shows it for that game.

### Edge Cases

- Before the coin toss and kickoff end, the placeholder shows, whatever the choice; the choice applies
  once the field can show.
- A stored value the game doesn't recognize reads as "show".
- Two live games in two tabs: the choice made last is the one the next game opens with.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The live game MUST show the field by default, once the coin toss and kickoff are over.
- **FR-002**: The live bar's button MUST keep hiding and showing the field.
- **FR-003**: The game MUST remember the coach's last choice in the browser and apply it to the next
  live game and after a reload.
- **FR-004**: When the choice can't be read or kept, the field MUST show and the button MUST still
  work for the game in progress.
- **FR-005**: Each behavior MUST ship with a test that fails without it.

### Key Entities

- **Field preference**: whether the coach wants the live field shown; one value for every game,
  kept in the browser, "show" when absent or unreadable.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A coach who never touched the button sees the field in 100% of live games, after the
  kickoff.
- **SC-002**: After hiding the field, the next live game and a reload open with it hidden; after
  showing it, they open with it shown.
- **SC-003**: With the browser's storage unavailable, the live game opens with the field shown and no
  error.

## Assumptions

- The field's look, the replays and the live page's layout don't change.
- Out of scope: the account's settings and the profile page, the coin toss and kickoff screens, and
  the other toggles of the live bar (mute, fullscreen).

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 15/10/2026: vale a resposta
proposta nas duas.

1. **Onde guardar a escolha:** no navegador, como o tema (vale para aquele navegador, sem mudar o
   banco), ou nas configurações da conta (vale em qualquer aparelho, mas precisa de coluna nova no
   banco, migração e mudança na API de configurações)? (No navegador.)
2. **Uma escolha para todos os jogos:** quem esconde o campo num jogo encontra ele escondido nos
   próximos, até mostrar de novo? (Sim, uma escolha só.)
