# Feature Specification: The Closed Game Shows a Maintenance Page, and the Owner Runs Flags From /admin

**Linear**: RED-91 (https://linear.app/redzonegame/issue/RED-91/jogo-em-manutencao-feature-flags-no-admin-e-botao-de-admin-no-jogo)

**Feature Branch**: `lpansarini/red-91-jogo-em-manutencao-feature-flags-no-admin-e-botao-de-admin`

**Created**: 2026-10-24

**Status**: Draft

**Input**: The owner, in chat on 2026-10-24 right after RED-90 merged: with the game's flag off the
owner could not sign in to `/admin` (signing in lands on `/play`, which answered 404 to anyone not
invited, the owner included), so the flag could only be turned on and off in the SQL Editor. The
owner asked for a maintenance page instead of the 404, a page in `/admin` to turn the feature flags
on and off (drawn first in the design artifact), an extra button for the admin account, `/admin`
kept closed to anyone else, and the game's "Change Team" removed.

## Original Issue

**RED-91: Jogo em manutenção, feature flags no /admin e botão de admin no jogo**

Team RedzoneGame · no project · no milestone · label Feature · priority High · created 2026-10-24 ·
no comments.

> Pedido do dono em 2026-10-24, depois do merge da RED-90.
>
> Hoje, com a flag `game` desligada, o login leva a `/play`, e quem não está convidado (o dono
> incluído) cai num 404. O dono não consegue entrar no /admin para ligar ou desligar o jogo, e liga
> e desliga a flag só pelo SQL Editor.
>
> ## O que entra
>
> - **Página de manutenção**: com o jogo fechado, quem não é convidado nem admin vê "Jogo em
>   manutenção" (status 503), não o 404. As telas de conta (login, cadastro, senha) seguem abertas.
> - **Admin joga com o jogo fechado**, como um convidado, para testar.
> - **Feature flags no /admin**: página com cada flag e um botão para ligar ou desligar. Desligar o
>   jogo pede confirmação na própria página. Só admin altera.
> - **Botão Admin no jogo**: no cabeçalho do jogo, só para contas admin, leva ao /admin.
> - **Rotas /admin** seguem bloqueadas para quem não é admin (404).
> - **Remover o "Change Team"** do jogo (HQ, Roster e Perfil). Ele continua só nas ferramentas de
>   desenvolvimento locais, e a ação de sair do time é recusada em produção.
>
> ## Design
>
> Claude Design https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, versão 8: artboards "Feature
> flags", "Jogo em manutenção" e o item Feature flags na Sidebar.
>
> ## Pronto quando
>
> - Com a flag desligada, uma conta que não é convidada nem admin vê a página de manutenção, e um
>   admin entra no jogo e no /admin (teste).
> - Um admin liga e desliga a flag pelo /admin, e quem não é admin não consegue (teste).
> - O botão Admin aparece só para admin (teste).
> - O Change Team some em produção, e a ação de sair do time é recusada lá (teste).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A closed game says it is in maintenance (Priority: P1)

With the `game` flag off, a visitor or an account that is neither invited nor an admin sees "Jogo em
manutenção" with a way back to the site (and to sign out, when signed in), instead of the not-found
page. The account screens stay open, so anyone can still sign in.

**Acceptance Scenarios**:

1. **Given** the flag off and no session, **When** a game address other than the account screens is
   opened, **Then** the maintenance page answers with status 503.
2. **Given** the flag off and a signed-in account neither invited nor admin, **When** any game screen
   or the game's entry is opened, **Then** the account is sent to the maintenance page.
3. **Given** the flag on, or a visitor who may play, **When** the maintenance address is opened,
   **Then** they are sent to the game.

### User Story 2 - An admin plays and reaches /admin while the game is closed (Priority: P1)

An admin counts as invited: signing in with the flag off opens the game, and the game's header shows
an Admin button that opens `/admin`. Nobody else sees the button, and `/admin` stays a 404 for them.

**Acceptance Scenarios**:

1. **Given** the flag off and an admin account, **When** a game screen or a game action is used,
   **Then** it works as for an invited player.
2. **Given** an admin, **When** the game's header renders, **Then** it shows Admin linking to
   `/admin`; **Given** any other account, **Then** it does not.

### User Story 3 - The owner turns feature flags on and off in /admin (Priority: P1)

`/admin/flags` lists every feature flag with its name, description, state and last change, and a
switch. Turning the game off asks for confirmation in the page; turning it on does not. The sidebar
has a Feature flags item.

**Acceptance Scenarios**:

1. **Given** an admin, **When** the game's switch is turned off and confirmed, **Then** the flag is
   stored off, its change time updates and this server answers closed at once (others within 15 s).
2. **Given** a non-admin, **When** the flag action is called, **Then** it answers not found and
   nothing changes. **Given** an unknown key, **Then** it is refused.

### User Story 4 - Change Team leaves the game (Priority: P2)

Players no longer see Change Team on the HQ, the roster or the profile. Locally it stays in the
development tools, and the server refuses leaving the team (and the change-team franchise screen) in
production.

**Acceptance Scenarios**:

1. **Given** production, **When** the HQ, roster or profile renders, **Then** no Change Team shows,
   and the leave-team action is refused with the career intact.
2. **Given** development, **When** the HQ renders, **Then** the development tools still hold Change
   Team.

### Edge Cases

- A Server Action posted while the game is closed and the visitor has no session keeps today's
  "action not found" answer.
- A flag read that fails keeps the last answer (unchanged `isGameOpen`).
- Changing a flag on one server leaves others on their cached answer for up to 15 s; the page says
  so.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: With the game closed, a request without a session to a game address other than the
  account screens MUST get the maintenance page with status 503.
- **FR-002**: With the game closed, a signed-in account that is neither invited nor admin MUST be
  sent to the maintenance page from every game page.
- **FR-003**: The maintenance page MUST send to the game anyone who may play now.
- **FR-004**: An admin MUST be able to play while the game is closed (pages and actions).
- **FR-005**: The game's header MUST show an Admin link to `/admin` to admins only.
- **FR-006**: `/admin/flags` MUST list the feature flags and let an admin switch each one, with an
  in-page confirmation before the game is turned off.
- **FR-007**: The flag action MUST answer not found to non-admins, refuse unknown keys, store the
  change time and drop this server's cached game answer.
- **FR-008**: Change Team MUST not show in production; the leave-team action and the change-team
  franchise screen MUST be refused there.
- **FR-009**: `/admin` MUST stay not found for anyone who is not an admin.

### Key Entities

- **Feature flag** (`feature_flags`, existing): key, enabled, updated_at. No schema change.
- **Admin** (`admins`, from RED-90): now also read by the game's session check.

## Success Criteria _(mandatory)_

- **SC-001**: The owner turns the game off and on from `/admin` without the SQL Editor.
- **SC-002**: With the game off, the owner signs in and reaches the game and `/admin`; a stranger
  sees the maintenance page, never a bare 404.
- **SC-003**: No production screen offers Change Team.

## Assumptions

- The maintenance page is the closed game's answer for everyone, now that the game has launched;
  hiding the game behind a 404 was a pre-launch need.
- Admins keep playing with the flag off, like invited players, so the owner can test.
- Only `game` exists today; the page lists whatever rows `feature_flags` holds, with names and
  descriptions for known keys.
