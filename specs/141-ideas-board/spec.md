# Feature Specification: Ideas Board with Votes and Status, Inside the Game

**Linear**: RED-141 (https://linear.app/redzonegame/issue/RED-141/mural-de-ideias-com-votacao-e-status-dentro-do-jogo)

**Feature Branch**: `lpansarini/red-141-mural-de-ideias-com-votacao-e-status`

**Created**: 2026-11-30

**Status**: Draft (placement and moderation decisions confirmed by the owner on 2026-11-30; the three open points closed with their defaults the same day)

**Input**: User description: "RED-141: Mural de ideias com votação e status dentro do jogo. A page inside the game at `/play/ideas` with a list of ideas ordered by votes. Each idea has a title (up to 80 characters), a description (up to 500), votes, a status (em votação, planejado, em andamento, feito) and a date. Vote and undo the vote, one per account per idea. Submit an idea through a simple form, at most 3 per account per week. An idea shows only after approval. Moderation in `/admin`: approve, decline with a reason, edit the title and change the status. A fixed notice on the page: 'Votar não garante que a ideia será feita.' Out of the MVP: merging duplicates. Two new tables, a unique (idea, account) vote, an atomic count, a fixed tie-break, RLS with no open read, the author shown by public username or as anonymous, and the events `idea_submitted`, `idea_voted` and `ideas_viewed` in the PostHog catalog."

## Original Issue

**RED-141: Mural de ideias com votação e status dentro do jogo**

Project: Modo Carreira · Labels: Feature · Milestone: none · Related: RED-139 · one scope comment (below).

> Esforço (revisão do CTO): 3 a 5 dias sem mesclagem de duplicatas; 4 a 6 dias com. Código por time externo.
>
> ## Problema
>
> Não há canal estruturado para pedidos de jogadores. A Comunidade vai coletar ideias e não tem onde mostrá-las nem como medir o que mais importa.
>
> ## Escopo mínimo
>
> Página dentro do jogo (`/play/ideas`), com lista de ideias ordenada por votos.
>
> - Cada ideia tem título (até 80 caracteres), descrição (até 500), votos, status (em votação, planejado, em andamento, feito) e data.
> - Votar e desfazer o voto, 1 por conta por ideia.
> - Enviar ideia por formulário simples, no máximo 3 por conta por semana.
> - A ideia só aparece depois de aprovada.
> - Moderação em `/admin`: aprovar, recusar com motivo, editar título e mudar status.
> - Aviso fixo na página: "Votar não garante que a ideia será feita."
>
> Fora do MVP: mesclar duplicatas (mover votos entre ideias é a parte cara).
>
> ## Critérios de aceite
>
> - Voto único por conta com restrição única (ideia, conta) no banco. Contador por contagem ou atualização atômica, nunca "ler e somar" na aplicação. Voto recusado em ideia não aprovada. Ordem com desempate fixo (votos, data, id). Cache de até 1 minuto é aceitável.
> - Ideia nova não aparece antes da aprovação.
> - Mudar o status no admin reflete no mural em até 1 minuto.
> - RLS: leitura só do que está aprovado, escrita só pelo próprio usuário e pelo admin.
> - Sem e-mail nem dado pessoal na página: o autor aparece só pelo nome de usuário público ou como anônimo, à escolha.
> - Eventos `idea_submitted`, `idea_voted` e `ideas_viewed` no PostHog (RED-130).
>
> ## Dependências
>
> Auth do jogo, padrão do `/admin` (a fila de aprovação já existe) e RED-130.
>
> ## Riscos
>
> Spam e conteúdo ofensivo (aprovação prévia e limite por conta), expectativa de entrega e carga de moderação. Duas tabelas novas, com migration aplicada pelo CI.
>
> ## Decisão registrada
>
> Dentro do jogo, com moderação no admin. (Recomendação de Produto; aguardando confirmação do fundador.)

**Comment on RED-139 that changed the scope (CTO review).** I received this comment as the
orchestrator's summary, not as its exact text, so it is recorded here in that form; paste the
verbatim text before the merge if the Linear comment must be kept word for word. The review kept
the issue at two new tables and changed these points: RLS without an open read (the server reads
the tables, the browser does not); moderation in `/admin` reusing `adminAction`; a per-account
limit on submitting; the three events in the analytics catalog; and the risks named as spam,
moderation load and the expectation that a voted idea will be built.

## Clarifications

Owner decisions of 2026-11-30:

- The board lives **inside the game** at `/play/ideas`. It is not a public page of the site, and it
  needs a signed-in account.
- Moderation is in `/admin`, **for admins only**. No new moderator role and no new permission
  table: the existing `admins` table and `adminAction` are the whole access model.

### Session 2026-11-30 (owner's delegation)

The three points this spec left open were closed on 2026-11-30 with the defaults it proposed, by
the owner's delegation to the planning step. The owner can still overrule any of them before the
build; each says what changes.

- **Q: Where does the player reach the board?** → **A: an "Ideias" item in the account menu of the
  game header** (`accountMenu.tsx`), so the board is reachable by any account, also one with no
  career, and nothing in the career bar changes. It is not a tab after RED-132's "Grupos": that tab
  would hide the board from an account with no career and touch the same file as RED-132. The
  pages are not career paths and show no career bar.
- **Q: Does the author see their own ideas that wait for approval or were declined, with the
  reason?** → **A: yes**, on a private "Minhas ideias" page (`/play/ideas/mine`), so a declined
  author is told why instead of wondering where the idea went. Nobody else sees them.
- **Q: Do declined ideas count toward the 3 per week?** → **A: yes**, every idea submitted counts,
  whatever its outcome, so a person cannot keep sending offensive text at no cost. The window is a
  rolling 7 days, not a calendar week.

## Design source

This issue adds screens. The Design canvas "Redzone Boss Admin"
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz) is not reachable from the account that wrote this
spec, so, as `specs/132-light-friends-league` did, the boards were drawn locally in
`specs/141-ideas-board/artboards/`, with real data from the local database and the game's tokens.
The owner can copy them to the canvas later. **The build follows them.** Where a board and an FR
differ, the FR's text wins and the difference is listed in the plan.

The files are the 25 boards in `artboards/project/` (`canvas.additions.json` holds each board's
note and `project/canvas.json` the canvas):

1. "Ideias · mural (RED-141)" (`IdeiasMuralDark`, `IdeiasMuralLight`, `IdeiasMuralPhoneDark`,
   `IdeiasMuralPhoneLight`): the fixed notice, the list ordered by votes (title, description, author
   or "Anônimo", date, status badge, vote count and the vote button in its three states: "Votar",
   "Votado" and, on a "Feito" idea, "Encerrada"), the empty state and the "Enviar ideia" and "Minhas
   ideias" buttons.
2. "Ideias · enviar (RED-141)" (`IdeiasEnviar...`): title and description with live character
   counters, the choice "Mostrar meu nome de usuário" or "Anônimo", the submit button, the field
   errors and the sent confirmation "Ideia enviada. Ela aparece no mural depois de aprovada."
3. "Ideias · minhas ideias (RED-141)" (`IdeiasMinhas...`): the player's own ideas with "Aguardando
   aprovação", "Recusada: motivo" and "No mural", and the empty state.
4. "Ideias · erros e estados (RED-141)" (`IdeiasErros...`): loading, a failed load with retry, the
   weekly limit, the username not chosen yet, a refused vote and a refused submit.
5. "Menu da conta · Ideias (RED-141)" (`IdeiasMenu...`): the account menu with the new item between
   "What's new" and "Sign Out".
6. "Admin · Ideias (RED-141)" (`IdeiasAdminLight`, `IdeiasAdminPhoneLight`): the queue with the
   filters "Pendentes", "Aprovadas" and "Recusadas", the row with its buttons (Aprovar, Recusar with
   a reason, Editar título, the status choice), the pending count in the sidebar and the empty state.

The component boards `IdeiasChrome` (the game's header with the account menu), `IdeiasScreen` (the
markup, spacing, sizes and both themes' colours of the four game views, selected by `view`) and
`IdeiasAdmin` (the admin queue) hold the exact values.

Each game board is drawn for desktop (1280 px) and phone (360 px), in the game's dark and light
themes. **The admin boards are one light content area beside a dark maroon sidebar** (`#140808`, with
`#1c0b0b` bands, as the admin is today), at 1280 px and 360 px; there is no dark admin theme, and the
build uses the admin's own tokens (`bg-admin-*`), not the game's.

**Wording the boards added.** The boards carry texts the issue and FR-027 do not list: the board's
subtitle, the send page's subtitle and field labels, the character counters, the field errors,
the loading and failure texts, the "1 de 3 ideias nos últimos 7 dias" line of "Minhas ideias", the
vote button's "Votado" and "Encerrada", the admin's filter counts, labels and error text, and the
state badges "Pendente", "Aprovada" and "Recusada". The plan's copy contract (`contracts/copy.md`)
adopts each one with its source board, or lists it as dropped with the reason; the FR-027 messages
stay word for word.

## What the code does today

Read on 2026-11-30 on `origin/main` (`ddff87e0`) and, for RED-132, on the open branch in
`.worktrees/red-132`, read only.

- **Game pages.** Each screen is a page under `packages/website/app/play/<name>/page.tsx` that
  renders a screen from `packages/website/game/screens/<name>Screen/`. `gamePaths.ts`
  (`game/navigation/gamePaths.ts`) holds the addresses. `lib/analytics/playScreens.ts` lists every
  folder of `app/play`, and `playScreens.test.ts` fails when a folder is missing from it, so
  `ideas` must be added there.
- **Who may open a page.** `requirePlayer` (`game/server/session/requirePlayer.ts`) sends a visitor
  to the sign-in with a return address, an account that may not play to `/maintenance` (the game's
  flag, `mayPlay`), and an account whose career an admin is fast-forwarding to `/updating`.
  `requireTeamPlayer` adds the career checks. The ideas page needs no career. RED-132 adds
  `requireSessionPlayer` for exactly this case (no career, dismissed and busy careers all pass) and
  an `allowBusy` option on `playerAction`; see the Clarifications and the merge-order assumption.
- **Server Actions.** `playerAction` (`game/server/actions/playerAction.ts`) checks the game's flag,
  the session and the input, turns an expected refusal into a result (`ActionRefusal`) and refreshes
  the page. `allowDismissed` lets a dismissed coach act. The refusal codes are in
  `game/server/actions/types.ts`.
- **Admin.** `adminAction` (`admin/server/actions/adminAction.ts`) checks the admin first, then the
  input, then runs the change and answers with an `AdminActionResult`; `AdminRefusal` carries a
  message the screen shows. `approveProspect.ts`, `discardProspect.ts` and `setFeatureFlag.ts` are
  the model of an action. The admin pages are in `app/admin/<name>/page.tsx` behind `requireAdmin`,
  their screens in `admin/screens/`, their reads in `admin/server/data/`, and the sidebar
  (`admin/components/adminSidebar/adminSidebar.tsx`) lists them and shows a count for the invites
  (`countActiveInvites`, passed by `adminFrame.tsx`). `ADMIN_PATHS` is in `admin/lib/adminPaths.ts`.
  The weekly queue of partner prospects (spec `126-weekly-queue`: approve, discard with a reason,
  edit a message, one admin check) is the "approval queue" the issue says exists; it is for
  partner prospects only, so the ideas need their own page and actions.
- **The public name.** `users.username` is `not null`, unique and at most 20 characters
  (`packages/database/src/schema/users.ts`). `VerifiedPlayer.usernameChosen` is false for an account
  a sign-in provider made until its owner picks a name (`gamePaths.username`). The ranking shows the
  username and nothing else about the account. `users.email`, `display_name`, `phone_number` and
  `date_of_birth` exist on the same row and must never reach this page.
- **Tables and RLS.** New tables call `.enableRLS()` and declare no policy (`career_game_points`,
  `season_cards`, `admins`); the site reaches them through its own database connection
  (`game/server/db/database.ts`). Only `feature_flags` has an open read policy.
  `usersPolicy.test.ts` reads a table as the `authenticated` role on the test database and is the
  model of an access test. Migrations are generated by drizzle-kit into `supabase/migrations` and
  applied by CI on a push to `main` (`docs/DATABASE_MIGRATIONS.md`).
- **A limit that survives.** `createSeasonCard`
  (`packages/league/src/services/seasonCard/createSeasonCard.ts`) takes a row lock on the user
  (`lockAccount`), counts what the account made in the last day and refuses with a 429
  `ApiError`. The same lock keeps two requests from passing a limit together. For ideas the rows
  themselves are the count, because an idea is never deleted.
- **Analytics.** Events are typed in `lib/analytics/eventProperties.ts`, described in
  `eventCatalog.ts` and charted in `lib/analytics/dashboards/engagementDashboard.ts`;
  `catalogCoverage.test.ts` fails when an event is on no chart. `ranking_viewed` is the model of a
  browser view event. `captureServerEvent` adds the account id and `is_admin`, `invited`, `team_id`.
  `featureCatalog.ts` names parts such as `header.profile_link` for the account menu.
- **The account menu.** `accountMenu.tsx`, in the game header's folder
  (`game/components/gameShell/components/gameHeader/components/accountMenu/`), lists Profile,
  What's new and Sign Out, and counts each click with `feature_used`. The career bar (`careerTabs.tsx`) shows only on the paths of `careerPaths.ts`, so a
  page outside that list has no career bar.
- **RED-132 (PR #143, open).** It adds a "Grupos" tab last in `careerTabs.tsx`, the groups paths in
  `gamePaths.ts` and `careerPaths.ts`, `'groups'` in `playScreens.ts`, three events and a feature in
  the analytics catalog, a chart file `groupCharts.ts` and a line in `engagementDashboard.ts`,
  `requireSessionPlayer` in `requirePlayer.ts` and `allowBusy` in `playerAction.ts`. Its spec shows
  the house style for a closed, usernames-only screen.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Read the board and vote (Priority: P1)

A signed-in player opens the ideas page, reads the fixed notice and the ideas ordered by votes, and
votes on the ones they want. They can take the vote back.

**Why this priority**: it is the whole point of the issue: the community says what matters most.
Without it, nothing is measured.

**Independent Test**: on a test database, seed approved ideas, read the page as a player, vote,
undo, and read again.

**Acceptance Scenarios**:

1. **Given** approved ideas with 5, 2 and 2 votes, **When** a player opens the page, **Then** the
   ideas are in that order, the two with 2 votes ordered by oldest first and then by id, and the
   notice "Votar não garante que a ideia será feita." shows at the top.
2. **Given** an idea the player has not voted for, **When** they press "Votar", **Then** its count
   goes up by 1, the button shows the voted state, and pressing it again takes the vote back and
   the count down by 1.
3. **Given** the same player pressing the button twice at once, or from two tabs, **When** both
   requests arrive, **Then** exactly one vote exists and the count never shows a negative or a double.
4. **Given** an idea that is not approved (pending, declined) or an id that does not exist, **When**
   a vote is sent to it, **Then** it is refused with "Esta ideia não está disponível para voto." and
   nothing is stored.
5. **Given** an idea whose status is "Feito", **When** a player looks at it, **Then** its votes show
   but the vote button is off (see Assumptions).
6. **Given** no approved idea at all, **When** a player opens the page, **Then** they see "Ainda não
   há ideias. Envie a primeira." and the "Enviar ideia" button.
7. **Given** a visitor with no session, **When** they open `/play/ideas`, **Then** they are sent to
   the sign-in and return to the board after it.
8. **Given** the game is closed to the public and the account is not invited or an admin, **When**
   it opens the page, **Then** it goes to the maintenance page, as every game page does.

---

### User Story 2 - Send an idea (Priority: P1)

A player fills a simple form with a title and a description, chooses to show their username or to be
anonymous, and sends it. The idea waits for approval and shows nowhere until then.

**Why this priority**: it is how ideas enter. Without it the board is empty and the Community has
nowhere to point to.

**Independent Test**: submit on a test database, then read the public board (the idea is absent),
read the author's own list (it is there, pending) and submit past the limit.

**Acceptance Scenarios**:

1. **Given** a title of 3 to 80 characters and a description of 10 to 500, **When** the player
   submits, **Then** the idea is stored as pending, with the choice of name, and the screen says
   "Ideia enviada. Ela aparece no mural depois de aprovada."
2. **Given** a title over 80 or a description over 500 characters, or an empty one, **When** they
   submit, **Then** the field says so and nothing is stored. The counters show the characters left.
3. **Given** the new idea, **When** anyone (the author included) reads the board, **Then** it is not
   on it.
4. **Given** a player who sent 3 ideas in the last 7 days, **When** they send a fourth, **Then**
   they see "Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em DD/MM." and
   nothing is stored.
5. **Given** two submits from the same account at the same moment as the third slot, **When** both
   arrive, **Then** exactly one is stored.
6. **Given** an account that has not chosen its username, **When** it picks "Mostrar meu nome de
   usuário", **Then** it sees "Escolha seu nome de usuário para aparecer com ele." with the link to
   choose one; "Anônimo" still works.
7. **Given** text with HTML or a link, **When** it is stored and shown, **Then** it is plain text
   everywhere, never markup, and a link is not clickable.

---

### User Story 3 - The admin moderates (Priority: P1)

An admin opens `/admin/ideas`, sees the pending ideas, and approves, declines with a reason, edits
the title or changes the status. Nobody else can.

**Why this priority**: an idea shows only after approval, so without moderation the board stays
empty, and the issue's main risk is offensive or spam text.

**Independent Test**: action tests as admin, as a player and as a visitor; a page test for the
queue; a read of the board after each change.

**Acceptance Scenarios**:

1. **Given** a pending idea, **When** an admin approves it, **Then** it shows on the board with
   status "Em votação", 0 votes and its submit date, and it leaves the pending queue.
2. **Given** a pending idea, **When** an admin declines it with a reason of 1 to 200 characters,
   **Then** it never shows on the board, and the reason is stored.
3. **Given** a decline without a reason, **When** it is sent, **Then** it is refused with "Escreva o
   motivo da recusa." and the idea stays pending.
4. **Given** an approved idea, **When** an admin edits its title (1 to 80 characters) or changes
   its status to "Planejado", "Em andamento" or "Feito", **Then** the board shows the new title or
   status on its next load, within 1 minute at most.
5. **Given** an approved idea that turns out to be offensive, **When** an admin declines it,
   **Then** it leaves the board, and its votes stay stored and hidden. Approving it again brings it
   back with those votes.
6. **Given** a player or a visitor, **When** they call any of the four admin actions, **Then** the
   answer is "not found" and nothing changes. A player who opens `/admin/ideas` gets the not-found
   page.
7. **Given** pending ideas, **When** an admin opens any admin page, **Then** the sidebar item
   "Ideias" shows how many wait.
8. **Given** an admin, **When** they read an idea, **Then** they see the author's username (also
   when the author chose to be anonymous on the board) and no email.

---

### User Story 4 - Follow my own ideas (Priority: P2)

A player opens "Minhas ideias" and sees what they sent: waiting, declined with the reason, or on the
board with its votes and status.

**Why this priority**: it closes the loop for the author and softens a decline. It is a default
the owner can drop (see Clarifications), and the other stories work without it.

**Independent Test**: seed a pending, a declined and an approved idea of one account and of
another, and read the page as the first.

**Acceptance Scenarios**:

1. **Given** the player's three ideas in three states, **When** they open "Minhas ideias", **Then**
   each shows with "Aguardando aprovação", "Recusada: <motivo>" or "No mural" with the votes and the
   status.
2. **Given** another account's pending or declined idea, **When** the player opens the page or the
   board, **Then** it is nowhere to be seen.
3. **Given** a player with no idea, **When** they open it, **Then** they see "Você ainda não enviou
   nenhuma ideia."

---

### User Story 5 - Nothing personal leaves the page (Priority: P1)

The board shows the author as the public username or as "Anônimo", as the author chose, and nothing
else about them. Nobody reads the tables through the database's public API.

**Why this priority**: it is the issue's privacy criterion and the CTO's RLS point.

**Independent Test**: an access test reads each new table as `anon` and as `authenticated` on the
test database; a service test checks the board's response shape.

**Acceptance Scenarios**:

1. **Given** approved ideas, **When** the database is read through the `anon` role or through the
   `authenticated` role of the author or of anyone, **Then** no row of either table comes back, and
   no insert, update or delete through that API is allowed.
2. **Given** an idea whose author chose "Anônimo", **When** the board or the page's data is read,
   **Then** neither the username nor the account id of the author is in the response.
3. **Given** an idea whose author chose to show the name, **When** the board is read, **Then** the
   current `users.username` shows, and no email, display name, phone, birth date or avatar.
4. **Given** the board's response, **When** it is inspected, **Then** it carries no account id of
   another person, only what the screen needs: for each idea whether the viewer voted.

---

### Edge Cases

- A player with no career, a dismissed coach or a career an admin is fast-forwarding can read the
  board, vote and send ideas, because the board does not depend on the career.
- Voting at the moment an admin declines the idea: the vote is a single statement that checks the
  idea is approved, so it stores or is refused, never half.
- An author changes their username: the board shows the new one, because the name is read when the
  board is read, not copied.
- An author who showed their name cannot later hide it on the board in this version; an admin may
  decline the idea if the author asks. Editing the author's choice is not in the scope.
- Two ideas with the same title are allowed. A duplicate is declined with a reason that points to
  the existing idea; merging is out of the MVP, as the issue says.
- The board shows at most 100 ideas (named constant), in the fixed order. With more, the ones past
  100 are not reachable in this version.
- A vote does not move the list while the player looks at it; the order updates on the next load.
- The admin edits a title after votes exist: the votes stay with the idea.
- An admin account can send and vote like any other. Admin ideas go through the same queue.
- A very long word with no spaces breaks inside its box on a phone and does not widen the page.

## Requirements _(mandatory)_

### Functional Requirements

**The board**

- **FR-001**: A signed-in account that may play MUST be able to open `/play/ideas` with no career,
  a dismissed career or a career being fast-forwarded. A visitor MUST be sent to the sign-in and
  back, and an account that may not play MUST go to the maintenance page, as every game page does.
- **FR-002**: The page MUST list the approved ideas ordered by votes (most first), then by
  submission date (oldest first), then by id, so two reads of the same data give the same order.
  It MUST show at most 100 ideas (`IDEAS_BOARD_SIZE`).
- **FR-003**: Each idea MUST show its title, its description, its votes, its status (Em votação,
  Planejado, Em andamento, Feito), its submission date and its author as the public username or
  "Anônimo", and for the viewer whether they voted.
- **FR-004**: The page MUST show, always and not dismissible, the notice "Votar não garante que a
  ideia será feita." above the list.
- **FR-005**: Titles and descriptions MUST be shown as plain text, never as markup or links.
- **FR-006**: The page MUST have loading, empty and error states, work at 360 px, reach every action
  by keyboard with tap targets of at least 44 px, and give the vote button a state that is not only a
  color (`aria-pressed` and a label).

**Voting**

- **FR-007**: The votes table MUST have a unique constraint on (idea, account), so the database
  itself keeps one vote per account per idea.
- **FR-008**: A vote MUST be stored with one statement that inserts only when the idea is approved
  and its status is not "Feito", and does nothing when the vote exists. Removing a vote MUST be one
  delete of that account's row. A vote on an idea that is not approved or does not exist MUST be
  refused and store nothing.
- **FR-009**: The vote count MUST be computed by the database, as a count of the idea's vote rows in
  the same read that lists the ideas. No code MUST read a counter, add one and write it back.
  Counting at read means no stored counter can drift.
- **FR-010**: Voting and undoing MUST be idempotent: a repeated or concurrent request leaves one
  vote or none, and the answer carries the idea's resulting count and whether the viewer voted.

**Sending**

- **FR-011**: A signed-in account MUST be able to send an idea with a title of 3 to 80 characters
  (`IDEA_TITLE_MIN`, `IDEA_TITLE_MAX`) and a description of 10 to 500 (`IDEA_DESCRIPTION_MIN`,
  `IDEA_DESCRIPTION_MAX`), both trimmed, plus the choice to show the username or to be anonymous.
  The default choice MUST be "Anônimo". The database MUST also check the lengths.
- **FR-012**: A new idea MUST be stored as pending, with status "Em votação", and MUST NOT appear on
  the board, in any count or in any other account's reads until an admin approves it.
- **FR-013**: An account MUST send at most 3 ideas in any rolling 7 days (`IDEAS_PER_WEEK`,
  `IDEAS_WINDOW_DAYS`), counting every idea it sent whatever its outcome. The check and the insert
  MUST run in one transaction under a row lock on the account, as `createSeasonCard` does, so
  concurrent requests cannot pass the limit together. The refusal MUST say the date the next slot
  opens.
- **FR-014**: An account that has not chosen its username (`usernameChosen` false) MUST NOT send an
  idea that shows the name, and MUST be pointed to `gamePaths.username`. Sending as "Anônimo" MUST
  work.

**Moderation**

- **FR-015**: `/admin/ideas` MUST be behind `requireAdmin`, with the filters "Pendentes" (default),
  "Aprovadas" and "Recusadas", each ordered oldest first, and MUST show for each idea its text, its
  author's username (even when anonymous on the board), its date, its moderation state, its status
  and, for an approved one, its votes. It MUST show no email.
- **FR-016**: Four admin actions MUST exist, each built on `adminAction` so the admin check comes
  first: approve, decline with a reason of 1 to 200 characters (`IDEA_DECLINE_REASON_MAX`), edit
  the title (3 to 80), and set the status. Each MUST answer "not found" to a non-admin and change
  nothing.
- **FR-017**: Approving MUST set the moderation state to approved and record the admin and the time.
  Declining MUST work on a pending or an approved idea and MUST store the reason. Approving a
  declined idea MUST be allowed. Setting the status MUST work only on an approved idea.
- **FR-018**: A change made in `/admin` MUST show on the board on its next load and in no case later
  than 1 minute. A cache on the board, if the plan adds one, MUST NOT exceed 60 seconds and MUST NOT
  hold the viewer's own vote, "Minhas ideias" or any pending idea.
- **FR-019**: The admin sidebar MUST show a "Ideias" item with the number of pending ideas, read
  with the same pattern as the invite count.
- **FR-020**: No moderation rule MUST need a new role or table: the existing `admins` table is the
  only access list.

**Privacy and access**

- **FR-021**: Both new tables MUST have row level security on and no policy for `anon` or
  `authenticated`. Only the server's own connection reads or writes them, so the issue's "read only
  what is approved, write only by the user and the admin" is enforced in the server functions (which
  select approved ideas only and write only for the session's account or an admin) and proven by an
  access test. This is stricter than an open read and follows the CTO's review.
- **FR-022**: A read for the board MUST select only approved ideas and MUST NOT return the author's
  account id, email, display name, phone, birth date or avatar. The author's name MUST come from
  `users.username`, and only when the idea's author chose to show it.
- **FR-023**: "Minhas ideias" MUST read only the session account's own ideas, including pending and
  declined, with the decline reason, and MUST NOT show another account's.
- **FR-024**: The migration MUST only add tables. It MUST be safe for the previous release running
  on the new schema, and no existing table or column changes.
- **FR-025**: The privacy text (`components/privacyPolicy/privacySections.ts`) MUST say that an idea
  is public to the players of the game and shows the username only if the author chooses. The
  wording is the founder's to approve before the merge.

**Entry and copy**

- **FR-026**: An "Ideias" item in the game header's account menu
  MUST open `/play/ideas`. The page MUST have the links "Enviar ideia" (`/play/ideas/new`) and
  "Minhas ideias" (`/play/ideas/mine`). `gamePaths` MUST gain the three addresses, `playScreens.ts`
  MUST gain `ideas`, and the pages MUST NOT be career paths, so they show no career bar.
- **FR-027**: The player-facing copy MUST be in Portuguese. The messages are: notice "Votar não
  garante que a ideia será feita."; empty "Ainda não há ideias. Envie a primeira."; sent "Ideia
  enviada. Ela aparece no mural depois de aprovada."; limit "Você já enviou 3 ideias nos últimos 7
  dias. Você poderá enviar outra em DD/MM."; vote refused "Esta ideia não está disponível para
  voto."; username "Escolha seu nome de usuário para aparecer com ele."; mine empty "Você ainda não
  enviou nenhuma ideia."; states "Aguardando aprovação", "Recusada: motivo", "No mural". Statuses:
  "Em votação", "Planejado", "Em andamento", "Feito". The admin copy is Portuguese too. Final
  wording follows the artboards.

**Scope**

- **FR-028**: No file of `packages/engine`, the simulation or the league's rules MUST change, and
  no existing table MUST change. If RED-132 has not merged, the work MUST add `requireSessionPlayer`
  and `allowBusy` exactly as that PR does, so the second PR to merge drops its copy without a
  conflict of meaning.

**Measurement**

- **FR-029**: The three events of Measurement MUST be one entry each in `eventProperties.ts` and
  `eventCatalog.ts`, sent only through `trackEvent` and `captureServerEvent`, with the account menu
  click as a `feature_used` feature, and charted in `engagementDashboard.ts`.
  `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-030**: Each requirement MUST ship with a test that fails without it: the order and its
  tie-break; one vote under concurrent requests; a vote refused on a pending, declined, "Feito" or
  unknown idea; the count after vote and undo; the weekly limit, also at once and with declined
  ideas counted; the limits of length; a new idea absent from every read but the author's; each
  admin action as admin, as a player and as a visitor; the decline reason; a status change seen by
  the next board read; the access test through `anon` and `authenticated` on both tables; the
  response shape with no email nor author id; the anonymous author; the screens' states and copy; the
  admin page and the sidebar count; and the events with `serverEventsForTest` and a mocked
  `trackEvent`.

### Key Entities

- **Idea**: a title, a description, an author, whether the author's name shows, a moderation state
  (pending, approved, declined) with the decline reason and who reviewed it and when, a status
  (em votação, planejado, em andamento, feito) and a submit date. Never deleted by the game.
- **Idea vote**: an account's vote on an idea, with its date. One per account per idea.
- **Board**: the approved ideas with their counts, in a fixed order, as one viewer sees them.

## Measurement _(mandatory)_

- **Events**:
  - `ideas_viewed` (browser, `trackEvent`, since only the browser knows the page was shown):
    `idea_count` (ideas on screen), `voted_count` (how many the viewer already voted for). Sent
    once per visit of the board.
  - `idea_submitted` (server, `captureServerEvent`): `anonymous` (the author's choice) and
    `ideas_this_week` (the account's ideas in the window after this one). Sent only for a stored
    idea, not for a refusal.
  - `idea_voted` (server): `idea_id`, `voted` (true when the vote was added, false when it was
    taken back) and `status` (the idea's status). Sent only when the vote row changed.
- **Features**: `header.ideas_link`, "The account menu's link to the ideas board", in
  `featureCatalog.ts`, so the owner sees how many reach the board from the menu.
- **Dashboard** "Redzone · Engajamento" (`engagementDashboard.ts`) gains, in a file of its own as
  RED-132 does with `groupCharts.ts`:
  - "Mural de ideias: visitas, ideias enviadas e votos por dia": the three events per day.
  - "Votos e votos desfeitos": `idea_voted` by `voted`.
  - "Votos por status da ideia": `idea_voted` by `status`, to see what the players follow.
  - "Do mural ao voto": funnel `ideas_viewed`, then `idea_voted` with `voted: true`, within 7 days.
- **Reading the effect**: the issue's question is what matters most to the players. The owner reads
  how many visit, how many vote per visit, how many send ideas, and the share of ideas sent as
  anonymous. Which ideas lead is read on the board itself and in `/admin/ideas`, not in PostHog.
  Moderation outcomes (approved, declined, time to decide) are read by query from the table, as
  `126-weekly-queue` does for its internal tool, and are not events.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: 100 concurrent votes of one account on one idea leave exactly 1 vote row, and the
  count never differs from the number of rows, in the service test.
- **SC-002**: A pending or declined idea shows in 0 reads of the board, of the count and of another
  account's pages, and a vote on it is refused 100% of the time.
- **SC-003**: Through `anon` and `authenticated`, 0 rows of either table come back, and the board's
  response holds no email and, for an anonymous idea, no author name nor account id.
- **SC-004**: The 4th idea of an account in 7 days is refused, also when sent at once with the 3rd.
- **SC-005**: An admin's approve, decline, title edit or status change shows on the board's next
  load, and always within 60 seconds.
- **SC-006**: A non-admin changes nothing through any of the four admin actions.
- **SC-007**: `catalogCoverage.test.ts` passes, and within a week of the merge the owner can read in
  PostHog the visits, the ideas sent, the votes and the visit-to-vote funnel.
- **SC-008**: The board, the form, "Minhas ideias" and the admin queue fit 360 px with every action
  reachable.

## Assumptions

- **Player notes**: derived from this spec; players see a new page and a menu item.
- **Home highlight**: none in the header. Proposal for the owner, in Portuguese: "Mural de ideias —
  Envie ideias e vote nas que você quer ver no jogo."
- **Language.** The copy is Portuguese, as the issue and the other closed screens are, while the
  account menu around it is English ("Profile", "Sign Out"). The item reads "Ideias". The owner can
  switch the copy to English with no requirement changing.
- **Two tables**: `ideas` and `idea_votes`. The weekly limit needs no third table, because ideas
  are never deleted and the rows are the count. Decline keeps the row, with its reason.
- **Moderation state and status are separate.** The moderation state (pending, approved, declined)
  decides if an idea shows; the status (em votação, planejado, em andamento, feito) is what the
  team says about it. A new idea starts at "Em votação".
- **Voting closes on "Feito".** A done idea keeps its votes and stays on the board, in its place by
  votes, but takes no new vote or undo. Planned and in-progress ideas still take votes. This is a
  default of this spec, not in the issue.
- **An author may vote for their own idea.** The issue does not forbid it and a rule would need a
  check on every vote.
- **No cache by default.** The page is behind a login and per viewer (own votes), so the plan reads
  it fresh. The issue allows up to a minute; a short cache of the anonymous part is an option only
  if the plan shows a need.
- **The author's name choice is final once sent.** Changing it later and editing the description are
  not in the scope; a declined idea can be sent again within the weekly limit.
- **Admin sees who wrote.** Moderation needs the author's username, also for anonymous ideas, to
  deal with abuse. No email is shown there either. The board never shows an anonymous author.
- **Risks** (from the issue): spam and offensive text, covered by approval first (FR-012), the
  weekly limit (FR-013) and plain text (FR-005); delivery expectation, covered by the fixed notice
  (FR-004); moderation load, covered by the queue, its sidebar count and the limit that bounds what
  one account can queue (3 per 7 days). Two new tables, covered by FR-024.
- **Merge order with RED-132.** The two PRs touch `gamePaths.ts`, `playScreens.ts`,
  `eventProperties.ts`, `eventCatalog.ts`, `featureCatalog.ts`, `engagementDashboard.ts`,
  `requirePlayer.ts` and `playerAction.ts`, all by adding lines. Putting the ideas entry in the
  account menu keeps this PR out of `careerTabs.tsx` and `careerPaths.ts`, where RED-132 lives. The
  plan places the new lines away from RED-132's (alphabetical or beside its own feature) and the
  second PR to merge rebases on the first (`plan.md`, "Merge order with RED-132"). The migration is
  regenerated after that rebase, so its snapshot holds both PRs' tables.
- **Not validated here**: merging duplicates and moving votes (out of the MVP), comments on an idea,
  notifications to the author, search, a status filter on the board, a page per idea, editing
  after sending, a moderator role, email to the author, and public access without a login.
- **Performance**: the board is one read of at most 100 approved ideas with a count of their votes,
  indexed by idea. The votes table has its index on the unique pair and on the account.
