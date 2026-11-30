# Contract: Server Actions

All in `packages/website/game/server/actions/groups/`, one `'use server'` file per action, each
`playerAction(schema, change, options)` (`G/server/actions/playerAction.ts`), each returning
`ActionResult<Data>` (`G/server/actions/types.ts`). An expected refusal is an `ActionRefusal`
(`G/server/actions/actionRefusal.ts`) with a `code` from `GroupRefusalCode`
(`S/types/groups.ts`) and the Portuguese `message` of `W/lib/groups/groupMessages.ts`. The browser
reads `ok`, `error`, `code` and `message`; a thrown message is never relied on.

`PlayerActionOptions` gains one option for these actions:

```ts
/** True for an action a coach may take while a fast-forward holds their career: the groups. */
allowBusy?: boolean;
```

`answerOf` skips the `career_busy` answer when it is set. The `game_closed` answer is kept (join,
create, remove and rotate), except where `ungated` is set (leave).

## Shared answers

| `error`         | `code`                | `message`                                                                               | When                                                                                             |
| --------------- | --------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `not_signed_in` |                       |                                                                                         | no session                                                                                       |
| `game_closed`   |                       |                                                                                         | the game is closed and the player is neither invited nor an admin (not for leave)                |
| `invalid_input` |                       | the field's message                                                                     | the schema refused the input                                                                     |
| `not_allowed`   | `username_not_chosen` | "Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros." | create or join by an account whose username is not chosen; nothing is written, no attempt counts |
| `not_allowed`   | `group_limit`         | "Você já está em 3 grupos. Saia de um para criar ou entrar em outro."                   | create or join at 3 groups                                                                       |
| `not_allowed`   | `wrong_code`          | "Código não encontrado. Confira com quem te convidou."                                  | join with an unknown, rotated or malformed code                                                  |
| `not_allowed`   | `group_full`          | "Este grupo está cheio (20 de 20)."                                                     | join into a group of 20                                                                          |
| `not_allowed`   | `locked`              | "Muitas tentativas. Tente de novo em N minutos."                                        | join while 5 wrong codes sit in the last 15 minutes                                              |
| `not_allowed`   | `not_found`           | "Grupo não encontrado."                                                                 | the group does not exist or the caller is not in it                                              |
| `not_allowed`   | `not_owner`           | "Só o dono do grupo pode fazer isso."                                                   | remove or rotate by a member who is not the owner                                                |
| `not_allowed`   | `is_owner`            | "O dono sai do grupo pelo botão Sair do grupo."                                         | the owner asked to remove the owner                                                              |
| `failed`        |                       |                                                                                         | a server fault (logged)                                                                          |

`not_found` is the answer for a group that does not exist and for one the caller is not in, with
the same text (FR-016).

## `createGroup`

File `createGroup.ts`. Options `{ name: 'createGroup', allowDismissed: true, allowBusy: true }`.

```ts
input: {
  name: string;
} // trimmed, 3 to 30 characters
data: {
  id: string;
  name: string;
  code: string;
  groupsOfAccount: number;
}
```

- Schema message when the name is out of range: "O nome deve ter de 3 a 30 caracteres."
- Refuses `username_not_chosen`, then `group_limit`; writes nothing on a refusal.
- On success: `captureServerEvent(player, 'group_created', { group_id, groups_of_account })`.

## `joinGroup`

File `joinGroup.ts`. Options `{ name: 'joinGroup', allowDismissed: true, allowBusy: true }`.

```ts
input: {
  code: string;
  via: 'code' | 'link';
} // code at most 32 characters; the service normalises it
data: {
  groupId: string;
  memberCount: number;
  alreadyMember: boolean;
}
```

- `username_not_chosen` is checked first and writes nothing (no attempt).
- Then the service's answer in the order of `data-model.md` ("Reads and writes"): `locked`,
  `wrong_code`, `already_member` (an `ok` answer with `alreadyMember: true`, no event), `group_limit`,
  `group_full`.
- On a join: `captureServerEvent(player, 'group_joined', { group_id, via, member_count })`, once per
  join, never for `alreadyMember` or a refusal.
- `via` is `link` from the invite landing's button and from the join page when it was opened with
  `?code=`, `code` for a typed code.

## `leaveGroup`

File `leaveGroup.ts`. Options `{ name: 'leaveGroup', allowDismissed: true, ungated: true }`.

```ts
input: {
  groupId: string;
} // uuid
data: {
  groupDeleted: boolean;
}
```

- `not_found` when the caller is not in the group. The owner leaving passes ownership to the member
  who joined first; the last member leaving deletes the group (`groupDeleted: true`).
- Sends no event.

## `removeGroupMember`

File `removeGroupMember.ts`. Options `{ name: 'removeGroupMember', allowDismissed: true, allowBusy: true }`.

```ts
input: {
  groupId: string;
  memberId: string;
} // uuids
data: {
  memberCount: number;
}
```

- `not_found` for a caller outside the group or a target who is not in it; `not_owner` for a
  member who is not the owner; `is_owner` when `memberId` is the owner's.
- Takes effect on the next read of every board. Sends no event.

## `rotateGroupCode`

File `rotateGroupCode.ts`. Options `{ name: 'rotateGroupCode', allowDismissed: true, allowBusy: true }`.

```ts
input: {
  groupId: string;
}
data: {
  code: string;
}
```

- `not_found` outside the group, `not_owner` for a member who is not the owner. The old code and
  every link with it stop working at once; members stay. Sends no event.

## Data readers (not actions)

In `G/server/data/groups/`, each reads the player's session through the page's `requireSessionPlayer`
result and calls a league service with `getDatabase()`:

| File                  | Function                            | Returns                                           |
| --------------------- | ----------------------------------- | ------------------------------------------------- |
| `getGroupsPage.ts`    | `getGroupsPage(player)`             | `GroupSummary[]`                                  |
| `getGroupPage.ts`     | `getGroupPage(player, groupId)`     | `GroupPage \| null`                               |
| `getJoinPage.ts`      | `getJoinPage(player, rawCode)`      | `{ code: string; lockedMinutes: number \| null }` |
| `getInviteLanding.ts` | `getInviteLanding(player, rawCode)` | the landing's view model (`contracts/routes.md`)  |
