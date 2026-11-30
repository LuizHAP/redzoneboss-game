# Contract: Server Actions and readers

All inputs are validated by Zod on the server. A refusal the screen acts on is a returned result, not a
thrown error (a Server Action's thrown message does not reach the browser in production).

## Game actions (`G/server/actions/ideas/`)

Both are built with `playerAction(schema, change, options)`: the game's flag, the session and the
input are checked, a refusal becomes an `ActionRefusal`, the answer is an `ActionResult<Data>`. Both
pass `allowDismissed: true` and `allowBusy: true` (R10); neither passes `ungated`, so a closed game
answers `game_closed`.

`ideaRefusal.ts` builds an `ActionRefusal('not_allowed', message, undefined, code)` with a code of
`IdeaRefusalCode`.

### `submitIdea`

| Item     | Value                                                                                                                                                                                                                                                                                                                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File     | `G/server/actions/ideas/submitIdea.ts` (`'use server'`)                                                                                                                                                                                                                                                                                                                                        |
| Input    | `{ title: string; description: string; showUsername: boolean }`; `title` and `description` pass `cleanIdeaText` and the length bounds (`IDEA_TITLE_MIN..MAX`, `IDEA_DESCRIPTION_MIN..MAX`); the Zod messages are the field errors of `contracts/copy.md`                                                                                                                                       |
| Options  | `{ name: 'submitIdea', allowDismissed: true, allowBusy: true }`                                                                                                                                                                                                                                                                                                                                |
| Data     | `{ ideasThisWeek: number }` (the account's ideas of the window, this one included)                                                                                                                                                                                                                                                                                                             |
| Order    | 1. input (by `playerAction`); 2. `showUsername && !player.usernameChosen` refuses `username_not_chosen` before any lock or row; 3. `submitIdea` (league) under the account lock; 4. on `refused` throws `ideaRefusal('limit_reached')` with the date; 5. on `stored` sends `idea_submitted`                                                                                                    |
| Refusals | `invalid_input` (a field's message), `not_allowed` with code `limit_reached` ("Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em DD/MM.") or `username_not_chosen` ("Escolha seu nome de usuário para aparecer com ele."), `not_signed_in`, `game_closed`, `failed` ("Não foi possível enviar sua ideia. Tente de novo em instantes." is the screen's text for `failed`) |
| Event    | `captureServerEvent(player, 'idea_submitted', { anonymous: !showUsername, ideas_this_week })`, only after the idea is stored                                                                                                                                                                                                                                                                   |
| Refresh  | the default (`refresh()`), so "Minhas ideias" and the quota are current                                                                                                                                                                                                                                                                                                                        |

### `setIdeaVote`

| Item     | Value                                                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| File     | `G/server/actions/ideas/setIdeaVote.ts` (`'use server'`)                                                                                                             |
| Input    | `{ ideaId: string (uuid); voted: boolean }`: the **desired** state, so a retry or a second tab is idempotent (R15)                                                   |
| Options  | `{ name: 'setIdeaVote', allowDismissed: true, allowBusy: true, refreshes: false }`: the list does not move under the player's eyes                                   |
| Data     | `{ ideaId: string; voted: boolean; votes: number }`: the resulting state                                                                                             |
| Order    | `voted ? castIdeaVote : withdrawIdeaVote` (league); `unavailable` throws `ideaRefusal('vote_unavailable')`                                                           |
| Refusals | `invalid_input` (a malformed id), `not_allowed` with code `vote_unavailable` ("Esta ideia não está disponível para voto."), `not_signed_in`, `game_closed`, `failed` |
| Event    | `captureServerEvent(player, 'idea_voted', { idea_id, voted, status })` only when the service answers `changed`; never for `unchanged` or a refusal                   |

## Readers (`G/server/data/ideas/`)

Plain async functions called by the pages; none is cached (R9) and none takes an id from the browser:
the account is `player.userId`.

| Function                 | Returns                                                           | Notes                                                                                                   |
| ------------------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `getIdeasBoard(player)`  | `{ ideas: BoardIdea[]; votedCount: number }`                      | `loadIdeasBoard(db, player.userId)`; `votedCount` counts the viewer's `voted` flags, for `ideas_viewed` |
| `getMyIdeas(player)`     | `{ ideas: MyIdea[]; quota: IdeaQuota }`                           | `loadMyIdeas(db, player.userId)`                                                                        |
| `getNewIdeaPage(player)` | `{ quota: IdeaQuota; username: string; usernameChosen: boolean }` | `readIdeaQuota` plus two fields of the verified player                                                  |

## Admin actions (`A/server/actions/`)

Each file is `'use server'` and exports one function built with
`adminAction(schema, change)` (`A/server/actions/adminAction.ts`): `verifyAdmin()` first, so a player
or a visitor gets `{ ok: false, error: 'not_found' }` with nothing read and nothing changed; then the
input; then the change; `refresh()` on success. A change that touches no row throws
`AdminRefusal('not_allowed', message)`.

| Action          | File               | Input                                                                                                                     | Change (`A/server/ideas/ideaChanges.ts`)                                                          | Refusal message when no row changed                    |
| --------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `approveIdea`   | `approveIdea.ts`   | `{ id: uuid }`                                                                                                            | `pending` or `declined` to `approved`; records `reviewed_by` and `reviewed_at`; clears the reason | "Só uma ideia pendente ou recusada pode ser aprovada." |
| `declineIdea`   | `declineIdea.ts`   | `{ id: uuid; reason: string }`, reason trimmed, 1 to `IDEA_DECLINE_REASON_MAX` ("Escreva o motivo da recusa." when empty) | `pending` or `approved` to `declined`; stores the reason, the admin and the time                  | "Só uma ideia pendente ou aprovada pode ser recusada." |
| `editIdeaTitle` | `editIdeaTitle.ts` | `{ id: uuid; title: string }`, `cleanIdeaText`, 3 to 80 ("Escreva um título de 3 a 80 caracteres.")                       | sets the title in any state                                                                       | "Esta ideia não existe mais."                          |
| `setIdeaStatus` | `setIdeaStatus.ts` | `{ id: uuid; status: IdeaStatus }`                                                                                        | sets the status of an `approved` idea                                                             | "Só uma ideia aprovada tem status."                    |

All four return `AdminActionResult<null>`; the screen shows `message` from a refusal or an
`invalid_input` under the control that sent it.

## Admin readers (`A/server/data/`)

| Function                | Returns                                                          | Notes                                                                                                 |
| ----------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `listIdeas(db, filter)` | `{ ideas: AdminIdea[]; counts: Record<IdeaModeration, number> }` | oldest first then id; the author's username for every idea, never an email; `votes` only for approved |
| `countPendingIdeas(db)` | `number`                                                         | read by `adminFrame.tsx`, as `countActiveInvites` is                                                  |

## What no action does

No action deletes an idea or a vote row of an idea, changes the author's choice of name, edits a
description, or accepts an account id from the browser. The voter and the author are always
`player.userId`; the reviewer is always `admin.userId`.
