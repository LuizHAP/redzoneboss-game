# Feature Specification: Sign In With Google, Apple or Discord, Invites Still Required

**Linear**: RED-62 (https://linear.app/redzonegame/issue/RED-62/login-com-google-no-jogo-supabase-auth)

**Feature Branch**: `lpansarini/red-62-login-com-google-no-jogo-supabase-auth`

**Created**: 2026-10-24

**Status**: Draft

**Input**: User description: "Linear RED-62, filed 2026-10-12. The owner answered its three
questions on 2026-10-24: 'google, apple e discord, pode escolher o usuario e somente quem tem invite
consegue jogar'."

## Original Issue

**RED-62: Login com Google no jogo (Supabase Auth)**

Team RedzoneGame · no project · no milestone · no labels · priority Medium · created 2026-10-12 ·
related RED-56 · no comments. The owner's answers to its questions (2026-10-24, in the session):
Google, Apple and Discord; the player chooses a username; only invited people can play.

> ## Contexto
>
> Pedido de 2026-10-12: "outra coisa que precisa pensar também é o login via google, já que o
> supabase suporta". Hoje o jogo (`/play`, depois da RED-56) só tem email e senha: `signUp` e
> `signInWithPassword` em `packages/website/game/lib/auth.tsx`, a sessão em cookies via
> `@supabase/ssr`.
>
> ## O que já ajuda
>
> - Criar o usuário funciona igual: o trigger `on_auth_user_created` (`handle_new_user`) cria a
>   linha em `public.users` para qualquer cadastro, e sem `username` no metadata usa a parte do email
>   antes do `@`, com as regras de nome válido e único.
> - A lista de redirecionamento de login já cobre `/play/**` (local em `supabase/config.toml`; o
>   projeto real precisa de `https://redzoneboss.com/play/**`, passo do dono na RED-56).
> - A política de privacidade (`/privacy`) existe e pode ser o link exigido pela tela de
>   consentimento do Google.
>
> ## Escopo proposto
>
> 1. Botão "Continue with Google" no login e no cadastro do jogo (a interface do jogo é em inglês).
> 2. `signInWithOAuth({ provider: 'google' })` com PKCE e uma rota de retorno no jogo (por exemplo
>    `/play/auth/callback`) que troca o código pela sessão (`exchangeCodeForSession`) e segue as
>    regras de hoje: sem franquia vai para a escolha de franquia, com franquia vai para a Central, e
>    respeita o `returnUrl` do jogo.
> 3. Local: `[auth.external.google]` no `supabase/config.toml`, com o segredo por variável de
>    ambiente (nunca no git), e o retorno do Google apontando para a Supabase local.
> 4. Conta que já existe com o mesmo email: a Supabase liga as identidades quando o email está
>    confirmado. Testar os dois caminhos (primeiro senha e depois Google, e o contrário).
> 5. Política de privacidade: incluir o que vem do Google (nome, email, foto) e para quê.
>
> ## Passos do dono (fora do código)
>
> - Google Cloud: projeto, tela de consentimento (nome do app, logo, domínio redzoneboss.com já
>   verificado no Search Console, link da `/privacy`), e um OAuth Client ID do tipo Web com o retorno
>   `https://<projeto>.supabase.co/auth/v1/callback`.
> - Supabase (projeto real) → Authentication → Providers → Google: Client ID e Secret.
>
> ## Perguntas para o dono
>
> - Só Google, ou também Apple e Discord (o Discord já está no plano de comunidade)?
> - O cadastro com Google pede um nome de usuário na primeira entrada, ou fica com o gerado a partir
>   do email?
> - Entra antes da abertura do teste fechado?

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An invited player signs in with Google, Apple or Discord (Priority: P1)

An invited player opens the game's login or sign-up screen, picks "Continue with Google" (or Apple,
or Discord), approves on the provider's page and lands in the game the way an email sign-in does: no
franchise yet goes to the franchise choice, a franchise goes to the Central, a game return address
is kept.

**Independent Test**: with a provider enabled locally, sign in with an invited email.

**Acceptance Scenarios**:

1. **Given** an invited email with no account, **When** the player continues with a provider using
   that email, **Then** an account is created and the player is signed in.
2. **Given** an account made with email and password, **When** the same person continues with a
   provider that confirms the same email, **Then** they reach the same account (Supabase links the
   identity), and the reverse also holds.
3. **Given** the player arrived at login from a game page, **When** they finish the provider's
   page, **Then** they return to that page.

### User Story 2 - Someone without an invite cannot get in this way (Priority: P1)

A person whose provider email is not on the invite list (or whose invite was revoked) finishes the
provider's page and comes back to the login screen with the same clear message the sign-up form
shows, and no account is created.

**Acceptance Scenarios**:

1. **Given** an email without an invite and the game closed, **When** they continue with a
   provider, **Then** they see "This email has no invite to Redzone Boss yet…" and no account exists.
2. **Given** Apple's Hide My Email (a private relay address), **When** the sign-in is refused,
   **Then** the message tells them to share their real email with Apple or use the email the invite
   went to.
3. **Given** the player cancels on the provider's page, **When** they come back, **Then** the login
   screen says the sign-in was cancelled and nothing else changes.

### User Story 3 - A new player chooses their username (Priority: P2)

The first time someone gets an account through a provider, the game asks for a username before the
franchise choice, prefilled with the one made from their email, with the same rules as the profile
(3 to 20 letters, digits or underscores, not taken).

**Acceptance Scenarios**:

1. **Given** a first provider sign-in, **When** the account is made, **Then** the player sees
   "Choose your username" before anything else in the game.
2. **Given** a taken or invalid name, **When** they save, **Then** they see why and stay on the step.
3. **Given** they leave the step without saving, **When** they open the game again, **Then** the
   step comes back until a name is saved.
4. **Given** an account made with email and password, or a returning provider player, **When** they
   sign in, **Then** they never see the step.

### Edge Cases

- A provider whose flag is off shows no button; its flag starts off everywhere.
- A provider that sends no email (or an unconfirmed one) cannot match an invite, so it is refused
  like any uninvited email.
- With the game open to everyone (flag on), provider sign-up works for anyone, as email sign-up
  does.

## Requirements _(mandatory)_

- **FR-001**: Login and sign-up MUST offer "Continue with Google", "Continue with Apple" and
  "Continue with Discord", each shown only while its feature flag is on in `/admin/flags` **and**
  the provider is connected in Supabase (owner, 2026-10-25: switched there, without a deploy, and
  never a button for a provider whose connection is missing). `/admin/flags` says whether each
  provider is connected.
- **FR-002**: The provider's return MUST go through a game route that turns the code into the
  cookie session and then follows the game's entry rules and its return address (game paths only).
- **FR-003**: Account creation through a provider MUST be refused for an email without an active
  invite while the game is closed (the database check already in place for every sign-up), and the
  login screen MUST say so in words a player understands.
- **FR-004**: An account made through a provider MUST be asked to choose its username once, with the
  profile's rules, before the franchise choice; other accounts are never asked.
- **FR-005**: The privacy page MUST say what each provider shares (name, email, picture) and what
  the game keeps of it.
- **FR-006**: Local development MUST be able to enable each provider with its own credentials from
  environment variables, never committed.

## Success Criteria _(mandatory)_

- **SC-001**: An invited player gets from the login screen into the game with a provider in under
  a minute, without typing a password.
- **SC-002**: No account can be created through a provider for an uninvited email while the game is
  closed (tested on the database and in the callback).
- **SC-003**: Every provider account has a username its owner chose.

## Assumptions

- The three providers go live one at a time, as the owner sets each up (Apple needs a paid Apple
  Developer Program membership and a client secret Supabase asks to renew every six months); the
  game shows only the configured ones.
- The username step reuses the profile's validation; changing it later stays in the profile.
- Measuring provider sign-ins in PostHog is left out (the email login event stays as it is).
