# Feature Specification: Account menu in the game header

**Linear**: RED-43 (https://linear.app/redzonegame/issue/RED-43/menu-da-conta-no-header-do-jogo-profile-e-sign-out)

**Feature Branch**: `lpansarini/red-43-menu-da-conta-no-header-do-jogo-profile-e-sign-out`

**Created**: 2026-11-03

**Status**: Draft

**Input**: User description: "RED-43: Menu da conta no header do jogo: Profile e Sign Out. Owner decision (2026-11-03): follow the defaults."

## Original Issue

**RED-43: Menu da conta no header do jogo: Profile e Sign Out**

Team RedzoneGame · project Modo Carreira · no milestone · label Feature · no priority · created
2026-10-08 · no comments. Attachments: PR #19 (RED-55), "Design aprovado da carreira (Claude Design)".

> ## Contexto
>
> Reescrita em 2026-10-28. A versão original pedia o header do design da carreira, com a marca
> "EZ Endzone Simulator", a navegação Career / Quick Game / Leagues e o avatar "GM". A marca virou
> Redzone Boss e esses modos não existem, então essa parte saiu.
>
> Hoje o header do jogo (`game/components/gameShell/components/gameHeader`) tem, em todas as telas:
>
> - a marca Redzone Boss;
> - o link Admin, só para admins;
> - o botão Sign Out;
> - a troca de tema (System / Light / Dark).
>
> A tela de perfil existe em `/play/profile`, mas nenhum link do jogo leva até ela.
>
> ## Escopo
>
> - Um menu da conta no header, com o nome de usuário, no lugar do botão Sign Out. Ele leva ao
>   Profile e ao Sign Out.
> - As abas Front Office e Market na barra da carreira: decidir se entram agora como "SOON" ou só
>   junto com as telas da RED-17. O FR-005 da RED-9 proíbe abas de telas que ainda não existem.
> - A paleta escura do design (quase preto, vermelho e dourado) como opção de tema: decidir se
>   ainda vale ou se sai.
>
> ## Pronto quando
>
> - De qualquer tela do jogo, o menu da conta abre o Profile e faz o Sign Out, em 1440 e 400 px,
>   sem rolagem lateral.
> - As decisões sobre as abas "SOON" e a paleta estão registradas na spec.

## Decisions

- **Front Office and Market tabs**: they do not enter now. RED-9's FR-005 forbids tabs for screens
  that do not exist; they come with the screens of RED-17. Decided 2026-11-03 (owner, "follow the
  defaults").
- **The design's dark palette** (near black, red and gold) as a theme option: it leaves. The game
  keeps System, Light and Dark as today; the brand changed to Redzone Boss and the palette belongs
  to the old "EZ Endzone" look.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Reach the Profile from any game screen (Priority: P1)

A signed-in player sees their username in the header, opens the menu and goes to the Profile.

**Why this priority**: the Profile screen exists, but nothing in the game links to it.

**Independent Test**: from the Central, the Roster and the Standings, open the account menu and
choose Profile.

**Acceptance Scenarios**:

1. **Given** a signed-in player on any game screen, **When** they open the account menu, **Then**
   it shows Profile and Sign Out.
2. **Given** the open menu, **When** they choose Profile, **Then** they land on `/play/profile`.

---

### User Story 2 - Sign out from the menu (Priority: P1)

The menu replaces the Sign Out button and signs the player out exactly as the button did.

**Why this priority**: signing out must keep working where players already look for it.

**Independent Test**: open the menu, choose Sign Out, land on the site's home page.

**Acceptance Scenarios**:

1. **Given** the open menu, **When** they choose Sign Out, **Then** the session ends and they land
   on the site's home page.
2. **Given** signing out fails, **When** they choose Sign Out, **Then** they stay on the screen.
3. **Given** the session is busy signing out, **When** the menu is read, **Then** Sign Out is
   disabled and shows the signing-out state.

---

### User Story 3 - The header holds at 400 px (Priority: P2)

At 400 px wide, the header with the brand, the Admin link, the menu and the theme switch shows no
sideways scroll.

**Why this priority**: it is a "Pronto quando" item.

**Independent Test**: open the game at 400 px as an admin with a long username.

**Acceptance Scenarios**:

1. **Given** an admin with a 20-character username at 400 px, **When** the header shows, **Then**
   nothing overflows the page's width and the username is shortened with an ellipsis.

### Edge Cases

- No session: no menu at all (as the Sign Out button today).
- A username that is not loaded: the trigger reads "Account".
- A very long username: shortened, with the full name in the menu's label.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: For a signed-in player, the header MUST show an account menu with the player's
  username, in place of the Sign Out button.
- **FR-002**: The menu MUST offer Profile, linking to the Profile screen, and Sign Out.
- **FR-003**: Sign Out MUST behave as the old button: the session ends and the player lands on the
  site's home page; a failure keeps them on the screen; it is disabled while the session is busy.
- **FR-004**: The menu MUST be keyboard operable and close on Escape or a click outside.
- **FR-005**: With no session, the header MUST show no menu.
- **FR-006**: At 1440 and 400 px the header MUST NOT cause sideways scroll, with the Admin link and
  a long username.
- **FR-007**: The career bar MUST NOT gain Front Office or Market tabs, and the theme options
  stay System, Light and Dark.

### Key Entities _(include if feature involves data)_

- **Header account**: the signed-in player's username and the two places the menu leads to.

## Measurement _(mandatory)_

- **Events**: None new.
- **Features**: new `feature_used` entries `header.account_menu`, `header.profile_link` and
  `header.sign_out`, sent from the browser as the theme switch's `header.theme_switch` is.
- **Dashboards**: the feature catalog's coverage test decides whether they need a chart or an
  `offDashboard` reason, as `header.theme_switch` has.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A player reaches the Profile in two clicks from every game screen.
- **SC-002**: Signing out takes the same two clicks or fewer, and lands where it did.
- **SC-003**: No sideways scroll at 1440 and 400 px.

## Assumptions

- The menu reuses the site's existing dropdown menu component; no new design is drawn, since it
  is a small control in an existing header, not a new screen.
- The username comes from the player's account row, read where the session is already verified.
- The theme switch stays where it is, beside the menu.
