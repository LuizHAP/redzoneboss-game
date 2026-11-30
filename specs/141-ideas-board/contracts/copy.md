# Contract: copy

Every player-facing and admin-facing string, in Portuguese (FR-027). The game screens' strings live in
`packages/website/lib/ideas/ideaMessages.ts` (and the admin's in `admin/lib/ideas/`), each exported once
and imported by the components and by the actions, so the text a test asserts is the text on screen.
`ideaMessages.test.ts` asserts every string below.

**Source** says where a string comes from: **FR-027** (the spec, word for word), **board** (a board of
`specs/141-ideas-board/artboards/`, adopted as drawn), or **proposed** (no board and no FR has it; the
plan proposes it and the owner confirms, plan Q1). Where a board's text and FR-027 differ, FR-027
wins; none differs today. The spec asked for this contract to adopt or list the wording the boards
added: every board text not in FR-027 is marked **board** below, and none is dropped except the ones
under "Dropped".

## Board (`/play/ideas`)

| Where                       | Text                                                              | Source                                  |
| --------------------------- | ----------------------------------------------------------------- | --------------------------------------- |
| Heading                     | Ideias                                                            | board                                   |
| Subtitle                    | O que a comunidade quer ver no jogo. Vote nas que você mais quer. | board                                   |
| Fixed notice                | Votar não garante que a ideia será feita.                         | FR-027                                  |
| Primary link                | Enviar ideia                                                      | FR-027, board                           |
| Secondary link              | Minhas ideias                                                     | FR-027, board                           |
| List `aria-label`           | Ideias ordenadas por votos                                        | board                                   |
| Empty state                 | Ainda não há ideias. Envie a primeira.                            | FR-027                                  |
| Anonymous author            | Anônimo                                                           | FR-027                                  |
| Meta line                   | `<autor ou Anônimo> · <DD/MM/AAAA>`                               | board                                   |
| Vote button, not voted      | Votar                                                             | board                                   |
| Vote button, voted          | Votado                                                            | board                                   |
| Vote button, status Feito   | Encerrada                                                         | board                                   |
| Vote button accessible name | Votar, 47 votos / Votado, 47 votos / Encerrada, 47 votos          | proposed (Q5)                           |
| Vote refused                | Esta ideia não está disponível para voto.                         | FR-027, board                           |
| Vote failed                 | Não foi possível registrar seu voto. Tente de novo.               | proposed                                |
| Statuses                    | Em votação, Planejado, Em andamento, Feito                        | FR-027, board                           |
| Loading                     | Carregando ideias…                                                | board (the board says it is a proposal) |
| Load failed                 | Não foi possível carregar as ideias.                              | board (proposal)                        |
| Retry                       | Tentar de novo                                                    | board                                   |

## Send (`/play/ideas/new`)

| Where                        | Text                                                                                             | Source                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Back link                    | ← Ideias                                                                                         | board                                                |
| Heading                      | Enviar ideia                                                                                     | board                                                |
| Subtitle                     | Ela passa por aprovação antes de aparecer no mural. Você pode enviar até 3 ideias a cada 7 dias. | board                                                |
| Labels                       | Título; Descrição                                                                                | board                                                |
| Counters                     | N restantes; N a mais                                                                            | board                                                |
| Title error                  | Escreva um título de 3 a 80 caracteres.                                                          | board                                                |
| Description error, too long  | A descrição passa de 500 caracteres.                                                             | board                                                |
| Description error, too short | Escreva uma descrição de 10 a 500 caracteres.                                                    | proposed (the board draws only the "too long" error) |
| Choice group                 | Como aparecer no mural                                                                           | board                                                |
| Choices                      | Mostrar meu nome de usuário (`<username>`); Anônimo                                              | FR-027, board                                        |
| Username not chosen          | Escolha seu nome de usuário para aparecer com ele.                                               | FR-027, board                                        |
| Link to choose               | Escolher nome de usuário →                                                                       | board                                                |
| Submit                       | Enviar ideia                                                                                     | board                                                |
| Sent                         | Ideia enviada. Ela aparece no mural depois de aprovada.                                          | FR-027, board                                        |
| Back to the board            | Voltar ao mural                                                                                  | board                                                |
| Weekly limit                 | Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em DD/MM.                   | FR-027, board                                        |
| Submit failed                | Não foi possível enviar sua ideia. Tente de novo em instantes.                                   | board (proposal)                                     |

The limit message's "3" and "7" are `IDEAS_PER_WEEK` and `IDEAS_WINDOW_DAYS` in the message builder, so
the text follows the constants; "DD/MM" is `formatIdeaDay(nextSlotAt)` (R14).

## Mine (`/play/ideas/mine`)

| Where                     | Text                                                      | Source          |
| ------------------------- | --------------------------------------------------------- | --------------- |
| Heading                   | Minhas ideias                                             | FR-027, board   |
| Subtitle                  | Só você vê esta página. N de 3 ideias nos últimos 7 dias. | board (plan Q3) |
| Empty                     | Você ainda não enviou nenhuma ideia.                      | FR-027, board   |
| States                    | Aguardando aprovação; Recusada: `<motivo>`; No mural      | FR-027, board   |
| Meta                      | Enviada em DD/MM/AAAA · como Anônimo / como `<username>`  | board           |
| Votes of an approved idea | N votos                                                   | board           |

## Account menu

| Where     | Text   | Source                                             |
| --------- | ------ | -------------------------------------------------- |
| Menu item | Ideias | FR-026, board (the rest of the menu stays English) |

## Admin (`/admin/ideas`)

| Where                        | Text                                                                                                                                                                          | Source                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Sidebar item                 | Ideias                                                                                                                                                                        | board                                                                                          |
| Heading                      | Ideias                                                                                                                                                                        | board                                                                                          |
| Explanation                  | Nada aparece no mural antes de ser aprovado. O autor aparece aqui pelo nome de usuário, mesmo quando escolheu ser anônimo no mural. Nenhum e-mail é mostrado.                 | board                                                                                          |
| Filters                      | Pendentes; Aprovadas; Recusadas (each with its count)                                                                                                                         | FR-015, board                                                                                  |
| Filter caption               | Filtro Pendentes · mais antigas primeiro (and the same for the others)                                                                                                        | board (a board caption; the page needs no caption, the order is the rule)                      |
| State badges                 | Pendente; Aprovada; Recusada                                                                                                                                                  | board                                                                                          |
| Meta                         | por `<username>` · anônima no mural / mostra o nome no mural · enviada em DD/MM/AAAA                                                                                          | board                                                                                          |
| Votes                        | N votos                                                                                                                                                                       | board                                                                                          |
| Buttons                      | Aprovar; Recusar; Editar título; Confirmar recusa; Salvar título; Cancelar                                                                                                    | board                                                                                          |
| Decline label                | Motivo da recusa                                                                                                                                                              | board                                                                                          |
| Decline counter              | N restantes                                                                                                                                                                   | board                                                                                          |
| Decline reason missing       | Escreva o motivo da recusa.                                                                                                                                                   | FR-027 (scenario 3), board                                                                     |
| Title label                  | Título                                                                                                                                                                        | board                                                                                          |
| Title counter                | N restantes                                                                                                                                                                   | board                                                                                          |
| Title invalid                | Escreva um título de 3 a 80 caracteres.                                                                                                                                       | proposed (same text as the form's)                                                             |
| Status label                 | Status no mural                                                                                                                                                               | board                                                                                          |
| Status options               | Em votação · Planejado · Em andamento · Feito                                                                                                                                 | board                                                                                          |
| Empty, pending               | Nenhuma ideia aguardando aprovação.                                                                                                                                           | board                                                                                          |
| Empty, approved              | Nenhuma ideia aprovada.                                                                                                                                                       | proposed                                                                                       |
| Empty, declined              | Nenhuma ideia recusada.                                                                                                                                                       | proposed                                                                                       |
| Refusals                     | Só uma ideia pendente ou recusada pode ser aprovada. / Só uma ideia pendente ou aprovada pode ser recusada. / Esta ideia não existe mais. / Só uma ideia aprovada tem status. | proposed                                                                                       |
| Action failed                | Não foi possível salvar. Tente de novo.                                                                                                                                       | proposed                                                                                       |
| Declined idea's reason shown | Recusada: `<motivo>`                                                                                                                                                          | proposed (the declined row shows the stored reason; the board's declined filter has no sample) |

## Dropped

Two things on the boards are not built, with the reason:

- "Estado vazio" and "Sem nenhuma ideia enviada" captions above the empty-state cards on the boards are
  the board's own labels for its sample frames; the pages show only the empty state's text.
- The "Filtro ... · mais antigas primeiro" captions of the admin board (same reason; the order is a
  rule, `FR-015`, and needs no on-screen caption).

Where a board shows sample data (`ricardo_sf`, `carol_tackle`, the sample ideas, `lpansarini`), the
data is the board's, not copy.
