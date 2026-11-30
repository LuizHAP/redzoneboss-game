# Contract: screens, components and props

`G/` is `packages/website/game/`, `W/` is `packages/website/`. Every component is a camelCase
folder with its main file named after it, its `types.ts` and its test; sub-components live in
`components/<name>/<name>.tsx`; no `index`, no barrel; components stay under 200 lines, hooks under 100. The design reference for every screen is the local board set
(`specs/132-light-friends-league/artboards/`, `plan.md` "Design source"); the board's `view` is in
brackets.

## Screens (`G/screens/`)

| Screen                                        | Props                                                                       | Board                   |
| --------------------------------------------- | --------------------------------------------------------------------------- | ----------------------- |
| `groupsScreen/groupsScreen.tsx`               | `{ groups: GroupSummary[] }`                                                | list                    |
| `createGroupScreen/createGroupScreen.tsx`     | `{ username: string }`                                                      | create                  |
| `joinGroupScreen/joinGroupScreen.tsx`         | `{ initialCode: string; lockedMinutes: number \| null; fromLink: boolean }` | join, errors            |
| `groupScreen/groupScreen.tsx`                 | `{ page: GroupPage; board: RankingBoardKind; now: string }`                 | ranking, owner          |
| `groupNotFoundScreen/groupNotFoundScreen.tsx` | `{}`                                                                        | errors (removed member) |

The pages in `W/app/play/groups/**` render a screen, as `W/app/play/market/page.tsx` does, after
`requireSessionPlayer` and the career hub.

## Components (`G/components/groups/`)

| Component            | Props                                                                                                   | Notes                                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `groupsViewTracker`  | `{}`                                                                                                    | client; `feature_used` with `groups`, once                                                                                                       |
| `groupList`          | `{ groups: GroupSummary[] }`                                                                            | the card with one row per group                                                                                                                  |
| `groupListItem`      | `{ group: GroupSummary }`                                                                               | name, "Dono" pill, meta line, "Abrir →" (44 px)                                                                                                  |
| `emptyGroups`        | `{}`                                                                                                    | the empty state with the two actions                                                                                                             |
| `groupActions`       | `{}`                                                                                                    | "Criar grupo" and "Entrar com código" links, full width and equal on a phone                                                                     |
| `createGroupForm`    | `{ username: string; onCreated(group): void; done: boolean }`                                           | client; name field, inline validation, calls `createGroup`, refusal text with the username link; `done` locks the form once a group was made     |
| `createdGroupCard`   | `{ name: string; code: string; groupId: string }`                                                       | the result: code and link `CopyField`s, "Abrir o grupo"                                                                                          |
| `joinCodeForm`       | `{ initialCode; lockedMinutes; via: 'code' \| 'link' }`                                                 | client; 8-character monospace field, upper case, calls `joinGroup`, refusal states, locked state disables field and button                       |
| `groupRefusalNotice` | `{ code: GroupRefusalCode \| 'already_member'; message: string; returnUrl?: string; groupId?: string }` | the alert and the action each code offers (Ver meus grupos, Abrir o grupo, Escolher nome de usuário, Voltar para Grupos)                         |
| `groupBoardTabs`     | `{ groupId: string; current: RankingBoardKind }`                                                        | three links with `aria-current`, 44 px                                                                                                           |
| `groupBoardNote`     | `{ board: GroupRankingBoard; now: Date }`                                                               | the Portuguese note of each tab                                                                                                                  |
| `groupBoardTable`    | `{ rows: GroupRankingRow[]; owner: boolean; onRemove(row): void }`                                      | `table` with caption; position, change (`RankingChange`), member, points, own row `aria-current` and highlighted; "Remover" column for the owner |
| `groupMemberCell`    | `{ row: GroupRankingRow }`                                                                              | `TeamMark` or a blank 24 px, username, "Dono" pill, team name or "Sem carreira ainda"                                                            |
| `inviteCard`         | `{ groupId: string; code: string; owner: boolean }`                                                     | "Convite": code and link `CopyField`s; the owner's "Trocar código"                                                                               |
| `copyField`          | `{ label: string; value: string; variant?: 'code' \| 'link' }`                                          | client; the value in a field with "Copiar" then "Copiado"; selects the text when the clipboard refuses                                           |
| `ownerPill`          | `{ small?: boolean }`                                                                                   | the "Dono" pill, in the list, the table and the created group                                                                                    |
| `confirmPanel`       | `{ title; body; confirmLabel; tone: 'danger' \| 'primary'; pending: boolean; onConfirm(); onCancel() }` | `role="alertdialog"`, the board's confirmation block; focus moves to it on open                                                                  |
| `removeMemberAction` | `{ groupId: string; member: GroupRankingRow; onDone(): void }`                                          | client; the confirmation and `removeGroupMember`                                                                                                 |
| `rotateCodeAction`   | `{ groupId: string }`                                                                                   | client; the confirmation, `rotateGroupCode`, the success message with the new code                                                               |
| `leaveGroupAction`   | `{ groupId: string; owner: boolean; lastMember: boolean }`                                              | client; "Sair do grupo" and its confirmation, `leaveGroup`, then `/play/groups`                                                                  |

## Hooks (`G/hooks/`)

| Hook                                       | Returns                                                                                                                      |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `useOrigin/useOrigin.ts`                   | `string`: the page's origin, empty on the server and on the first client render so the page hydrates to the same markup      |
| `useCopyToClipboard/useCopyToClipboard.ts` | `{ state: 'idle' \| 'copied' \| 'refused'; copy(value: string): Promise<void> }`; `copied` returns to `idle` after 2 seconds |

## Public landing (`W/components/groupInvitePage/`)

| Component                      | Props                                                                                           | Notes                                                                                                                                     |
| ------------------------------ | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `groupInvitePage`              | `{ view: InviteView }` (visitor, username not chosen, ready, already a member, refused, locked) | server component; chooses the view                                                                                                        |
| `components/visitorInvite`     | `{ returnUrl: string }`                                                                         | the heading, "Entrar" and "Criar conta" links; no group data                                                                              |
| `components/memberInvite`      | `{ code: string; preview: GroupInvitePreview; username: string }`                               | client; name, count, "Entrar no grupo" calls `joinGroup` with `via: 'link'`, then `/play/groups/<id>`; "Agora não" goes to `/play/groups` |
| `components/inviteNotice`      | `{ code: GroupRefusalCode; message: string; actionHref?: string; actionLabel?: string }`        | wrong code, locked, already a member, username not chosen                                                                                 |
| `components/inviteOpenedEvent` | `{ signedIn: boolean }`                                                                         | client; `group_invite_opened`, once per page view                                                                                         |
| `components/inviteHeader`      | `{}`                                                                                            | the wordmark and the address line, as the board's public header                                                                           |

The layout `W/app/group/layout.tsx` takes the shape of `W/app/ranking/layout.tsx`.

## Changed existing files

| File                                                                                                 | Change                                              |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `G/components/career/careerBar/components/careerTabs/careerTabs.tsx`                                 | the "Grupos" tab, last                              |
| `G/lib/career/careerPaths.ts`                                                                        | the bar shows on `/play/groups` and below it        |
| `G/navigation/gamePaths.ts`                                                                          | four addresses                                      |
| `G/server/actions/playerAction.ts`, `types.ts`                                                       | `allowBusy`                                         |
| `G/server/session/requirePlayer.ts`                                                                  | `requireSessionPlayer`                              |
| `G/screens/signupScreen/signupScreen.tsx`, `G/lib/auth.tsx`, `G/screens/loginScreen/loginScreen.tsx` | `returnUrl` through sign-up and the link to sign-up |
| `W/lib/analytics/playScreens.ts`                                                                     | `'groups'`                                          |
| `W/lib/analytics/eventProperties.ts`, `eventCatalog.ts`, `featureCatalog.ts`                         | the entries of `events.md`                          |
| `W/lib/analytics/dashboards/engagementDashboard.ts`                                                  | `...GROUP_CHARTS`                                   |
| `L/repositories/ranking/rankingRows.ts`                                                              | imports the shared week expression                  |
| `W/components/privacyPolicy/privacySections.ts`                                                      | the draft of `privacy.md` (pending owner approval)  |
