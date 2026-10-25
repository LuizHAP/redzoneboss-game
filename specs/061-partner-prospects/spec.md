# Feature Specification: The Owner Runs the Partner Pipeline From /admin, Fed by the Grok Bot

**Linear**: RED-61 (https://linear.app/redzonegame/issue/RED-61/area-admin-com-pipeline-de-prospectos-de-parceiros-alimentada-pelo-bot)

**Feature Branch**: `lpansarini/red-61-area-admin-com-pipeline-de-prospectos-de-parceiros`

**Created**: 2026-10-24

**Status**: Draft

**Input**: The owner chose RED-61 as the next spec on 2026-10-24. `/admin`, the `admins` table and
the admin check already exist (RED-90), which answers two of the issue's questions (the owner's
account for now, more admins later; `/admin` in the site). For the third, the owner sent the Grok bot
a prompt fixing a JSON block for every round and asked whether it can post it; the bot answered that
it will end each round with that JSON and that its routine can `curl` a POST with
`Authorization: Bearer` from a masked secret (`process.env.REDZONE_API_TOKEN`). So both entries go
in: pasting the JSON in the panel, and a token route the bot posts to.

## Original Issue

**RED-61: Área /admin com pipeline de prospectos de parceiros (alimentada pelo bot do Grok)**

Team RedzoneGame · no project · no milestone · no labels · priority Medium · created 2026-10-12 ·
related RED-56 · no comments.

> ## Contexto
>
> Pedido de 2026-10-12, na revisão da RED-56: um bot do Grok faz a prospecção de parceiros no X
> (briefing e lista inicial de contas prontos, num documento privado do Claude, aba "Bot do Grok
> (prospecção)"). Hoje o resultado de cada rodada é uma tabela no chat do Grok, e o acompanhamento de
> quem recebeu DM e de quem respondeu fica fora do site.
>
> Ideia do dono: "seria legal se ele também já adicionasse na pipeline de prospectos (seria
> interessante se a minha conta fizesse isso, como /admin)".
>
> ## Escopo proposto
>
> 1. Área `/admin` no site, aberta só para a conta do dono (papel de admin no banco, com RLS;
>    ninguém mais vê).
> 2. Pipeline de prospectos: handle, nome, tipo, faixa de audiência, nota, link de parceiro (`ref`),
>    observações e status (novo, DM enviada, follow-up, respondeu, aceitou, recusou, parado), com
>    data de cada mudança.
> 3. Entrada dos prospectos:
>    - colar a tabela que o Grok entrega (o formato está no briefing), com prévia antes de gravar e
>      sem duplicar handle;
>    - avaliar depois uma rota com token para o bot gravar direto.
> 4. Candidaturas de `/partners` (`partner_applications`) e cadastros por `ref` na mesma área: o
>    "painel com os números de cada parceiro" que ficou fora da RED-56.
>
> ## Fora
>
> - Enviar DM, postar ou seguir pelo site ou pelo bot. As regras de automação do X proíbem DM não
>   solicitada automática; cada DM continua sendo mandada à mão.
>
> ## Perguntas para o dono
>
> - Só a sua conta, ou mais pessoas no futuro?
> - A entrada começa colando a tabela, ou o bot já grava direto?
> - Endereço: `/admin` dentro do site, ou dentro do jogo?

### The round's JSON (sent to the bot on 2026-10-24, accepted by it)

```json
{
  "round": "AAAA-MM-DD",
  "prospects": [
    {
      "handle": "@exemplo",
      "name": "Nome da pessoa ou do perfil",
      "kind": "fan_page | podcast | fantasy | creator | video",
      "followers": 12345,
      "followersVerified": true,
      "engagement": "texto curto",
      "lastPost": "AAAA-MM-DD",
      "why": "por que serve, em uma frase",
      "score": 5,
      "band": "0-1k | 1k-10k | 10k-50k | 50k+",
      "ref": "nome-do-link",
      "review": false,
      "notes": "observações, com o link do post citado na DM",
      "dm": "texto completo da primeira DM",
      "followUp": "texto completo do follow-up"
    }
  ]
}
```

`followers` and `lastPost` may be `null`; `review: true` marks the "Avaliar com o Luiz" accounts,
which come with empty `dm` and `followUp`. Discarded accounts are not sent.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The owner pastes a round and the prospects join the pipeline (Priority: P1)

On `/admin/partners/import` the owner pastes the round's JSON and, before saving, sees each account
as new, already in the pipeline, or invalid (with the reason). Confirming stores the new ones with
status "Novo"; an account already stored is left as it is.

**Acceptance Scenarios**:

1. **Given** a round with a new handle, a stored handle and an invalid entry, **When** it is pasted,
   **Then** the review shows one of each, and confirming stores only the new one.
2. **Given** a new handle whose `ref` another prospect already uses, **Then** it is invalid
   ("link já usado") and not stored.
3. **Given** text that is not the round's JSON, **Then** the page says so and stores nothing.

### User Story 2 - The bot posts the round itself (Priority: P1)

The bot's routine posts the same JSON to `POST /api/admin/prospects` with
`Authorization: Bearer <token>`. The route stores what pasting would store and answers what it did.

**Acceptance Scenarios**:

1. **Given** the right token, **When** a round is posted, **Then** new prospects are stored with
   source "bot" and the answer lists added, existing and invalid handles.
2. **Given** no token, a wrong token, or no token configured on the server, **Then** the route
   answers 401 (503 when unconfigured) and stores nothing.
3. **Given** a body that is not the round's JSON or holds more than 100 accounts, **Then** 400 and
   nothing stored.

### User Story 3 - The owner works the pipeline (Priority: P1)

`/admin/partners` lists the prospects (best score first), with totals per status, search, a status
filter, and per row: account (handle linked to X, name, kind), score, audience, partner link and its
sign-ups, status and since when. Changing a row's status records the change and its date. Opening a
row shows the DM, the follow-up and the notes, each ready to copy.

**Acceptance Scenarios**:

1. **Given** a prospect "Novo", **When** the owner sets "DM enviada", **Then** the row shows the new
   status and date, and the change is recorded in its history.
2. **Given** a prospect with `ref` "marcus-rovere" and two sign-ups with that source, **Then** its
   row shows 2 sign-ups.

### User Story 4 - Applications and sign-ups by link in the same area (Priority: P2)

`/admin/partners/applications` lists the `/partners` applications (newest first). The sign-ups tab
lists each partner link that brought newsletter sign-ups, with its count, last sign-up and the
prospect it belongs to, when there is one.

### User Story 5 - Only admins (Priority: P1)

Every new page answers not found to non-admins; every new action refuses them before reading input.

### Edge Cases

- A handle with "@", upper case or spaces is stored lowercased without them; one that does not fit
  X's rule (`^[a-z0-9_]{1,15}$` after cleaning) is invalid.
- The same handle twice in one round: the first counts, the second is "repetido na rodada".
- Two rounds racing (paste and bot at once): the database's unique handle decides; nothing doubles.

## Requirements _(mandatory)_

- **FR-001**: A prospects table with the round's fields, status (`new`, `dm_sent`, `follow_up`,
  `replied`, `accepted`, `declined`, `stalled`) and the time of its last change, unique handle and
  unique `ref`, readable only by the database owner.
- **FR-002**: A status history: one row per change with the status, who changed it and when.
- **FR-003**: One review function for a round (used by the paste preview, the paste action and the
  route): JSON shape, values, handle and `ref` rules, at most 100 accounts.
- **FR-004**: Pasting MUST preview before storing and store only new handles with a free `ref`.
- **FR-005**: `POST /api/admin/prospects` MUST require the bearer token in `PROSPECTS_API_TOKEN`
  (compared in constant time), answer 503 without it configured, 401 on a wrong one, 400 on a bad
  body, 413 above 256 KB, and store like pasting with source "bot".
- **FR-006**: The pipeline page MUST show the rows and totals of US3, and changing a status MUST
  record the history row and the new time.
- **FR-007**: The applications and sign-ups views of US4.
- **FR-008**: Admin-only pages and actions, as in RED-90.

## Success Criteria _(mandatory)_

- **SC-001**: A round from the bot reaches the pipeline with no copy and paste.
- **SC-002**: The owner sees at a glance whom to DM, who to follow up and who answered.

## Assumptions

- A stored prospect is never overwritten by a later round; the bot is told who was contacted.
- Nothing is sent to X from the site or the route; DMs stay manual.
- The token is created once, stored in Vercel and in the bot's masked secret, never in the repo or
  the chat.
