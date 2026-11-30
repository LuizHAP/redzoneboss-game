# Contract: league services and pure functions

All under `packages/league/src/` (`L/`), reached through `@endzone/league/<path>`. Every service
takes `db: Database` first and, where a clock decides the answer, the moment `now: Date = new Date()` last (`createGroup` has none), so a board and a lockout
are functions of the stored rows and the clock (as `loadRankingBoards` is). A service returns a
discriminated result for every expected outcome and throws only for a fault; a refusal that must
leave a row (a wrong code) is a returned value, so its transaction commits.

## Pure functions (`L/domains/groups/`)

| File                                   | Signature                                                                                                                                                                   |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `groupCode/newGroupCode.ts`            | `newGroupCode(): string` (8 characters of `GROUP_CODE_ALPHABET`, `randomInt`)                                                                                               |
| `joinLockout/joinLockout.ts`           | `joinLockout(attempts: Date[], now: Date): { locked: false } \| { locked: true; minutes: number }` (the minutes run to when the 5th newest attempt in the window leaves it) |
| `nextOwner/nextOwner.ts`               | `nextOwner(members: { userId: string; joinedAt: string }[]): string \| null` (earliest `joinedAt`, then `userId`)                                                           |
| `buildGroupBoards/buildGroupBoards.ts` | `buildGroupBoards(input: GroupBoardsInput, now: Date): Record<RankingBoardKind, GroupRankingBoard>`                                                                         |

`GroupBoardsInput` (`buildGroupBoards/types.ts`): `buckets: PointBucket[]`, `users: Map<string,
RankedUser>` (the listed members), `ownerId: string`, `viewerId: string`. The listed members are the
non-admin members. The function calls `buildBoards(buckets, users, now)`, then for each board kind
takes `everyone[kind]` (ranked rows), appends each listed member not in it with `points: 0`,
`change: 0`, positions continuing, ordered by username, and maps every row to a `GroupRankingRow`
(`isMe`, `isOwner`, `memberId` filled only when the viewer is the owner and the row is not their own).
`startsAt` and `resetsAt` come from `buildBoards`.

## Shared (`S/utils/`)

| File           | Signature                                                                                                                                                                         |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `groupCode.ts` | `normalizeGroupCode(input: string): string \| null` (trim, upper case, drop spaces and dashes; `null` unless 8 characters of the alphabet); `isGroupCode(value: string): boolean` |
| `groupName.ts` | `cleanGroupName(input: string): string \| null` (trimmed, `null` unless 3 to 30 characters)                                                                                       |

## Repositories (`L/repositories/groups/`)

| File                   | Functions                                                                                                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lockGroupAccount.ts`  | `lockGroupAccount(tx, userId)`: `select id from users where id = ? for update`                                                                                                                                                                  |
| `groupRows.ts`         | `insertGroup(tx, row): Promise<Group \| null>` (`on conflict (code) do nothing`), `selectGroupById`, `selectGroupByCode`, `selectGroupByCodeForUpdate`, `selectGroupByIdForUpdate`, `updateGroupCode`, `updateGroupOwner`, `deleteGroup`        |
| `groupMemberRows.ts`   | `insertMember`, `deleteMember`, `selectMembers(db, groupId)` (user id, username, `isAdmin`, `joinedAt`), `countMembers`, `countGroupsOf(db, userId)`, `selectMembershipsOf(db, userId)` (with the group), `selectMembersOfGroups(db, groupIds)` |
| `joinAttemptRows.ts`   | `insertAttempt(tx, userId, at)`, `selectAttemptsSince(tx, userId, since)`, `deleteAttemptsBefore(tx, before)` (every account's rows older than the retention)                                                                                   |
| `groupPointBuckets.ts` | `readGroupPointBuckets(db, userIds): Promise<PointBucket[]>` (admins excluded, `show_in_ranking` ignored)                                                                                                                                       |

`L/repositories/ranking/weekStartSql.ts` exports the week-start SQL expression both bucket reads
use.

## Services (`L/services/groups/`)

Types in `types.ts`.

```ts
createGroup(db, { userId, name }, deps?: { newCode?: () => string }):
  Promise<{ status: 'created'; group: { id: string; name: string; code: string }; groupsOfAccount: number }
        | { status: 'refused'; reason: 'group_limit' }>

joinGroup(db, { userId, code }, now?):
  Promise<{ status: 'joined' | 'already_member'; groupId: string; memberCount: number }
        | { status: 'refused'; reason: 'wrong_code' | 'group_full' | 'group_limit' }
        | { status: 'locked'; minutes: number }>

previewInvite(db, { userId, code }, now?):
  Promise<{ status: 'ready'; preview: GroupInvitePreview }
        | { status: 'already_member'; groupId: string }
        | { status: 'refused'; reason: 'wrong_code' }
        | { status: 'locked'; minutes: number }>

readJoinLock(db, userId, now?): Promise<number | null>            // minutes left; no write

listPlayerGroups(db, userId, now?): Promise<GroupSummary[]>

loadGroupPage(db, { viewerId, groupId }, now?): Promise<GroupPage | null>   // null: not a member or no group

leaveGroup(db, { userId, groupId }):
  Promise<{ status: 'left'; groupDeleted: boolean } | { status: 'not_member' }>

removeMember(db, { ownerId, groupId, memberId }):
  Promise<{ status: 'removed'; memberCount: number }
        | { status: 'not_found' | 'not_owner' | 'is_owner' }>

rotateGroupCode(db, { userId, groupId }, deps?: { newCode?: () => string }):
  Promise<{ status: 'rotated'; code: string } | { status: 'not_found' | 'not_owner' }>
```

Rules the services own (FR in brackets):

- `createGroup`: lock the account, count the account's groups, refuse at 3, insert the group with a
  code (retrying on a collision, at most 5 times), insert the owner as the first member [FR-001,
  FR-002, FR-003]. An invalid name throws `BadRequestError`.
- `joinGroup`: one transaction; lock the account; delete attempts older than 7 days; read the
  attempts of the last 15 minutes; `joinLockout`; normalise the code; look the group up and lock it in one statement; the
  order of refusals in `data-model.md`; insert the member [FR-003, FR-004, FR-008, FR-009].
- `previewInvite`: the same lock, lockout and wrong-code attempt as `joinGroup`, no insert of a
  member [FR-009, FR-021, research R5].
- `loadGroupPage`: reads the viewer's membership first and returns `null` without reading anything
  else when there is none; then the group, the members, `readGroupPointBuckets` over the non-admin
  members, `readRankedUsers`, `buildGroupBoards` [FR-010 to FR-016]. The returned object has no
  email, display name, phone, birth date, avatar or account id other than `memberId` for the owner.
- `leaveGroup`, `removeMember`, `rotateGroupCode`: the group lock, then the rule; each takes effect
  for the next read [FR-005, FR-006, FR-013].

## Test helpers (`L/testing/groupForTest.ts`)

`groupForTest(db, { ownerId, name?, code?, memberIds? })` inserts a group, its owner and members with
increasing `joined_at`, returning `{ id, code }`. `pointsForTest(db, career, { points, recordedAt })`
inserts one `career_game_points` row for one of the career's games. Both write with SQL or Drizzle
so a test arranges rows without calling the services under test.
