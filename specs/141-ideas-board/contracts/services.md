# Contract: league services, the pure rule, repositories and admin changes

`L/` is `packages/league/src/`. Every function takes the `Database` first (a transaction where a
transaction is passed) and never reads a request. Expected refusals are returned as values; only an
unexpected failure throws.

## Pure rule

`L/domains/ideas/nextIdeaSlot/nextIdeaSlot.ts`

```ts
// createdAts: the account's idea dates inside the window, ascending. Returns the date the next
// slot opens, or null while a slot is free.
export function nextIdeaSlot(createdAts: string[], now: Date): string | null;
```

With `IDEAS_PER_WEEK` or more dates, the slot opens at `createdAts[createdAts.length - IDEAS_PER_WEEK]`
plus `IDEAS_WINDOW_DAYS` days; with fewer, `null`. Tests: two dates `null`; three dates return the
first plus 7 days; four dates (a limit lowered by hand) return the second plus 7 days; a date exactly
7 days old is outside the window.

## Services (`L/services/ideas/`)

| Function           | Signature                                                                                           | Behaviour                                                                                                                                                                                                                                                                                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `submitIdea`       | `(db, { userId, title, description, showUsername }, now = new Date()) => Promise<SubmitIdeaResult>` | One transaction: `lockAccount(tx, userId)`, count of the account's ideas with `created_at > now - 7 days`; `>= IDEAS_PER_WEEK` returns `{ status: 'refused', reason: 'limit_reached', nextSlotAt }` and stores nothing; otherwise inserts a `pending`, `voting` idea and returns `{ status: 'stored', ideasThisWeek: count + 1 }`. Every moderation state counts. |
| `castIdeaVote`     | `(db, { ideaId, userId }) => Promise<IdeaVoteResult>`                                               | The guarded insert (R3); then `readIdeaVoteState`. `changed` when a row was inserted; `unchanged` (with `voted: true`) when the idea is eligible and the vote existed; `unavailable` otherwise.                                                                                                                                                                   |
| `withdrawIdeaVote` | `(db, { ideaId, userId }) => Promise<IdeaVoteResult>`                                               | The guarded delete; `changed` with `voted: false` when a row was deleted; `unchanged` when eligible and no vote existed; `unavailable` otherwise (unknown, not approved, "Feito").                                                                                                                                                                                |
| `loadIdeasBoard`   | `(db, viewerId) => Promise<BoardIdea[]>`                                                            | The board read (`ideaBoardRows`): approved only, votes by count, fixed order, at most `IDEAS_BOARD_SIZE`, `voted` for the viewer, `author` only when the author chose it.                                                                                                                                                                                         |
| `loadMyIdeas`      | `(db, userId, now = new Date()) => Promise<{ ideas: MyIdea[]; quota: IdeaQuota }>`                  | The author's own ideas, newest first then id, and the quota. Reads no other account's idea.                                                                                                                                                                                                                                                                       |
| `readIdeaQuota`    | `(db, userId, now = new Date()) => Promise<IdeaQuota>`                                              | `{ used, limit: IDEAS_PER_WEEK, nextSlotAt }`, no lock.                                                                                                                                                                                                                                                                                                           |

`types.ts` holds `SubmitIdeaResult`, `IdeaVoteResult` and the input types.

## Repositories (`L/repositories/ideas/`)

| File               | Functions                                                                                                                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `ideaRows.ts`      | `insertIdea(tx, row)`, `countIdeasSince(tx, userId, since)`, `selectIdeaDatesSince(tx, userId, since)` (ascending)                                                                                                                                       |
| `ideaVoteRows.ts`  | `insertVoteIfOpen(db, ideaId, userId): Promise<boolean>` (the guarded insert, true when a row came back), `deleteVoteIfOpen(db, ideaId, userId): Promise<boolean>`, `readIdeaVoteState(db, ideaId, userId): Promise<{ moderation, status, votes, voted } | null>` |
| `ideaBoardRows.ts` | `selectBoard(db, viewerId, limit): Promise<BoardIdea[]>` (the query of R4; no `ideas.user_id` and no `users` column but the conditional username in its select list)                                                                                     |
| `ownIdeaRows.ts`   | `selectOwnIdeas(db, userId): Promise<MyIdea[]>`                                                                                                                                                                                                          |

`lockAccount` is imported from `L/repositories/seasonCard/seasonCardRows.ts` (plan, Complexity
Tracking).

## Admin changes (`A/server/ideas/ideaChanges.ts`)

```ts
approveIdea(db, { id, adminId }): Promise<{ ok: boolean }>
declineIdea(db, { id, adminId, reason }): Promise<{ ok: boolean }>
editIdeaTitle(db, { id, title }): Promise<{ ok: boolean }>
setIdeaStatus(db, { id, status }): Promise<{ ok: boolean }>
```

Each is one `update ... where <guard> returning id`; `ok` is whether a row came back. The guards are
those of `contracts/actions.md`. They live in the website's admin folder, as `queueChanges.ts` does
for prospects.

## Test helpers

`L/testing/ideaForTest.ts`:

```ts
ideaForTest(db, overrides?: Partial<typeof ideas.$inferInsert> & { authorId?: string }): Promise<Idea>
// an approved, `voting` idea by default, with a stored author; a `pending` one with { moderation: 'pending' }
votesForTest(db, ideaId, count): Promise<string[]>
// `count` voters, each a signed-up account, and their votes; returns the account ids
```

`G/server/testing/` has `signUpForTest`, `adminForTest`, `playerForTest`, `signInForTest`,
`openServerTestDatabase` and `serverEventsForTest`; no new helper is needed there.
