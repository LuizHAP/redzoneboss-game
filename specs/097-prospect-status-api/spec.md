# Feature Specification: The Partner Bot Updates a Prospect's Status Through the API

**Linear**: RED-97 (https://linear.app/redzonegame/issue/RED-97/api-para-o-bot-atualizar-o-status-dos-prospectos-de-parceria)

**Feature Branch**: `lpansarini/red-97-api-para-o-bot-atualizar-o-status-dos-prospectos-de-parceria`

**Created**: 2026-10-26

**Status**: Draft

**Input**: User description: "API para o bot atualizar o status dos prospectos de parceria" (the
Linear issue below).

## Original Issue

**RED-97: API para o bot atualizar o status dos prospectos de parceria**

Team RedzoneGame · no project · no milestone · label Feature · priority High · created 2026-10-26 ·
no comments.

> ## Contexto
>
> O bot do Grok manda as DMs e os follow-ups para os prospectos do programa de parceiros, mas só
> consegue criar prospectos (`POST /api/admin/prospects`, bearer `PROSPECTS_API_TOKEN`). O status de
> cada um (`new`, `dm_sent`, `follow_up`, `replied`, `accepted`, `declined`, `stalled`) só muda pelo
> painel `/admin/partners`, com login de admin (`setProspectStatus`). Em 2026-10-26 o bot mandou DMs
> para @BearsSofrencia e @RamsNewsBR e não conseguiu marcar isso no sistema. O dono quer que o bot
> atualize o status por API durante a validação dos prospectos, a partir da próxima rodada.
>
> ## Escopo
>
> - Rota na API do admin, com o mesmo bearer `PROSPECTS_API_TOKEN` da rota de rodadas, para mudar o
>   status de um prospecto identificado pelo `handle` do X (é o que o bot conhece).
> - Aceita os status de `prospectStatuses` e, opcionalmente, uma nota curta (por exemplo, o e-mail
>   para o invite ou o resumo da resposta).
> - Mesma regra do painel: mudar para o status atual não faz nada; cada mudança grava `status_at` e
>   uma linha em `partner_prospect_status_changes`, com o bot como autor (hoje `changed_by` é um
>   usuário; o painel precisa mostrar que a mudança veio do bot).
> - Respostas claras para o bot: prospecto não encontrado, status inválido, token ausente ou errado
>   (401), sem revelar nada além disso.
> - Documentar a chamada (exemplo de `curl`) para o prompt do bot.
>
> ## Pronto quando
>
> - O bot marca `dm_sent` em @BearsSofrencia pela API e o painel mostra o novo status, com a hora e
>   a autoria do bot no histórico.
> - Uma chamada sem o token, ou com handle ou status inválido, é recusada sem mudar nada.
> - Repetir a mesma chamada não duplica o histórico.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The bot records where a prospect stands (Priority: P1)

The Grok bot sends a DM, a follow-up or gets a reply from a prospect on X, and right after it
records the prospect's new status in Redzone by calling the API with the prospect's X handle and the
status, the same way it already posts its rounds of new prospects.

**Why this priority**: it is the whole point of the issue: the pipeline in `/admin/partners` goes
stale as soon as the bot starts talking to prospects, and the owner has to fix it by hand.

**Independent Test**: with a prospect `bearssofrencia` in `new`, a call with the bot's token, the
handle and `dm_sent` answers that the status changed, and the prospect reads `dm_sent` with the
call's time.

**Acceptance Scenarios**:

1. **Given** a prospect in `new`, **When** the bot sends its handle with `dm_sent`, **Then** the
   prospect is in `dm_sent`, its status time is the call's, one status change is recorded with the
   bot as its author, and the answer says it changed.
2. **Given** a prospect already in `dm_sent`, **When** the bot sends `dm_sent` again, **Then**
   nothing changes (no new status change, same status time) and the answer says it was already in
   that status.
3. **Given** a prospect, **When** the bot sends `replied` with a short note (for example the e-mail
   the prospect gave for the invite), **Then** the note is kept with that status change.
4. **Given** the handle written as the bot sees it on X (`@BearsSofrencia`), **When** the bot sends
   it, **Then** it finds the stored prospect `bearssofrencia`.

---

### User Story 2 - The owner sees in the panel that the bot made the change (Priority: P1)

In `/admin/partners`, the owner sees each prospect's current status with when it changed and whether
the bot or an admin changed it, and the note the bot left.

**Why this priority**: the issue's "pronto quando" asks for it, and the owner acts on the bot's
statuses (sending the invite once a partner accepts and gives an e-mail).

**Independent Test**: after the bot's call of Story 1, the panel shows the prospect in `dm_sent`,
with the time and a "bot" mark, and an admin's later change shows the admin instead.

**Acceptance Scenarios**:

1. **Given** the bot moved a prospect to `dm_sent`, **When** the owner opens `/admin/partners`,
   **Then** the prospect shows `dm_sent`, the time of the change and that the bot made it.
2. **Given** the bot left a note with `replied`, **When** the owner opens the panel, **Then** the
   note shows on that prospect.
3. **Given** an admin changes the status in the panel afterwards, **When** the panel reloads,
   **Then** it shows the admin's change, not the bot's.

---

### User Story 3 - Refusals that tell the bot what went wrong and nothing more (Priority: P2)

A call without the token, with the wrong token, for a handle that does not exist or with a status
that does not exist is refused, changes nothing, and tells the bot which of these it was.

**Why this priority**: the route is public on the internet; it must not move any prospect without
the token or leak anything about the pipeline.

**Independent Test**: each bad call gets its own answer and the prospect table and its status
changes are the same before and after.

**Acceptance Scenarios**:

1. **Given** no token or a wrong one, **When** the bot calls, **Then** it gets an unauthorized answer
   and nothing changes, whatever the handle.
2. **Given** the right token and a handle that is no prospect, **When** the bot calls, **Then** it
   gets a not-found answer and nothing changes.
3. **Given** the right token and a status outside the seven statuses, or a note over the limit,
   **When** the bot calls, **Then** it gets an invalid-request answer naming the bad field and
   nothing changes.
4. **Given** the server has no token configured, **When** anyone calls, **Then** the call is refused
   as not configured, like the round route.

---

### User Story 4 - The bot's instructions include the call (Priority: P3)

The owner pastes into the bot's prompt a ready example of the call (a `curl` with the address, the
token header and the body) and the list of statuses with what each means.

**Why this priority**: without it the owner has to work out the call before the next round.

**Independent Test**: the example, run against the local site with the local token, changes a local
prospect's status.

**Acceptance Scenarios**:

1. **Given** the quickstart, **When** the owner copies the `curl` and replaces the token, **Then** it
   works against the local site and against production.

---

### Edge Cases

- Two calls for the same prospect at the same moment: one change is recorded, never two for the same
  status.
- A prospect moved back to an earlier status (for example `follow_up` after `replied`): allowed, as
  in the panel, and recorded like any other change.
- A handle with uppercase letters or a leading `@`: matched to the stored lowercase handle.
- A body that is not JSON, or bigger than a small limit: refused as invalid, nothing changes.
- A note sent with the status the prospect already has: nothing changes and the note is not kept;
  the answer says the status was already set.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The site MUST offer an admin API call that sets one prospect's status, authorized by
  the same bot token the round route uses (`PROSPECTS_API_TOKEN`) and by nothing else.
- **FR-002**: The call MUST identify the prospect by its X handle, accepting it with or without a
  leading `@` and in any letter case.
- **FR-003**: The call MUST accept only the seven prospect statuses (`new`, `dm_sent`, `follow_up`,
  `replied`, `accepted`, `declined`, `stalled`) and an optional note of up to 500 characters.
- **FR-004**: Setting a different status MUST update the prospect's status and status time and
  record one status change with the bot as its author and the note, if any, in one step.
- **FR-005**: Setting the status the prospect already has MUST change nothing and record nothing.
- **FR-006**: The answer MUST say whether the status changed and give the prospect's status and
  status time.
- **FR-007**: Refusals MUST be distinct for: token not configured, missing or wrong token, prospect
  not found, body too large, invalid request (bad JSON, unknown status, note too long). A refusal
  MUST change nothing and MUST NOT reveal anything about other prospects.
- **FR-008**: The token check MUST take the same time whatever the token presented, as in the round
  route.
- **FR-009**: The admin panel MUST show, for each prospect, its current status with when it changed
  and who changed it (the bot, or the admin), and the note of the latest change when there is one.
- **FR-010**: An admin's change in the panel MUST keep working as today and be shown as the admin's.
- **FR-011**: The API contract (`contracts/prospectStatusApi.md`) MUST document the call with a
  `curl` example and the meaning of each status, ready for the bot's prompt; the quickstart runs it.

### Key Entities

- **Prospect**: an X account in the partner program, with its handle, its current status and when
  that status was set.
- **Status change**: one change of a prospect's status, with the new status, when it happened, who
  made it (an admin account, or the bot) and an optional note.

## Measurement _(mandatory)_

- **Events**: None. This is an internal tool for the owner and the bot, not something players see;
  the status changes themselves are the record of how the partner pipeline moves, and the panel
  shows them.
- **Features**: None.
- **Dashboards**: None.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the next partner round, every DM, follow-up and reply the bot handles is reflected
  in the panel without the owner changing a status by hand.
- **SC-002**: The owner can tell, for any prospect, whether its current status came from the bot or
  from an admin, without opening the database.
- **SC-003**: 100% of calls without the right token, or with an unknown handle or status, leave the
  pipeline unchanged.
- **SC-004**: Repeating a call any number of times leaves exactly one status change for it.

## Assumptions

- The bot calls from its own environment with the token the owner gave it for the round route; no
  new secret is created.
- The panel shows only the latest change per prospect (status, time, author, note); a full history
  view of every change is out of scope.
- The note is plain text kept as written; the owner, not the system, acts on an e-mail in it (sends
  the invite).
- Any status may follow any other, as in the panel today; the bot decides the order.
- The production address is the site's own (`redzoneboss.com`), next to the round route.
