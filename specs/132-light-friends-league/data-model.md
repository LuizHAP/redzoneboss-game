# Data Model: Light League, Friends Group by Code with a Group Ranking

## Tables (one generated migration)

Schema file: `packages/database/src/schema/groups.ts`, exported from
`packages/database/src/schema/schema.ts` (one line, the index drizzle-kit reads). Migration:
`yarn db:generate` writes `supabase/migrations/<14-digit timestamp>_friend_groups.sql` and updates
`supabase/migrations/meta/_journal.json` and `<timestamp>_snapshot.json`. The timestamp must be
newer than `20261128214948` (main's newest on `ddff87e0`); a name is given with
`yarn workspace @endzone/tools run db:generate --name friend_groups`.

New tables only. No existing table, column, index or constraint changes, so the release running
before the merge keeps working on the new schema (`docs/DATABASE_MIGRATIONS.md`, rule 2, FR-017).
No statement from rule 3. All three tables call `.enableRLS()` and have no policy, as
`career_game_points` and `season_cards` do: the Supabase data API (`anon`, `authenticated`) reads
and writes nothing; only the game server's own connection reaches them (FR-015).

### `groups`

One friends group. Hard-deleted when its last member leaves.

| Column       | Type          | Notes                                                                                |
| ------------ | ------------- | ------------------------------------------------------------------------------------ |
| `id`         | `uuid`        | primary key, `defaultRandom()`; also the invite link's `utm_campaign` (FR-018)       |
| `name`       | `text`        | not null; check `groups_name_check`: trimmed and 3 to 30 characters (FR-001)         |
| `code`       | `text`        | not null; check `groups_code_check`: 8 characters of the 31-symbol alphabet (FR-002) |
| `owner_id`   | `uuid`        | not null, references `users.id` (no action, as every account foreign key)            |
| `created_at` | `timestamptz` | not null, `defaultNow()`                                                             |

Indexes: unique `groups_code_unique` on `code` (the join looks a group up by it, and no two groups
share one); `groups_owner_id_idx` on `owner_id`.

`groups_code_check` is `code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$'`: upper case only, no `0`,
`O`, `1`, `I` or `L`. The code is stored upper case; a typed code is normalised before any read.
`groups_name_check` is `name = btrim(name) AND char_length(name) BETWEEN 3 AND 30`.

The code lives on the group row. Rotating overwrites it, so an old code stops working with no
second table, and a deleted group takes its code with it ("deleted at once, with its attempts and
codes": the attempts hold no group, see below).

### `group_members`

An account in a group.

| Column      | Type          | Notes                                                          |
| ----------- | ------------- | -------------------------------------------------------------- |
| `group_id`  | `uuid`        | not null, references `groups.id` **on delete cascade**         |
| `user_id`   | `uuid`        | not null, references `users.id` (no action)                    |
| `joined_at` | `timestamptz` | not null, `defaultNow()`; orders the owner's handover (FR-005) |

Primary key `(group_id, user_id)`: one membership per account and group, so two tabs joining the
same group make one row. Index `group_members_user_id_idx` on `user_id` (the 3-group count and the
account's list).

The cascade on `group_id` is what deletes a group's members when the last one leaves; no other
table cascades from a user.

### `group_join_attempts`

One content-free row per wrong code, for the limit (FR-008). It holds the account and the time and
nothing else: not the typed code, not a group (a wrong code has none).

| Column         | Type          | Notes                                       |
| -------------- | ------------- | ------------------------------------------- |
| `id`           | `uuid`        | primary key, `defaultRandom()`              |
| `user_id`      | `uuid`        | not null, references `users.id` (no action) |
| `attempted_at` | `timestamptz` | not null, `defaultNow()`                    |

Indexes `group_join_attempts_user_attempted_idx` on `(user_id, attempted_at)` (the lockout read) and
`group_join_attempts_attempted_idx` on `attempted_at` (the pruning). The lockout counts only the rows
of the last 15 minutes; rows are kept for 7 days so the owner can read failed attempts by query
(spec Measurement) and are deleted by the join and preview transactions, for every account, once
older than that, so the table stays small and no row outlives a week.

### Invariants the schema cannot state

Enforced by the services inside one transaction with row locks (research R4), and proved by
service tests:

- a group has at most `GROUP_MEMBER_LIMIT` (20) members, the owner included;
- an account is in at most `GROUPS_PER_ACCOUNT_LIMIT` (3) groups, owned or joined;
- `groups.owner_id` is always one of the group's members;
- a group never exists with no member.

## Constants (`packages/shared/src/constants/groups.ts`)

| Constant                      | Value                             | Used by                           |
| ----------------------------- | --------------------------------- | --------------------------------- |
| `GROUP_MEMBER_LIMIT`          | 20                                | join, the screens' "N de 20"      |
| `GROUPS_PER_ACCOUNT_LIMIT`    | 3                                 | create, join, the list's "N de 3" |
| `GROUP_NAME_MIN_LENGTH`       | 3                                 | name validation                   |
| `GROUP_NAME_MAX_LENGTH`       | 30                                | name validation                   |
| `GROUP_CODE_LENGTH`           | 8                                 | code generation and shape         |
| `GROUP_CODE_ALPHABET`         | `ABCDEFGHJKMNPQRSTUVWXYZ23456789` | code generation and shape         |
| `JOIN_ATTEMPT_LIMIT`          | 5                                 | the lockout                       |
| `JOIN_ATTEMPT_WINDOW_MINUTES` | 15                                | the lockout window                |
| `JOIN_ATTEMPT_RETENTION_DAYS` | 7                                 | the pruning of attempt rows       |

The migration's two checks carry the same literals (a migration cannot import a constant).
`newGroupCode.test.ts` inserts generated codes through the real `groups_code_check` and reads the
check's definition, and `createGroup.test.ts` inserts names of 3 and 30 characters through
`groups_name_check`, so a drift between the constants and the checks fails them.

## Types (`packages/shared/src/types/groups.ts`)

```ts
import type { HubTeamSummary } from './hub';
import type { RankingBoardKind } from './ranking';

export type GroupRefusalCode =
  | 'wrong_code'
  | 'group_full'
  | 'locked'
  | 'group_limit'
  | 'username_not_chosen'
  | 'not_found'
  | 'not_owner'
  | 'is_owner';

export interface GroupSummary {
  id: string;
  name: string;
  isOwner: boolean;
  memberCount: number;
  /** The viewer's place on the week board; null when they are not listed (an admin account) */
  weekPosition: number | null;
}

export interface GroupRankingRow {
  position: number;
  /** Places gained or lost; 'new' when not on the earlier board; 0 for a member with 0 points */
  change: number | 'new';
  username: string;
  team: HubTeamSummary | null;
  points: number;
  isMe: boolean;
  isOwner: boolean;
  /** The member's account id, only in the owner's view and never on the owner's own row */
  memberId: string | null;
}

export interface GroupRankingBoard {
  kind: RankingBoardKind;
  rows: GroupRankingRow[];
  startsAt: string | null;
  resetsAt: string | null;
}

export interface GroupPage {
  group: {
    id: string;
    name: string;
    code: string;
    ownerUsername: string;
    isOwner: boolean;
    memberCount: number;
  };
  boards: Record<RankingBoardKind, GroupRankingBoard>;
}

export interface GroupInvitePreview {
  name: string;
  memberCount: number;
}
```

`GroupRankingRow` has no `userId`: the public `RankingRow` does (it is a public page), but FR-014
allows a group response only the ids the screen needs. `isMe` marks the viewer's row, and
`memberId` is filled only for the owner and only on other members' rows, for "Remover".

## Reads and writes

| Operation          | Reads                                                                                     | Writes                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `createGroup`      | the account's group count                                                                 | `groups`, one `group_members` row                                                          |
| `joinGroup`        | the account's recent attempts, the group by code, its members, the account's group count  | `group_join_attempts` (wrong code), one `group_members` row                                |
| `previewInvite`    | the account's recent attempts, the group by code, its member count                        | `group_join_attempts` (wrong code)                                                         |
| `readJoinLock`     | the account's recent attempts                                                             | none                                                                                       |
| `listPlayerGroups` | the account's memberships and groups, every member of them, their points, names and teams | none                                                                                       |
| `loadGroupPage`    | the membership, the group, its members, their points, names and teams                     | none                                                                                       |
| `leaveGroup`       | the group's members                                                                       | the membership, `groups.owner_id` when handing over, the group when it was the last member |
| `removeMember`     | the group, the target's membership                                                        | the target's membership                                                                    |
| `rotateGroupCode`  | the group                                                                                 | `groups.code`                                                                              |

Points are read from `career_game_points` and never written by this feature. `deleteCareers` and
the admin restart delete careers' rows and leave the three tables alone: a membership does not
depend on a career (the spec's "Where careers are deleted").

## State and transitions

```text
no group --create--> owner, 1 member
member --join (code)--> member
member --leave--> out (the group is deleted when it was the last member;
                       ownership passes to the earliest joined when it was the owner)
owner --remove(member)--> that member is out
owner --rotate--> new code; members stay; old code and link answer "Código não encontrado."
```

Join refusals, in the order the service checks them (the account's lock is taken first):

1. the account is locked (5 wrong codes in the last 15 minutes): `locked`, with the minutes left;
2. no group has the code (or the code is malformed): `wrong_code`, and an attempt row is written;
3. the account is already in the group: `already_member`, nothing changes and no attempt counts;
4. the account is in 3 groups: `group_limit`;
5. the group has 20 members: `group_full`.

A refusal is returned as a value and the transaction commits, so the attempt row of step 2 stays.
