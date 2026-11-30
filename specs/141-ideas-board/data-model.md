# Data Model: Ideas Board with Votes and Status, Inside the Game

`D/` is `packages/database/src/`, `S/` is `packages/shared/src/`, `L/` is `packages/league/src/`.
Decisions are in [research.md](research.md); the table definitions are generated into one migration
by `yarn db:generate`.

## Tables

### `ideas` (`D/schema/ideas.ts`)

| Column           | Type          | Null | Default             | Notes                                                                                      |
| ---------------- | ------------- | ---- | ------------------- | ------------------------------------------------------------------------------------------ |
| `id`             | `uuid`        | no   | `gen_random_uuid()` | primary key; the last tie-break of the board's order                                       |
| `user_id`        | `uuid`        | no   |                     | the author; references `users.id` (`no action`); never leaves the server                   |
| `title`          | `text`        | no   |                     | trimmed, 3 to 80 characters                                                                |
| `description`    | `text`        | no   |                     | trimmed, 10 to 500 characters                                                              |
| `show_username`  | `boolean`     | no   | `false`             | the author's choice; `false` is "Anônimo"; final once sent                                 |
| `moderation`     | `text`        | no   | `'pending'`         | `pending`, `approved`, `declined`; decides whether the idea shows                          |
| `status`         | `text`        | no   | `'voting'`          | `voting` (Em votação), `planned` (Planejado), `in_progress` (Em andamento), `done` (Feito) |
| `decline_reason` | `text`        | yes  |                     | 1 to 200 characters, present exactly while `moderation = 'declined'`                       |
| `reviewed_by`    | `uuid`        | yes  |                     | the admin who last approved or declined; references `users.id`                             |
| `reviewed_at`    | `timestamptz` | yes  |                     | when                                                                                       |
| `created_at`     | `timestamptz` | no   | `now()`             | the submission date; the board's second sort key; the weekly limit's clock                 |

Checks (the database repeats the application's limits, FR-011):

- `ideas_title_check`: `title = btrim(title) AND char_length(title) BETWEEN 3 AND 80`
- `ideas_description_check`: `description = btrim(description) AND char_length(description) BETWEEN 10 AND 500`
- `ideas_moderation_check`: `enumCheck` over `pending`, `approved`, `declined`
- `ideas_status_check`: `enumCheck` over `voting`, `planned`, `in_progress`, `done`
- `ideas_decline_reason_check`: `(moderation = 'declined') = (decline_reason IS NOT NULL) AND (decline_reason IS NULL OR char_length(decline_reason) BETWEEN 1 AND 200)`
- `ideas_review_check`: `(moderation = 'pending') = (reviewed_by IS NULL AND reviewed_at IS NULL)`

Indexes:

- `ideas_moderation_created_idx` on `(moderation, created_at, id)`: the admin queue's order per
  filter, the board's `where moderation = 'approved'` scan and the sidebar's pending count.
- `ideas_user_created_idx` on `(user_id, created_at)`: the weekly limit's count and "Minhas ideias".

RLS on, no policy (R6).

### `idea_votes` (`D/schema/ideas.ts`)

| Column       | Type          | Null | Default | Notes                                          |
| ------------ | ------------- | ---- | ------- | ---------------------------------------------- |
| `idea_id`    | `uuid`        | no   |         | references `ideas.id`, `on delete cascade`     |
| `user_id`    | `uuid`        | no   |         | the voter; references `users.id` (`no action`) |
| `created_at` | `timestamptz` | no   | `now()` |                                                |

- Primary key `(idea_id, user_id)`: the unique constraint of FR-007. Its index starts with `idea_id`,
  so the count of an idea's votes reads it.
- `idea_votes_user_id_idx` on `(user_id)`: the viewer's votes and an account's removal.

RLS on, no policy (R6). No counter column exists anywhere (R4).

## Constants (`S/constants/ideas.ts`)

| Name                      | Value                                      | Used by                                      |
| ------------------------- | ------------------------------------------ | -------------------------------------------- |
| `IDEA_TITLE_MIN`          | 3                                          | the submit schema, the title edit, the form  |
| `IDEA_TITLE_MAX`          | 80                                         | the same, and the counter                    |
| `IDEA_DESCRIPTION_MIN`    | 10                                         | the submit schema and the form               |
| `IDEA_DESCRIPTION_MAX`    | 500                                        | the same, and the counter                    |
| `IDEA_DECLINE_REASON_MAX` | 200                                        | the decline schema and the form's counter    |
| `IDEAS_PER_WEEK`          | 3                                          | `submitIdea`, `readIdeaQuota`, the form page |
| `IDEAS_WINDOW_DAYS`       | 7                                          | `submitIdea`, `readIdeaQuota`                |
| `IDEAS_BOARD_SIZE`        | 100                                        | `loadIdeasBoard`                             |
| `IDEA_STATUSES`           | `voting`, `planned`, `in_progress`, `done` | the status choice, the schema, the label map |
| `IDEA_MODERATIONS`        | `pending`, `approved`, `declined`          | the filters, the changes                     |

`D/schema/ideas.test.ts` asserts that the database's two enumerations equal `IDEA_STATUSES` and
`IDEA_MODERATIONS`, so the schema (which declares its own lists, as `seasonCards.ts` does) cannot
drift from the constants.

## Types (`S/types/ideas.ts`)

```ts
export type IdeaStatus = (typeof IDEA_STATUSES)[number];
export type IdeaModeration = (typeof IDEA_MODERATIONS)[number];

// What the board returns for one idea: no account id, no email, no avatar.
export interface BoardIdea {
  id: string;
  title: string;
  description: string;
  status: IdeaStatus;
  createdAt: string;
  author: string | null; // the username when the author chose to show it, else null
  votes: number;
  voted: boolean; // whether the viewer voted
}

export interface MyIdea {
  id: string;
  title: string;
  description: string;
  moderation: IdeaModeration;
  declineReason: string | null;
  status: IdeaStatus;
  showUsername: boolean;
  createdAt: string;
  votes: number | null; // null unless approved
}

export interface IdeaQuota {
  used: number;
  limit: number;
  nextSlotAt: string | null; // set when used >= limit
}

// For the admin only: the author's username is there whatever the author chose.
export interface AdminIdea {
  id: string;
  title: string;
  description: string;
  moderation: IdeaModeration;
  status: IdeaStatus;
  declineReason: string | null;
  showUsername: boolean;
  authorUsername: string;
  createdAt: string;
  votes: number | null;
}

export type IdeaRefusalCode = 'limit_reached' | 'username_not_chosen' | 'vote_unavailable';
```

The service results (`L/services/ideas/types.ts`):

```ts
export type SubmitIdeaResult =
  | { status: 'stored'; ideasThisWeek: number }
  | { status: 'refused'; reason: 'limit_reached'; nextSlotAt: string };

export type IdeaVoteResult =
  | { status: 'changed' | 'unchanged'; voted: boolean; votes: number; ideaStatus: IdeaStatus }
  | { status: 'unavailable' };
```

## Transitions

```text
submit -> pending --approve--> approved --decline (reason 1..200)--> declined
          pending --decline (reason 1..200)--------------------------^
                    declined --approve (reason cleared)--> approved

status, on an approved idea only: voting, planned, in_progress, done (any to any; done closes votes)
title edit: in any moderation state, 3..80
```

| Change        | From                                          | To                         | Records                                        |
| ------------- | --------------------------------------------- | -------------------------- | ---------------------------------------------- |
| submit        | none                                          | `pending`, status `voting` | `created_at`, `show_username`                  |
| approve       | `pending`, `declined`                         | `approved`                 | `reviewed_by`, `reviewed_at`; reason cleared   |
| decline       | `pending`, `approved`                         | `declined`                 | `decline_reason`, `reviewed_by`, `reviewed_at` |
| set status    | `approved`                                    | status changed             | nothing else                                   |
| edit title    | any                                           | title changed              | nothing else                                   |
| vote          | an `approved` idea whose status is not `done` | a row in `idea_votes`      | `created_at`                                   |
| undo the vote | the same                                      | the row deleted            |                                                |

A decline never touches the votes: they stay stored and hidden, and a re-approval brings the idea
back with them.

## Reads

| Read                   | Where                                   | Shape                                                                                                                                                 |
| ---------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| the board              | `L/repositories/ideas/ideaBoardRows.ts` | approved ideas, `votes` by count, `voted` by `exists`, `author` by `case when show_username`, `order by votes desc, created_at asc, id asc limit 100` |
| the vote's state       | `ideaVoteRows.ts`                       | one idea's moderation, status, count and the viewer's vote, or none                                                                                   |
| the weekly count       | `ideaRows.ts`                           | `count(*)` and the ascending `created_at` list of the account's ideas since `now - 7 days`                                                            |
| the author's own ideas | `ownIdeaRows.ts`                        | every idea of one account, newest first then id, with votes by count when approved                                                                    |
| the admin queue        | `A/server/data/listIdeas.ts`            | the ideas of one moderation state, oldest first then id, with the author's username and the votes                                                     |
| the three counts       | `A/server/data/listIdeas.ts`            | `count(*)` grouped by moderation                                                                                                                      |
| the pending count      | `A/server/data/countPendingIdeas.ts`    | `count(*)` where `moderation = 'pending'`                                                                                                             |

## The migration

`supabase/migrations/<14-digit timestamp>_ideas_board.sql`, written by `yarn db:generate` from the
schema, with `meta/<timestamp>_snapshot.json` and an entry in `meta/_journal.json`. It holds two
`CREATE TABLE`s, their checks, foreign keys and indexes, and `ALTER TABLE ... ENABLE ROW LEVEL
SECURITY` for both. It changes no existing table and uses no statement from the migration rules'
list (`docs/DATABASE_MIGRATIONS.md`, rule 3), so the release before it keeps working on the new
schema (FR-024). The timestamp is newer than `20261128214948` and, after the rebase, than RED-132's
`20261129213317` (plan, "Merge order with RED-132").

Constraint names drizzle-kit writes for the keys are checked by the access test through behaviour (a
second vote of one account is refused with the unique-violation code), not by name.
