# Feature Specification: The Owner Invites, Watches and Revokes Game Access From /admin

**Linear**: RED-90 (https://linear.app/redzonegame/issue/RED-90/admin-convites-e-acessos-do-jogo-com-convite-automatico)

**Feature Branch**: `lpansarini/red-90-admin-convites-e-acessos-do-jogo-com-convite-automatico`

**Created**: 2026-10-24

**Status**: Draft

**Input**: User description: "Linear RED-90, filed on 2026-10-24 right after the first invite wave
(8 partners, inserted by the owner in the SQL Editor and welcomed by a script outside the site). The
owner's design in Claude Design (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz, version 6) is
the base: the invites panel, the Convidar page and a sidebar with only what this issue builds."

## Original Issue

**RED-90: /admin: convites e acessos do jogo, com convite automático**

Team RedzoneGame · no project · no milestone · label Feature · priority High · created 2026-10-24 ·
related RED-61, RED-83, RED-88 · no comments.

> ## Contexto
>
> Pedido do dono em 24/10/2026, logo depois da primeira onda de convites (8 parceiros). O dono
> incluiu os emails pelo SQL Editor, e o email de boas-vindas saiu por um script, fora do site. O
> dono quer um lugar só para ver os acessos, convidar e controlar, com o convite sendo enviado
> automaticamente.
>
> Esta é a primeira entrega da área `/admin` prevista na
> [RED-61](https://linear.app/redzonegame/issue/RED-61/area-admin-com-pipeline-de-prospectos-de-parceiros-alimentada-pelo-bot).
> A lista de prospectos dela vem depois, na mesma área.
>
> ## Escopo
>
> - **Entrada no** `/admin`**:** só administradores. Uma tabela de admins no banco (decisão do
>   dono: por enquanto só ele, mas numa tabela para incluir outros depois). Os outros recebem 404.
> - **Lista de convidados**, uma linha por email:
>   - data do convite e quem convidou;
>   - email de boas-vindas enviado e entregue (pelo Resend);
>   - conta criada;
>   - franquia escolhida;
>   - jogos jogados;
>   - último acesso.
> - **Ações por convite:** reenviar o email de boas-vindas e revogar o acesso.
> - **Convidar:** um email ou uma lista colada. Ao salvar, o convite entra em `game_invites` e o
>   email de boas-vindas sai sozinho pelo Resend, sem nenhum SQL manual. Emails repetidos ou
>   inválidos aparecem antes de gravar.
> - **Email de boas-vindas no repositório:** o texto em pt-BR já aprovado e enviado em 24/10 ("Seu
>   acesso ao Redzone Boss está liberado", botão para `/play/signup`), como componente do React
>   Email, ao lado dos emails de conta da
>   [RED-88](https://linear.app/redzonegame/issue/RED-88/emails-de-conta-com-a-marca-do-redzone-boss).
>   Sem endereço de resposta (decisão do dono).
> - **Números do topo:** convidados, contas criadas, jogaram pelo menos um jogo e ativos na semana,
>   tirados do banco.
>
> ## Depois (issues à parte)
>
> - Convite automático pelo Grokbot: um endereço com token secreto para o bot gravar o convite e
>   disparar o email.
> - Convites em ondas para a lista de espera do site (`newsletter_signups`), com limite por dia e
>   um botão de pausa.
>
> ## Pronto quando
>
> - Só um admin abre o `/admin`; qualquer outra conta recebe 404 (teste).
> - Um convite feito pelo painel grava o email e manda as boas-vindas. Um email repetido não é
>   gravado de novo nem recebe outro email (teste).
> - A lista mostra o estado real de cada convidado: email entregue, conta criada, jogos.
> - Revogar tira o acesso ao jogo na próxima requisição (teste).

**Owner's notes on 2026-10-24** (in the session, while approving the design):

- The admin sidebar follows sales-crm's layout and the Redzone Boss brand.
- "Pode remover os itens que não serão, só tome base esse design por enquanto": the sidebar holds
  only Convites (with its count), Abrir o jogo, Sair and the account footer. Prospects, partners,
  the waitlist, players and the flag switch come with their own issues.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The owner invites people and the welcome email goes out by itself (Priority: P1)

The owner pastes one email or a list on the Convidar page, sees which are new, already invited or
invalid, and confirms. Each new email is stored as an invite and gets the welcome email, without any
SQL or script.

**Why this priority**: it replaces the manual SQL plus script of the first wave, the reason the
issue exists.

**Independent Test**: As an admin, paste a new email, an invited one and an invalid one, confirm,
and see one invite stored and one welcome email sent, to the new email only.

**Acceptance Scenarios**:

1. **Given** an admin on Convidar, **When** they paste emails separated by lines, commas, semicolons
   or spaces, **Then** the page lists each distinct email, lowercased, as new, already invited or
   invalid, with the counts, before anything is stored.
2. **Given** that review, **When** the admin confirms, **Then** every new email becomes an invite
   recorded as made by that admin, and each one gets one welcome email.
3. **Given** an email that is already invited, **When** it is pasted again and confirmed, **Then**
   it is not stored again and receives no email.
4. **Given** the email service refuses or fails for one email, **When** the batch is confirmed,
   **Then** the invite is still stored, its row says the email failed, and the others go out.
5. **Given** a revoked email, **When** it is pasted, **Then** the review says it will be restored,
   and confirming gives it access back and sends the welcome email again.

---

### User Story 2 - The owner sees where each invitee stands (Priority: P1)

The invites panel shows, per email, when and by whom it was invited, the welcome email's state, the
account, the franchise, the games played and the last access, with the totals on top.

**Why this priority**: the owner's first question after a wave is who got the email, who signed up
and who plays.

**Independent Test**: With invites in each state (no account, account without games, playing,
revoked, email failed), open the panel and compare every column and total with the database.

**Acceptance Scenarios**:

1. **Given** invites in several states, **When** the admin opens the panel, **Then** each row shows
   the invite date, who invited (or that it came from outside the panel), the welcome email state
   (not sent, sent, delivered, bounced or failed), whether the account exists, its franchise, its
   games played and its last access.
2. **Given** the panel, **Then** the top shows invited (not revoked), accounts created, played at
   least one game, and played in the last 7 days, counted from the database.
3. **Given** the panel, **When** the admin searches part of an email or picks a filter (all, no
   account, account without games, playing), **Then** only matching rows show, and the footer says
   how many of the total.
4. **Given** the email service reports a welcome email delivered or bounced, **When** the panel is
   opened afterwards, **Then** the row shows that state.

---

### User Story 3 - The owner resends or revokes an invite (Priority: P2)

**Why this priority**: the two controls the owner needs once people are in.

**Independent Test**: Resend to an invite and see a new welcome email recorded; revoke an invited
account and see its next game request refused.

**Acceptance Scenarios**:

1. **Given** an active invite, **When** the admin chooses Reenviar, **Then** one more welcome email
   goes to that address and its state starts again from sent.
2. **Given** an active invite, **When** the admin chooses Revogar and confirms, **Then** the row is
   marked revoked, Reenviar and Revogar give way to the revoked state, and the totals drop it.
3. **Given** a revoked invite whose account is signed in, while the game flag is off, **When** that
   account opens a game screen or calls a game action, **Then** it gets the not-found page or the
   game closed, on its very next request.
4. **Given** a revoked email without an account, while the flag is off, **When** it signs up,
   **Then** the sign-up is refused as for any email off the list.

---

### User Story 4 - Only admins reach /admin (Priority: P1)

**Independent Test**: Open `/admin` with no session, with a player's session and with an admin's
session.

**Acceptance Scenarios**:

1. **Given** an admin's session, **When** they open `/admin`, **Then** they land on the invites
   panel, with the sidebar (Convites with its count, Abrir o jogo, Sair, their account).
2. **Given** no session or a session of an account not in the admin list, **When** they open any
   `/admin` page, **Then** they get the not-found page, and any admin action answers as not found
   without doing anything.
3. **Given** the game flag off and the admin not invited, **When** the admin opens `/admin`,
   **Then** it opens: admin access does not depend on the game's flag or invites.

### Edge Cases

- Pasted text with the same email twice, or in different cases, counts once.
- A paste with more than 100 distinct emails is refused with a message asking for smaller batches.
- An email with spaces, without `@` or without a domain dot is invalid and never stored.
- Two admins inviting the same email at the same time: one invite is stored and one email sent.
- The 8 partners invited on 2026-10-24 have no send recorded by the panel; their welcome state comes
  from the one-off record described in Assumptions, or shows "not sent" with Reenviar.
- An invitee who signed up and has no franchise yet shows the account and "no franchise".
- Revoking while the game flag is on changes nothing until the flag is off again, since the flag
  opens the game to every account; the panel says so next to Revogar's confirmation.
- An admin who revokes their own invite keeps `/admin`, which depends only on the admin list.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The database MUST keep the list of admins as accounts, unreadable and unwritable
  through the data API; it starts with no rows, and the owner adds himself in the SQL Editor.
- **FR-002**: Every `/admin` page MUST answer the not-found page to a visitor without a session and
  to an account not in the admin list, and every admin action MUST refuse them without effect.
- **FR-003**: The invites panel MUST show one row per invite with: email, invite date, inviting
  admin (or "outside the panel"), welcome email state, account created, franchise, games played,
  last access, and a revoked mark.
- **FR-004**: The panel MUST show the four totals of User Story 2, counted over invites that are
  not revoked.
- **FR-005**: The panel MUST filter rows by part of the email and by all / no account / account
  without games / playing, and show how many rows match.
- **FR-006**: Convidar MUST split pasted text into distinct lowercased emails, classify each as new,
  already invited, revoked (to restore) or invalid, and show that review before storing anything.
- **FR-007**: Confirming MUST store each new email as an invite by the admin, restore each revoked
  one, and send each of them one welcome email; an already invited email MUST NOT be stored again
  nor emailed, even when two confirmations race.
- **FR-008**: Each welcome email sent MUST be recorded with its invite, and its delivery state MUST
  follow what the email service reports (sent, delivered, bounced, failed).
- **FR-009**: The welcome email MUST be the pt-BR text approved and sent on 2026-10-24, with the
  subject "Seu acesso ao Redzone Boss está liberado", a button to `/play/signup`, the brand of the
  account emails, from `no-reply@redzoneboss.com` and without a reply-to address, kept in the
  repository as a component next to the account emails.
- **FR-010**: Reenviar MUST send one more welcome email to an active invite and record it.
- **FR-011**: Revogar MUST mark the invite revoked after a confirmation on the page; from the next
  request a revoked invite counts as no invite for sign-up, game screens and game actions while the
  game flag is off.
- **FR-012**: `yarn db:reset` MUST make the local account an admin as well as invited, so `/admin`
  works on a fresh local stack.
- **FR-013**: The screens MUST follow the approved design (panel, Convidar, sidebar) in the site's
  brand, in pt-BR, and work at phone width.
- **FR-014**: Each behaviour MUST be covered by a test that fails without it.

### Key Entities

- **Admin**: an account allowed into `/admin`; when it was added.
- **Invite**: an email allowed into the game while it is closed; when and by which admin it was
  made, and whether and when it was revoked.
- **Welcome email**: one send of the welcome email to an invite; when it was sent, the email
  service's id for it, and its last known delivery state.

## Success Criteria _(mandatory)_

- **SC-001**: The owner invites a batch of emails and the welcome emails leave in under 1 minute,
  with no SQL or script.
- **SC-002**: 0 duplicate invites and 0 second welcome emails from a repeated paste.
- **SC-003**: A revoked account is refused on its first game request after the revocation.
- **SC-004**: 0 non-admin accounts reach any `/admin` page or action.
- **SC-005**: For every invite, the panel's account, franchise and games match the database, and the
  delivery state matches the email service's latest report.

## Assumptions

- Admins sign in through the game's login screen (`/play/login`), which stays open while the flag is
  off; `/admin` has no login screen of its own, and Sair signs out to the site's `/`.
- "Games played" counts the account's finished games; "last access" is the later of the account's
  last sign-in and its last game; "played in the last 7 days" means a game finished in that window.
- An invite made in the SQL Editor (no admin) shows "outside the panel" as its inviter.
- The first wave's 8 welcome emails were sent by a script on 2026-10-24 with their own email service
  ids. Their state can be recorded once, after the deploy, with an SQL the owner pastes (the emails
  never enter the repository); otherwise they show "not sent" and the owner may resend.
- The email service reports delivery to the site as it happens, so the panel needs no refresh
  button; that report reaches the site only once the owner (or this work, with his go-ahead) sets
  it up in the email service and the site's settings.
- A batch is capped at 100 distinct emails, within one call to the email service's batch sending.
- Revoking keeps the invite and its email history; deleting invites is not offered.
