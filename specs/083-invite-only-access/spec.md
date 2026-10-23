# Feature Specification: The Game Opens by Invite, Measured, With a Way Back In

**Linear**: RED-83 (https://linear.app/redzonegame/issue/RED-83/acesso-por-convite-ao-jogo-e-posthog-no-play)

**Feature Branch**: `lpansarini/red-83-acesso-por-convite-ao-jogo-e-posthog-no-play`

**Created**: 2026-10-23

**Status**: Draft

**Input**: User description: "Linear RED-83, rewritten on 2026-10-23: the owner sends the launch
invites through his Grokbot to his own list; the game must take only those emails, measure what they
do, and let them reset a forgotten password (Resend SMTP installed the same day)."

## Original Issue

**RED-83: Acesso por convite ao jogo e PostHog no /play**

Team RedzoneGame · project Modo Carreira · no milestone · no labels · no priority · created
2026-10-16, rewritten 2026-10-23 · related RED-11, RED-62, RED-86 · no comments.

> ## Contexto
>
> Pedido de 16/10/2026, revisto em 23/10/2026. O dono vai liberar o jogo para uma lista de contatos
> de marketing. O email de convite sai pelo Grokbot dele, para a lista que ele já tem, com o link
> `redzoneboss.com/play/signup`. Cada convidado cria a própria conta e senha.
>
> Hoje isso não dá certo:
>
> - a flag `game` é tudo ou nada: ligada, ela abre o `/play`, o botão "Jogar" do site e o cadastro
>   público para qualquer visitante;
> - o PostHog só roda no site (`app/(site)/layout.tsx`): o `/play` não manda nenhum evento e ninguém
>   é identificado.
>
> O SMTP próprio já está pronto: o Resend foi instalado pela Vercel em 23/10, com `redzoneboss.com`
> verificado. O dono liga o SMTP no painel da Supabase, então os emails de conta da Supabase podem
> sair.
>
> ## Escopo
>
> - **Lista de convidados** (`game_invites`, emails em minúsculas) no banco, sem acesso pelo
>   cliente. O dono carrega a lista pelo SQL Editor, com um SQL gerado do CSV dele. Os emails não
>   entram no repositório.
> - **Cadastro só para convidados.** O banco recusa criar conta (`auth.users`) para um email fora da
>   lista. Assim ninguém fura pelo site, pela API da Supabase ou por outro caminho. A tela de
>   cadastro mostra uma mensagem clara para quem não tem convite.
> - **Jogo só para convidados com a flag desligada.**
>   - A flag `game` continua desligada para o público: o botão do site some e o `/play` segue
>     fechado para quem não tem sessão.
>   - Login e cadastro abrem para os convidados entrarem.
>   - As telas e as Server Actions do `/play` aceitam uma conta convidada mesmo com a flag
>     desligada. Uma conta fora da lista recebe 404 nas telas e o jogo fechado nas ações.
>   - Com a flag ligada, o jogo abre para todos, como hoje.
> - **PostHog no** `/play`, com o jogador identificado pelo id do Supabase e estes eventos: login,
>   franquia escolhida, jogo iniciado, jogo terminado e semana avançada. Usa o mesmo projeto do
>   site. É preciso conferir se o texto da `/privacy` cobre esses eventos.
> - **Esqueci a senha** (pedido do dono, 23/10/2026: o projeto não tem hoje). A tela de login ganha
>   "Forgot password?". A pessoa informa o email e a Supabase manda o link pelo SMTP do Resend. O
>   link abre uma tela do `/play` para criar a nova senha, e a pessoa entra com ela. A resposta não
>   diz se o email tem conta. O endereço de retorno precisa estar entre os redirects permitidos da
>   Supabase: local em `supabase/config.toml`, e no projeto real o dono confere em Authentication →
>   URL Configuration.
> - Fora daqui:
>   - Login com Google (RED-62).
>
> ## Pronto quando
>
> - Um email fora da lista não consegue criar conta pela tela nem direto pela API da Supabase
>   (teste no banco).
> - Uma conta fora da lista recebe 404 nas telas do `/play` e o jogo fechado nas Server Actions. Uma
>   conta da lista joga com a flag desligada (testes, mais uma checagem no ar com a conta do dono).
> - Um visitante sem sessão continua recebendo 404 no `/play`, fora login e cadastro, com a flag
>   desligada.
> - Um jogador pede o link, cria a nova senha e entra com ela (testes, mais uma checagem no ar com a
>   conta do dono depois do SMTP ligado).
> - Os eventos chegam ao projeto PostHog do redzoneboss.com com o jogador identificado. Quem confere
>   é o dono, no painel.
> - Cada comportamento novo tem um teste que falha sem a mudança.
>
> ## Relações
>
> Depende da RED-11 (merged). Relacionada à RED-62 (Google) e à RED-86 (leitura da flag no proxy
> com limite de 2 s).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An invited person signs up and plays while the game is closed (Priority: P1)

The owner puts the emails of his list in the database and sends them the sign-up link. Each invited
person creates an account and plays, while the public still sees no game.

**Independent Test**: With the flag off, invite an email, sign up with it and play a snap; sign up
with another email and be refused.

**Acceptance Scenarios**:

1. **Given** the flag off and an invited email, **When** the person signs up, **Then** the account
   is created and the game opens for it.
2. **Given** the flag off and an email off the list, **When** the person signs up, **Then** no
   account is created and the screen says the email has no invite yet.
3. **Given** the flag off, **When** someone creates an account through Supabase's API directly,
   **Then** the database refuses it the same way.
4. **Given** the flag off and a signed-in account off the list (made before the invites), **When**
   it opens a game screen or calls a game action, **Then** it gets the not-found page or the game
   closed.
5. **Given** the flag off and no session, **When** someone opens `/play` beyond login, sign-up and
   the password screens, **Then** they get the not-found page, as today.
6. **Given** the flag on, **When** anyone signs up or plays, **Then** it works as today.

### User Story 2 - A player who forgot the password gets back in (Priority: P2)

**Independent Test**: Ask for the link from the login screen, open it, choose a new password, sign
in with it.

**Acceptance Scenarios**:

1. **Given** the login screen, **When** the player follows "Forgot password?" and sends the email,
   **Then** the screen says a link is on its way whether or not the email has an account.
2. **Given** the link opened in the same browser, **When** the player saves a new password twice
   typed alike, **Then** they enter the game, and sign in with it from then on.
3. **Given** a link expired or opened elsewhere, **When** the reset screen opens, **Then** it says
   so and offers a new link.

### User Story 3 - The owner sees what the invited do (Priority: P3)

**Independent Test**: Sign in, choose a franchise, start and finish a game, advance the week, and
see the events under the account's id in PostHog.

**Acceptance Scenarios**:

1. **Given** a signed-in player, **When** the game loads, **Then** PostHog knows them by their
   account id, never their email, and forgets them on sign-out.
2. **Given** the player signs in, chooses a franchise, starts a game, finishes it on screen and
   advances the week, **Then** `game_login`, `franchise_chosen`, `game_started`, `game_finished`
   and `week_advanced` are sent once each.
3. **Given** the privacy page, **Then** it names the game's accounts and these events.

### Edge Cases

- An invite written with capitals: stored lowercase (the table refuses otherwise); the sign-up
  matches case-insensitively.
- A game opened after it ended does not count as finished again.
- An account the owner adds from the Supabase dashboard goes through Supabase Auth and also needs
  the invite; the owner's own SQL inserts into `auth.users` are not sign-ups and are not checked.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The database MUST keep invited emails in `game_invites`, lowercase, unreadable and
  unwritable through the data API.
- **FR-002**: While the `game` flag is off, the database MUST refuse an account that Supabase Auth
  creates for an email not in `game_invites`; with the flag on it MUST accept any.
- **FR-003**: The sign-up screen MUST tell a refused email it has no invite yet.
- **FR-004**: While the flag is off, the proxy MUST let through the login, sign-up and password
  screens and any request carrying a Supabase session cookie, reading only the cookie's presence,
  and answer anything else with the not-found page, as today.
- **FR-005**: While the flag is off, a game screen MUST answer a signed-in account off the list with
  the not-found page, and a game action MUST answer it `game_closed`; an invited account plays.
- **FR-006**: The invite check MUST NOT add a database round trip to a snap.
- **FR-007**: The login screen MUST link to a forgot-password screen that asks Supabase for a reset
  link back to the game's reset screen and answers the same for any email.
- **FR-008**: The reset screen MUST save a new password typed twice alike for the account the link
  signed in, then open the game; with no such account it MUST offer a new link.
- **FR-009**: `/play` MUST load PostHog with the site's key, identify the player by the Supabase
  account id, reset on sign-out, and send the five events of User Story 3.
- **FR-010**: The privacy policy MUST cover the game's accounts, its analytics events and the email
  service.
- **FR-011**: `yarn db:reset`'s local account MUST still be created, by inviting it first.
- **FR-012**: Each behaviour MUST be covered by a test that fails without it.

## Success Criteria _(mandatory)_

- **SC-001**: 0 accounts created for emails off the list while the flag is off.
- **SC-002**: A snap costs the same number of queries as before the change.
- **SC-003**: A player who forgot the password is back in the game in under 2 minutes after asking.
- **SC-004**: The owner sees the five events, per account id, in PostHog after his first session.

## Assumptions

- The invite check reads `session_user = 'supabase_auth_admin'`: Supabase Auth connects as that role
  for sign-ups and the dashboard's Add user, so the owner's SQL Editor and the tests' direct inserts
  (as the database owner) are not checked. This keeps every existing test and script that inserts
  accounts directly unchanged, and still refuses every path a visitor has.
- Supabase Auth answers a refusal from the database as "Database error saving new user", with no
  detail; the sign-up screen reads that message as the missing invite, the only refusal sign-up can
  meet.
- The game's info screens (`/play/about`, `/play/help`) are static and hold no player data; a
  signed-in account off the list can reach them while the game is closed, since the proxy reads only
  the cookie. Every screen with player data checks the invite.
- The reset link uses Supabase's default PKCE flow, so it opens signed in only in the browser that
  asked for it; the screens say so.
- The site has no consent banner today; the game's analytics follow the site's (PostHog loads with
  the key, as on the site).
